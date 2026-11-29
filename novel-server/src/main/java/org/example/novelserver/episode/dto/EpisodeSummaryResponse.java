package org.example.novelserver.episode.dto;

import java.time.LocalDateTime;

/**
 * 회차 목록용 (원고 본문 제외)
 */
public record EpisodeSummaryResponse(
        Long id,
        Integer episodeNo,
        String title,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
