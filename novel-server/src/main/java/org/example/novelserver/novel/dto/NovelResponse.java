package org.example.novelserver.novel.dto;

import org.example.novelserver.novel.entity.Genre;
import org.example.novelserver.novel.entity.Novel;
import org.example.novelserver.novel.entity.NovelStatus;

import java.time.LocalDateTime;

public record NovelResponse(
        Long id,
        Long userId,
        String nickname,
        String title,
        Genre genre,
        String synopsis,
        NovelStatus status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static NovelResponse from(Novel novel) {
        return new NovelResponse(
                novel.getId(),
                novel.getUser().getId(),
                novel.getUser().getNickname(),
                novel.getTitle(),
                novel.getGenre(),
                novel.getSynopsis(),
                novel.getStatus(),
                novel.getCreatedAt(),
                novel.getUpdatedAt()
        );
    }
}
