package org.example.novelserver.episode.dto.ai;

/**
 * EpisodeService 가 AI 서비스에 넘겨주는 집필 데이터 (작품 정보 + 회차 원고)
 */
public record EpisodeWritingData(
        Long novelId,
        String novelTitle,
        String genre,
        String synopsis,
        Long episodeId,
        Integer episodeNo,
        String episodeTitle,
        String content
) {
}
