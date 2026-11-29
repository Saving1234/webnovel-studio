package org.example.novelserver.episode.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.example.novelserver.global.entity.BaseTimeEntity;
import org.example.novelserver.novel.entity.Novel;

/**
 * episodes 테이블 (집필 저장소 - 회차 원고)
 * - novels 1 : N episodes
 * - 작가 ID 는 novel 을 통해 알 수 있으므로 저장하지 않음 (3NF)
 * - 글자 수는 content 에서 계산되므로 저장하지 않음 (3NF)
 */
@Entity
@Table(name = "episodes", uniqueConstraints = {
        @UniqueConstraint(name = "uk_episodes_novel_episode_no", columnNames = {"novel_id", "episode_no"})
})
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Episode extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "novel_id", nullable = false, foreignKey = @ForeignKey(name = "fk_episodes_novel"))
    private Novel novel;

    @Column(name = "episode_no", nullable = false)
    private Integer episodeNo;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "MEDIUMTEXT")
    private String content;

    @Builder
    private Episode(Novel novel, Integer episodeNo, String title, String content) {
        this.novel = novel;
        this.episodeNo = episodeNo;
        this.title = title;
        this.content = content;
    }

    public void update(Integer episodeNo, String title, String content) {
        if (episodeNo != null) this.episodeNo = episodeNo;
        if (title != null) this.title = title;
        if (content != null) this.content = content;
    }

    /** 공백을 제외한 글자 수 (저장하지 않고 계산) */
    public int getCharCount() {
        return content == null ? 0 : content.replaceAll("\\s", "").length();
    }
}
