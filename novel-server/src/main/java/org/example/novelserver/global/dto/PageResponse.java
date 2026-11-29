package org.example.novelserver.global.dto;

import org.springframework.data.domain.Page;

import java.util.List;

/**
 * 페이지 조회 공통 응답
 * - repository 가 Pageable 로 DB 에서 조회한 Page 를 받아, 프론트가 쓰기 쉬운 평평한 구조로 변환
 * - number 는 1부터 시작 (요청의 page 도 1부터: spring.data.web.pageable.one-indexed-parameters=true)
 *
 * 예) { "content": [...], "size": 20, "number": 1, "totalElements": 35, "totalPages": 2 }
 */
public record PageResponse<T>(
        List<T> content,
        int size,
        int number,
        long totalElements,
        int totalPages
) {
    public static <T> PageResponse<T> from(Page<T> page) {
        return new PageResponse<>(
                page.getContent(),
                page.getSize(),
                page.getNumber() + 1,
                page.getTotalElements(),
                page.getTotalPages()
        );
    }
}
