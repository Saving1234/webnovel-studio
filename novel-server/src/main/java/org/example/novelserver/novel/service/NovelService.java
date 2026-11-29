package org.example.novelserver.novel.service;

import lombok.RequiredArgsConstructor;
import org.example.novelserver.global.exception.CustomException;
import org.example.novelserver.global.exception.ErrorCode;
import org.example.novelserver.novel.dto.NovelCreateRequest;
import org.example.novelserver.novel.dto.NovelResponse;
import org.example.novelserver.novel.dto.NovelUpdateRequest;
import org.example.novelserver.novel.entity.Novel;
import org.example.novelserver.novel.repository.NovelRepository;
import org.example.novelserver.user.entity.User;
import org.example.novelserver.user.service.UserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * 작품(집필 공간) 관리
 * - 집필 공간은 비공개: 조회를 포함한 모든 작업은 작가 본인만 가능
 * - 원고(회차)와 AI 교정은 episode 도메인에서 담당
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NovelService {

    private final NovelRepository novelRepository;
    private final UserService userService;

    @Transactional
    public NovelResponse create(Long userId, NovelCreateRequest request) {
        User writer = userService.findUser(userId);

        Novel novel = Novel.builder()
                .user(writer)
                .title(request.title())
                .genre(request.genre())
                .synopsis(request.synopsis())
                .status(request.status())
                .build();

        return NovelResponse.from(novelRepository.save(novel));
    }

    /** 내 작품 목록 (최신순) */
    public List<NovelResponse> getMyList(Long userId) {
        return novelRepository.findAllByUserIdOrderByIdDesc(userId).stream()
                .map(NovelResponse::from)
                .toList();
    }

    /** 작품 상세 (작가 본인만) */
    public NovelResponse get(Long novelId, Long userId) {
        return NovelResponse.from(findOwnedNovel(novelId, userId));
    }

    @Transactional
    public NovelResponse update(Long novelId, Long userId, NovelUpdateRequest request) {
        Novel novel = findOwnedNovel(novelId, userId);
        novel.update(request.title(), request.genre(), request.synopsis(), request.status());
        novelRepository.flush(); // updated_at 이 갱신된 값으로 응답하기 위해 즉시 반영
        return NovelResponse.from(novel);
    }

    /** 작품 삭제 시 회차(episodes)도 함께 삭제됩니다. */
    @Transactional
    public void delete(Long novelId, Long userId) {
        novelRepository.delete(findOwnedNovel(novelId, userId));
    }

    // ---------- 다른 도메인(episode)에서 사용하는 조회 메서드 ----------

    public Novel findNovel(Long novelId) {
        return novelRepository.findWithUserById(novelId)
                .orElseThrow(() -> new CustomException(ErrorCode.NOVEL_NOT_FOUND));
    }

    /** 작품이 존재하고, 요청한 유저가 작가인지 확인 */
    public Novel findOwnedNovel(Long novelId, Long userId) {
        Novel novel = findNovel(novelId);
        if (!novel.isOwnedBy(userId)) {
            throw new CustomException(ErrorCode.FORBIDDEN);
        }
        return novel;
    }
}
