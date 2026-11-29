package org.example.novelserver.episode.dto.ai;

import java.util.List;

/**
 * AI 교정 결과 응답
 * - edits          : 수정 항목별 결과 (status 로 반영 가능 여부 확인)
 * - applied        : true 면 revisedContent 가 원고에 저장된 상태
 * - originalContent: 교정 전 원고 (DB 값)
 * - revisedContent : 반영 가능한 수정(APPLIED)을 모두 적용한 원고 (서버가 만든 값이라 LLM 비용 없음)
 */
public record EpisodeAiResponse(
        Long novelId,
        Long episodeId,
        Integer episodeNo,
        boolean applied,
        String summary,
        int appliedCount,
        int skippedCount,
        List<EditResult> edits,
        String originalContent,
        String revisedContent
) {
}
