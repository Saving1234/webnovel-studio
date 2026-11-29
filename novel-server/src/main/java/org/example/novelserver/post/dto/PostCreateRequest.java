package org.example.novelserver.post.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * 작성자는 JWT 토큰으로 판단하므로 요청에 userId 가 없음
 */
public record PostCreateRequest(
        @NotBlank @Size(max = 200) String title,
        @NotBlank String content
) {
}
