package org.example.novelserver.novel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.example.novelserver.novel.entity.Genre;
import org.example.novelserver.novel.entity.NovelStatus;

/**
 * 작가는 JWT 토큰으로 판단하므로 요청에 userId 가 없음
 * status 를 생략하면 ONGOING(연재 중)으로 저장됩니다.
 */
public record NovelCreateRequest(
        @NotBlank @Size(max = 200) String title,
        @NotNull Genre genre,
        String synopsis,
        NovelStatus status
) {
}
