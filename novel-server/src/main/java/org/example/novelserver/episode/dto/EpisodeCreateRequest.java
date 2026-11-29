package org.example.novelserver.episode.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/**
 * 작가 확인은 JWT 토큰으로 하므로 요청에 userId 가 없음
 */
public record EpisodeCreateRequest(
        @NotNull @Positive Integer episodeNo,
        @NotBlank @Size(max = 200) String title,
        @NotBlank String content
) {
}
