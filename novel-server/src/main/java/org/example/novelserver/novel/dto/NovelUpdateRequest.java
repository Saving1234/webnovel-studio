package org.example.novelserver.novel.dto;

import jakarta.validation.constraints.Size;
import org.example.novelserver.novel.entity.Genre;
import org.example.novelserver.novel.entity.NovelStatus;

/**
 * 변경할 값만 보냅니다. (작가 확인은 JWT 토큰으로)
 */
public record NovelUpdateRequest(
        @Size(max = 200) String title,
        Genre genre,
        String synopsis,
        NovelStatus status
) {
}
