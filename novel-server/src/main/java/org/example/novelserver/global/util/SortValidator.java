package org.example.novelserver.global.util;

import org.example.novelserver.global.exception.CustomException;
import org.example.novelserver.global.exception.ErrorCode;
import org.springframework.data.domain.Sort;

import java.util.Set;

/**
 * 허용하지 않은 정렬 필드가 DB 쿼리까지 가서 500 이 나지 않도록 미리 검사
 */
public final class SortValidator {

    private SortValidator() {
    }

    public static void validate(Sort sort, Set<String> allowedFields) {
        for (Sort.Order order : sort) {
            if (!allowedFields.contains(order.getProperty())) {
                throw new CustomException(ErrorCode.INVALID_SORT);
            }
        }
    }
}
