package org.example.novelserver.global.config;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.SimpleLoggerAdvisor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Spring AI 설정
 * - ChatClient.Builder 는 spring-ai-starter-model-anthropic 이 자동 등록 (모델/토큰 등은 application.yaml)
 * - 원고(episode) AI 교정 전용 ChatClient 를 빈으로 등록해 EpisodeAiService 에 주입
 * - SimpleLoggerAdvisor: LLM 요청/응답을 DEBUG 로그로 출력 (logging.level.org.springframework.ai.chat.client.advisor)
 */
@Configuration
public class AiConfig {

    @Bean
    public ChatClient episodeChatClient(ChatClient.Builder builder) {
        return builder
                .defaultAdvisors(new SimpleLoggerAdvisor())
                .build();
    }
}
