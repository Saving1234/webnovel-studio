package org.example.novelserver.episode.dto.ai;

/**
 * AI 가 찾아낸 수정 항목의 종류
 */
public enum EditType {
    RULE,        // 집필 규칙(rule.md) 위반
    AI_STYLE,    // AI 가 쓴 것 같은 문체 (기계적인 나열, 상투적 표현, 과한 설명 등)
    FLOW,        // 문장/문단이 자연스럽게 이어지지 않음
    EXPRESSION,  // 어색하거나 부자연스러운 표현
    SPELLING     // 맞춤법, 띄어쓰기
}
