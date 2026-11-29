package org.example.novelserver.global.dto;

import java.util.List;

/**
 * 무한 스크롤용 커서 응답
 * - 다음 요청 시 nextCursor 를 lastId 로 보내면 그 이후 데이터를 조회
 * - OFFSET 방식과 달리 중간에 새 글이 올라와도 중복/누락이 생기지 않음
 *
 * 예) { "content": [...], "size": 20, "hasNext": true, "nextCursor": 81 }
 */
public record CursorResponse<T>(
        List<T> content,
        int size,
        boolean hasNext,
        Long nextCursor
) {
}
