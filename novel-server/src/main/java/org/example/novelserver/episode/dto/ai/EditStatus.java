package org.example.novelserver.episode.dto.ai;

/**
 * 수정 항목을 원고에 반영한 결과
 */
public enum EditStatus {
    APPLIED,    // 원고에서 찾아 교체함 (미리보기 모드에서는 "교체 가능")
    NOT_FOUND,  // 원문을 원고에서 찾지 못함 (AI 가 원문을 다르게 인용했거나, 그 사이 원고가 바뀜)
    AMBIGUOUS,  // 같은 원문이 원고에 여러 번 나와 어느 곳인지 알 수 없음
    UNCHANGED   // 원문과 수정문이 같음
}
