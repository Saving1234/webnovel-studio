package org.example.novelserver.episode.dto.ai;

/**
 * LLM 이 돌려주는 수정 항목 1개
 * - original: 원고에서 그대로 복사한 원문 (서버가 이 문자열을 찾아 교체하므로 한 글자도 달라지면 안 됨)
 * - revised : 바꿀 문장
 * - reason  : 고친 이유
 */
public record AiEdit(
        EditType type,
        String original,
        String revised,
        String reason
) {
}
