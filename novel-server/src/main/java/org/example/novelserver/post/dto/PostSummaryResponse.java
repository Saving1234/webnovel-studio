package org.example.novelserver.post.dto;

import org.example.novelserver.post.entity.Post;

import java.time.LocalDateTime;

/**
 * 게시판 목록용 (본문 제외)
 */
public record PostSummaryResponse(
        Long id,
        String nickname,
        String title,
        int viewCount,
        LocalDateTime createdAt
) {
    public static PostSummaryResponse from(Post post) {
        return new PostSummaryResponse(
                post.getId(),
                post.getUser().getNickname(),
                post.getTitle(),
                post.getViewCount(),
                post.getCreatedAt()
        );
    }
}
