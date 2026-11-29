package org.example.novelserver.novel.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.example.novelserver.episode.entity.Episode;
import org.example.novelserver.global.entity.BaseTimeEntity;
import org.example.novelserver.user.entity.User;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.ArrayList;
import java.util.List;

/**
 * novels 테이블 (집필 저장소 - 작품)
 * - users  1 : N novels         (N:1 단방향)
 * - novels 1 : N episodes       (양방향, 작품 삭제 시 회차도 삭제)
 */
@Entity
@Table(name = "novels")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Novel extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, foreignKey = @ForeignKey(name = "fk_novels_user"))
    private User user;

    @Column(nullable = false, length = 200)
    private String title;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 30)
    private Genre genre;

    @Column(columnDefinition = "TEXT")
    private String synopsis;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private NovelStatus status;

    @OneToMany(mappedBy = "novel", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("episodeNo ASC")
    private List<Episode> episodes = new ArrayList<>();

    @Builder
    private Novel(User user, String title, Genre genre, String synopsis, NovelStatus status) {
        this.user = user;
        this.title = title;
        this.genre = genre;
        this.synopsis = synopsis;
        this.status = status == null ? NovelStatus.ONGOING : status;
    }

    public void update(String title, Genre genre, String synopsis, NovelStatus status) {
        if (title != null) this.title = title;
        if (genre != null) this.genre = genre;
        if (synopsis != null) this.synopsis = synopsis;
        if (status != null) this.status = status;
    }

    public boolean isOwnedBy(Long userId) {
        return user.getId().equals(userId);
    }
}
