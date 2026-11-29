package org.example.novelserver.episode.service;

import lombok.RequiredArgsConstructor;
import org.example.novelserver.episode.dto.EpisodeCreateRequest;
import org.example.novelserver.episode.dto.EpisodeResponse;
import org.example.novelserver.episode.dto.EpisodeSummaryResponse;
import org.example.novelserver.episode.dto.EpisodeUpdateRequest;
import org.example.novelserver.episode.dto.ai.AiEdit;
import org.example.novelserver.episode.dto.ai.ApplyEditsRequest;
import org.example.novelserver.episode.dto.ai.EpisodeAiResponse;
import org.example.novelserver.episode.dto.ai.EpisodeAiResult;
import org.example.novelserver.episode.dto.ai.EpisodeWritingData;
import org.example.novelserver.episode.entity.Episode;
import org.example.novelserver.episode.repository.EpisodeRepository;
import org.example.novelserver.global.exception.CustomException;
import org.example.novelserver.global.exception.ErrorCode;
import org.example.novelserver.novel.entity.Novel;
import org.example.novelserver.novel.service.NovelService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * 회차 원고 (실제 집필이 이루어지는 곳)
 * - 집필 공간은 비공개: 조회를 포함한 모든 작업은 작품의 작가 본인만 가능
 * - AI 교정(EpisodeAiService)에 원고를 넘겨주고, 가공된 결과를 받아 원고에 반영
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EpisodeService {

    private final EpisodeRepository episodeRepository;
    private final NovelService novelService;

    @Transactional
    public EpisodeResponse create(Long novelId, Long userId, EpisodeCreateRequest request) {
        Novel novel = novelService.findOwnedNovel(novelId, userId);
        validateEpisodeNo(novelId, request.episodeNo());

        Episode episode = Episode.builder()
                .novel(novel)
                .episodeNo(request.episodeNo())
                .title(request.title())
                .content(request.content())
                .build();

        return EpisodeResponse.from(episodeRepository.save(episode));
    }

    /** 회차 목록 (본문 제외, 회차 번호순) */
    public List<EpisodeSummaryResponse> getList(Long novelId, Long userId) {
        novelService.findOwnedNovel(novelId, userId);
        return episodeRepository.findSummariesByNovelId(novelId);
    }

    /** 회차 상세 (본문 포함) */
    public EpisodeResponse get(Long novelId, Long episodeId, Long userId) {
        novelService.findOwnedNovel(novelId, userId);
        return EpisodeResponse.from(findEpisode(novelId, episodeId));
    }

    @Transactional
    public EpisodeResponse update(Long novelId, Long episodeId, Long userId, EpisodeUpdateRequest request) {
        novelService.findOwnedNovel(novelId, userId);
        Episode episode = findEpisode(novelId, episodeId);

        if (request.episodeNo() != null && !request.episodeNo().equals(episode.getEpisodeNo())) {
            validateEpisodeNo(novelId, request.episodeNo());
        }
        episode.update(request.episodeNo(), request.title(), request.content());
        episodeRepository.flush(); // updated_at 이 갱신된 값으로 응답하기 위해 즉시 반영
        return EpisodeResponse.from(episode);
    }

    @Transactional
    public void delete(Long novelId, Long episodeId, Long userId) {
        novelService.findOwnedNovel(novelId, userId);
        episodeRepository.delete(findEpisode(novelId, episodeId));
    }

    // ---------- AI 서비스(EpisodeAiService)와 주고받는 메서드 ----------

    /**
     * AI 에 넘길 집필 데이터 조회 (작가 본인 확인 포함)
     * - LLM 호출 전에 짧게 조회만 하고 트랜잭션을 끝냄
     */
    public EpisodeWritingData getWritingData(Long novelId, Long episodeId, Long userId) {
        Novel novel = novelService.findOwnedNovel(novelId, userId);
        Episode episode = findEpisode(novelId, episodeId);
        return new EpisodeWritingData(
                novel.getId(),
                novel.getTitle(),
                novel.getGenre().name(),
                novel.getSynopsis(),
                episode.getId(),
                episode.getEpisodeNo(),
                episode.getTitle(),
                episode.getContent());
    }

    /**
     * AI 서비스가 LLM 으로 가공한 결과(수정 항목 목록)를 받아 처리
     * - 서버가 수정 항목을 원고에 직접 반영해 교정본을 만듦 (LLM 이 전문을 다시 쓰지 않으므로 비용 절감)
     * - apply=true : 반영 가능한 항목을 모두 원고에 저장
     * - apply=false: 저장하지 않고 항목별 결과 + 교정본 미리보기만 돌려줌
     * - LLM 호출 사이에 작품이 삭제되거나 권한이 바뀌었을 수 있으므로 다시 확인
     */
    @Transactional
    public EpisodeAiResponse receiveAiResult(Long novelId, Long episodeId, Long userId,
                                             EpisodeAiResult result, boolean apply) {
        novelService.findOwnedNovel(novelId, userId);
        Episode episode = findEpisode(novelId, episodeId);
        return applyToEpisode(novelId, episode, result.edits(), result.summary(), apply);
    }

    /** 작가가 수락한 수정 항목만 원고에 반영 (LLM 호출 없음) */
    @Transactional
    public EpisodeAiResponse applyEdits(Long novelId, Long episodeId, Long userId, ApplyEditsRequest request) {
        novelService.findOwnedNovel(novelId, userId);
        Episode episode = findEpisode(novelId, episodeId);
        List<AiEdit> edits = request.edits().stream()
                .map(item -> new AiEdit(null, item.original(), item.revised(), null))
                .toList();
        return applyToEpisode(novelId, episode, edits, null, true);
    }

    private EpisodeAiResponse applyToEpisode(Long novelId, Episode episode, List<AiEdit> edits,
                                             String summary, boolean save) {
        String originalContent = episode.getContent();
        ManuscriptEditor.Outcome outcome = ManuscriptEditor.apply(originalContent, edits);

        boolean applied = save && outcome.appliedCount() > 0;
        if (applied) {
            episode.update(null, null, outcome.content());
            episodeRepository.flush();
        }

        return new EpisodeAiResponse(
                novelId,
                episode.getId(),
                episode.getEpisodeNo(),
                applied,
                summary,
                outcome.appliedCount(),
                outcome.skippedCount(),
                outcome.results(),
                originalContent,
                outcome.content());
    }

    private Episode findEpisode(Long novelId, Long episodeId) {
        return episodeRepository.findByIdAndNovelId(episodeId, novelId)
                .orElseThrow(() -> new CustomException(ErrorCode.EPISODE_NOT_FOUND));
    }

    private void validateEpisodeNo(Long novelId, Integer episodeNo) {
        if (episodeRepository.existsByNovelIdAndEpisodeNo(novelId, episodeNo)) {
            throw new CustomException(ErrorCode.DUPLICATE_EPISODE_NO);
        }
    }
}
