package org.example.novelserver.episode.service;

import lombok.extern.slf4j.Slf4j;
import org.example.novelserver.global.exception.CustomException;
import org.example.novelserver.global.exception.ErrorCode;
import org.example.novelserver.episode.dto.ai.EpisodeAiRequest;
import org.example.novelserver.episode.dto.ai.EpisodeAiResponse;
import org.example.novelserver.episode.dto.ai.EpisodeAiResult;
import org.example.novelserver.episode.dto.ai.EpisodeWritingData;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.ResponseEntity;
import org.springframework.ai.chat.metadata.Usage;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

/**
 * 회차 원고(episode) 전용 AI 서비스
 * 흐름: EpisodeService 에서 집필 데이터 조회 -> rule.md 읽기 -> LLM 호출로 고칠 부분(수정 항목) 추출 -> 결과를 EpisodeService 로 전달
 * - LLM 은 원고 전문이 아니라 수정 항목만 돌려주고, 원고 반영은 서버(ManuscriptEditor)가 함 -> 출력 토큰 비용 절감
 *
 * - LLM 호출은 오래 걸리므로 이 클래스에는 @Transactional 을 걸지 않음 (DB 커넥션을 붙잡지 않도록)
 * - 프롬프트는 resources/prompts/episode/system.st, user.st 로 분리
 */
@Slf4j
@Service
public class EpisodeAiService {

    static final String NO_RULES = "(등록된 집필 규칙이 없습니다. 맞춤법, 띄어쓰기, 어색한 문장만 교정하세요.)";
    private static final String NO_INSTRUCTION = "(추가 요청 없음)";
    private static final String NO_SYNOPSIS = "(시놉시스 없음)";

    private final ChatClient episodeChatClient;
    private final EpisodeService episodeService;
    private final ResourceLoader resourceLoader;
    private final Resource systemPrompt;
    private final Resource userPrompt;
    private final String ruleLocation;

    public EpisodeAiService(ChatClient episodeChatClient,
                            EpisodeService episodeService,
                            ResourceLoader resourceLoader,
                            @Value("classpath:prompts/episode/system.st") Resource systemPrompt,
                            @Value("classpath:prompts/episode/user.st") Resource userPrompt,
                            @Value("${app.ai.episode.rule-location}") String ruleLocation) {
        this.episodeChatClient = episodeChatClient;
        this.episodeService = episodeService;
        this.resourceLoader = resourceLoader;
        this.systemPrompt = systemPrompt;
        this.userPrompt = userPrompt;
        this.ruleLocation = ruleLocation;
    }

    /**
     * 회차 원고에서 고칠 부분을 찾아 제안
     * 1) EpisodeService 에서 작가 확인 + 집필 데이터 조회
     * 2) rule.md 읽기
     * 3) LLM 호출 -> EpisodeAiResult(수정 항목 목록)로 가공
     * 4) EpisodeService 로 결과 전달 (apply=true 면 원고에 저장)
     */
    public EpisodeAiResponse revise(Long novelId, Long episodeId, Long userId, EpisodeAiRequest request) {
        EpisodeWritingData data = episodeService.getWritingData(novelId, episodeId, userId);
        String rules = loadRules();

        EpisodeAiResult result = callLlm(data, rules, request.instruction());

        return episodeService.receiveAiResult(novelId, episodeId, userId, result, request.shouldApply());
    }

    private EpisodeAiResult callLlm(EpisodeWritingData data, String rules, String instruction) {
        ResponseEntity<ChatResponse, EpisodeAiResult> response;
        try {
            response = episodeChatClient.prompt()
                    .system(s -> s.text(systemPrompt).param("rules", rules))
                    .user(u -> u.text(userPrompt).params(Map.of(
                            "novelTitle", data.novelTitle(),
                            "genre", data.genre(),
                            "synopsis", StringUtils.hasText(data.synopsis()) ? data.synopsis() : NO_SYNOPSIS,
                            "episodeNo", data.episodeNo(),
                            "episodeTitle", data.episodeTitle(),
                            "instruction", StringUtils.hasText(instruction) ? instruction : NO_INSTRUCTION,
                            "content", data.content())))
                    .call()
                    .responseEntity(EpisodeAiResult.class);
        } catch (Exception e) {
            log.error("LLM 호출 실패 (novelId={}, episodeId={}): {}", data.novelId(), data.episodeId(), e.getMessage(), e);
            throw new CustomException(ErrorCode.AI_CALL_FAILED);
        }

        logUsage(data, response.response());

        EpisodeAiResult result = response.entity();
        if (result == null) {
            log.error("LLM 응답을 해석하지 못함 (novelId={}, episodeId={})", data.novelId(), data.episodeId());
            throw new CustomException(ErrorCode.AI_CALL_FAILED);
        }
        // 고칠 곳이 없으면 edits 가 빈 목록일 수 있음 (정상)
        return new EpisodeAiResult(
                result.edits() == null ? List.of() : result.edits(),
                result.summary());
    }

    /** 실제 사용 토큰 기록 (비용 확인용) */
    private void logUsage(EpisodeWritingData data, ChatResponse chatResponse) {
        if (chatResponse == null || chatResponse.getMetadata() == null) {
            return;
        }
        Usage usage = chatResponse.getMetadata().getUsage();
        if (usage == null) {
            return;
        }
        log.info("AI 교정 토큰 사용량 (novelId={}, episodeId={}, 원고 {}자): input={}, output={}, total={}",
                data.novelId(), data.episodeId(), data.content().length(),
                usage.getPromptTokens(), usage.getCompletionTokens(), usage.getTotalTokens());
    }

    /**
     * 집필 규칙 파일(rule.md) 읽기
     * - 요청마다 읽으므로 file: 경로를 쓰면 서버 재시작 없이 규칙 수정이 반영됨
     * - 파일이 없으면 기본 문구로 대체 (AI 기능은 계속 동작)
     */
    String loadRules() {
        Resource rule = resourceLoader.getResource(ruleLocation);
        if (!rule.exists()) {
            log.warn("집필 규칙 파일이 없습니다: {} -> 기본 규칙으로 진행", ruleLocation);
            return NO_RULES;
        }
        try {
            String text = rule.getContentAsString(StandardCharsets.UTF_8);
            return StringUtils.hasText(text) ? text : NO_RULES;
        } catch (IOException e) {
            log.error("집필 규칙 파일을 읽지 못했습니다: {}", ruleLocation, e);
            throw new CustomException(ErrorCode.AI_RULE_READ_FAILED);
        }
    }
}
