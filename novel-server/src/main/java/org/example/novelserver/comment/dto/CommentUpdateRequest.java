package org.example.novelserver.comment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * 작성자 확인은 JWT 토큰으로
 */
public record CommentUpdateRequest(
        @NotBlank @Size(max = 1000) String content
) {
}
