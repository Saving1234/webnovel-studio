package org.example.novelserver.episode.dto.ai;

/**
 * 수정 항목 1개 + 원고 반영 결과 (프론트에서 항목별 수락/거절 화면에 사용)
 */
public record EditResult(
        EditType type,
        String original,
        String revised,
        String reason,
        EditStatus status
) {
}
