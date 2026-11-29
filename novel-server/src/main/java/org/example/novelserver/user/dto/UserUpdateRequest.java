package org.example.novelserver.user.dto;

import jakarta.validation.constraints.Size;

/**
 * 변경할 값만 보냅니다. (null 인 항목은 변경하지 않음)
 */
public record UserUpdateRequest(
        @Size(min = 2, max = 30) String nickname,
        @Size(min = 8, max = 64) String password
) {
}
