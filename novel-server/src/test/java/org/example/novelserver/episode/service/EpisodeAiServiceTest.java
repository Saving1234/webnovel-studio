package org.example.novelserver.episode.service;

import org.example.novelserver.global.exception.CustomException;
import org.example.novelserver.global.exception.ErrorCode;
import org.example.novelserver.episode.dto.ai.EditType;
import org.example.novelserver.episode.dto.ai.EpisodeAiRequest;
import org.example.novelserver.episode.dto.ai.EpisodeAiResponse;
import org.example.novelserver.episode.dto.ai.EpisodeAiResult;
import org.example.novelserver.episode.dto.ai.EpisodeWritingData;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.DefaultResourceLoader;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * 실제 LLM 대신 가짜 ChatModel 을 넣어 AI 파이프라인 전체를 검증
 * (프롬프트 렌더링 -> rule.md 반영 -> JSON 응답 파싱 -> EpisodeService 로 전달)
 */
class EpisodeAiServiceTest {

    private static final String LLM_JSON = """
            {"edits":[{"type":"RULE","original":"스마트폰이","revised":"수정구가","reason":"현대 용어 금지"}],"summary":"금지어를 바꿨습니다."}
            """;

    private final EpisodeService episodeService = mock(EpisodeService.class);
    private final AtomicReference<Prompt> sentPrompt = new AtomicReference<>();

    @TempDir
    Path tempDir;

    @BeforeEach
    void setUp() {
        when(episodeService.getWritingData(1L, 3L, 7L)).thenReturn(new EpisodeWritingData(
                1L, "별의 기사", "FANTASY", null, 3L, 1, "1화", "그날 밤, 스마트폰이 떨어졌다."));
        when(episodeService.receiveAiResult(anyLong(), anyLong(), anyLong(), any(), anyBoolean()))
                .thenAnswer(inv -> {
                    EpisodeAiResult r = inv.getArgument(3);
                    return new EpisodeAiResponse(1L, 3L, 1, inv.getArgument(4), r.summary(), r.edits().size(), 0,
                            List.of(), "그날 밤, 스마트폰이 떨어졌다.", null);
                });
    }

    private EpisodeAiService serviceWith(ChatModel model, String ruleLocation) {
        return new EpisodeAiService(
                ChatClient.builder(model).build(),
                episodeService,
                new DefaultResourceLoader(),
                new ClassPathResource("prompts/episode/system.st"),
                new ClassPathResource("prompts/episode/user.st"),
                ruleLocation);
    }

    private ChatModel stubModel(String responseText) {
        return prompt -> {
            sentPrompt.set(prompt);
            return new ChatResponse(List.of(new Generation(new AssistantMessage(responseText))));
        };
    }

    @Test
    void rule_md_를_읽어_프롬프트에_넣고_LLM_결과를_EpisodeService_로_전달한다() throws Exception {
        Path rule = tempDir.resolve("rule.md");
        Files.writeString(rule, "# 집필 규칙\n- 현대 용어 금지 (스마트폰, 인터넷)", StandardCharsets.UTF_8);

        EpisodeAiResponse response = serviceWith(stubModel(LLM_JSON), rule.toUri().toString())
                .revise(1L, 3L, 7L, new EpisodeAiRequest("대사를 자연스럽게", true));

        // 프롬프트: system 에 rule.md, user 에 작품 정보/요청/원고
        String system = sentPrompt.get().getSystemMessage().getText();
        String user = sentPrompt.get().getUserMessage().getText();
        assertThat(system).contains("현대 용어 금지 (스마트폰, 인터넷)");
        assertThat(user).contains("별의 기사", "FANTASY", "(시놉시스 없음)", "1화", "대사를 자연스럽게", "스마트폰이 떨어졌다");

        // LLM JSON -> EpisodeAiResult -> EpisodeService.receiveAiResult(apply=true)
        ArgumentCaptor<EpisodeAiResult> captor = ArgumentCaptor.forClass(EpisodeAiResult.class);
        verify(episodeService).receiveAiResult(eq(1L), eq(3L), eq(7L), captor.capture(), eq(true));
        assertThat(captor.getValue().edits()).hasSize(1);
        assertThat(captor.getValue().edits().getFirst().type()).isEqualTo(EditType.RULE);
        assertThat(captor.getValue().edits().getFirst().original()).isEqualTo("스마트폰이");
        assertThat(captor.getValue().edits().getFirst().revised()).isEqualTo("수정구가");

        assertThat(response.applied()).isTrue();
        assertThat(response.summary()).isEqualTo("금지어를 바꿨습니다.");
    }

    @Test
    void rule_md_가_없으면_기본_규칙으로_진행한다() {
        serviceWith(stubModel(LLM_JSON), "classpath:prompts/episode/not-exists.md")
                .revise(1L, 3L, 7L, new EpisodeAiRequest(null, null));

        assertThat(sentPrompt.get().getSystemMessage().getText()).contains(EpisodeAiService.NO_RULES);
        assertThat(sentPrompt.get().getUserMessage().getText()).contains("(추가 요청 없음)");
        verify(episodeService).receiveAiResult(eq(1L), eq(3L), eq(7L), any(), eq(false));
    }

    @Test
    void LLM_호출이_실패하면_AI_CALL_FAILED_이고_EpisodeService_로_전달하지_않는다() {
        ChatModel failing = prompt -> {
            throw new IllegalStateException("401 invalid x-api-key");
        };

        assertThatThrownBy(() -> serviceWith(failing, "classpath:none.md")
                .revise(1L, 3L, 7L, new EpisodeAiRequest(null, false)))
                .isInstanceOf(CustomException.class)
                .extracting(e -> ((CustomException) e).getErrorCode())
                .isEqualTo(ErrorCode.AI_CALL_FAILED);
        verify(episodeService, never()).receiveAiResult(anyLong(), anyLong(), anyLong(), any(), anyBoolean());
    }

    @Test
    void 고칠_곳이_없으면_빈_목록으로_정상_전달한다() {
        serviceWith(stubModel("{\"edits\":[],\"summary\":\"고칠 곳이 없습니다.\"}"), "classpath:none.md")
                .revise(1L, 3L, 7L, new EpisodeAiRequest(null, false));

        ArgumentCaptor<EpisodeAiResult> captor = ArgumentCaptor.forClass(EpisodeAiResult.class);
        verify(episodeService).receiveAiResult(eq(1L), eq(3L), eq(7L), captor.capture(), eq(false));
        assertThat(captor.getValue().edits()).isEmpty();
    }

    @Test
    void LLM_응답이_JSON_이_아니면_AI_CALL_FAILED() {
        assertThatThrownBy(() -> serviceWith(stubModel("죄송하지만 도와드릴 수 없습니다."), "classpath:none.md")
                .revise(1L, 3L, 7L, new EpisodeAiRequest(null, false)))
                .isInstanceOf(CustomException.class);
        verify(episodeService, never()).receiveAiResult(anyLong(), anyLong(), anyLong(), any(), anyBoolean());
    }

    @Test
    void 프롬프트에_원고_전문이_아니라_수정_항목만_요청한다() {
        serviceWith(stubModel(LLM_JSON), "classpath:none.md")
                .revise(1L, 3L, 7L, new EpisodeAiRequest(null, false));

        String all = sentPrompt.get().getContents();
        assertThat(all).contains("원고 전문을 다시 쓰지 않습니다", "edits");
        assertThat(all).doesNotContain("revisedContent");
    }
}
