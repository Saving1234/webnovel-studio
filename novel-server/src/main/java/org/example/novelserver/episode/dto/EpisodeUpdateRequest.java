package org.example.novelserver.episode.dto;

import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/**
 * 변경할 값만 보냅니다. (작가 확인은 JWT 토큰으로)
 */
public record EpisodeUpdateRequest(
        @Positive Integer episodeNo,
        @Size(max = 200) String title,
        String content
) {
}
