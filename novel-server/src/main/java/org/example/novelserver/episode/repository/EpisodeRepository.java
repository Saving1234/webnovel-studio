package org.example.novelserver.episode.repository;

import org.example.novelserver.episode.dto.EpisodeSummaryResponse;
import org.example.novelserver.episode.entity.Episode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface EpisodeRepository extends JpaRepository<Episode, Long> {

    /** 회차 목록: 원고 본문(MEDIUMTEXT)은 읽지 않도록 필요한 컬럼만 조회 */
    @Query("""
            select new org.example.novelserver.episode.dto.EpisodeSummaryResponse(
                e.id, e.episodeNo, e.title, e.createdAt, e.updatedAt)
            from Episode e
            where e.novel.id = :novelId
            order by e.episodeNo asc
            """)
    List<EpisodeSummaryResponse> findSummariesByNovelId(@Param("novelId") Long novelId);

    Optional<Episode> findByIdAndNovelId(Long id, Long novelId);

    boolean existsByNovelIdAndEpisodeNo(Long novelId, Integer episodeNo);
}
