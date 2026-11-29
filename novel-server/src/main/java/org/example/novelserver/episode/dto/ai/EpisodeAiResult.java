package org.example.novelserver.episode.dto.ai;

import java.util.List;

/**
 * LLM 이 돌려주는 가공 결과 (ChatClient 로 JSON -> 객체 변환)
 * - 원고 전문 대신 "고친 부분만" 받아 출력 토큰(비용)을 줄임
 * - edits  : 수정 항목 목록 (고칠 곳이 없으면 빈 목록)
 * - summary: 무엇을 왜 고쳤는지 요약
 */
public record EpisodeAiResult(
        List<AiEdit> edits,
        String summary
) {
}
