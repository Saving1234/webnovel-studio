package org.example.novelserver.episode.dto;

import org.example.novelserver.episode.entity.Episode;

import java.time.LocalDateTime;

public record EpisodeResponse(
        Long id,
        Long novelId,
        Integer episodeNo,
        String title,
        String content,
        int charCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static EpisodeResponse from(Episode episode) {
        return new EpisodeResponse(
                episode.getId(),
                episode.getNovel().getId(),
                episode.getEpisodeNo(),
                episode.getTitle(),
                episode.getContent(),
                episode.getCharCount(),
                episode.getCreatedAt(),
                episode.getUpdatedAt()
        );
    }
}
