package org.example.novelserver.episode.dto.ai;

import jakarta.validation.constraints.Size;

/**
 * AI 원고 교정 요청 (작가 확인은 JWT 토큰으로)
 * - instruction: 작가의 추가 요청 (선택). 예) "대사를 더 자연스럽게"
 * - apply      : true 면 반영 가능한 수정을 원고에 바로 저장, false(기본)면 미리보기만
 */
public record EpisodeAiRequest(
        @Size(max = 1000) String instruction,
        Boolean apply
) {
    public boolean shouldApply() {
        return Boolean.TRUE.equals(apply);
    }
}
