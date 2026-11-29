package org.example.novelserver.post.dto;

import jakarta.validation.constraints.Size;

/**
 * 변경할 값만 보냅니다. (작성자 확인은 JWT 토큰으로)
 */
public record PostUpdateRequest(
        @Size(max = 200) String title,
        String content
) {
}
