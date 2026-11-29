package org.example.novelserver.comment.repository;

import org.example.novelserver.comment.entity.Comment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    /** 게시글의 댓글 페이지 조회 (작성자 함께 조회 -> N+1 방지) */
    @EntityGraph(attributePaths = "user")
    Page<Comment> findAllByPostId(Long postId, Pageable pageable);

    @EntityGraph(attributePaths = "user")
    Optional<Comment> findByIdAndPostId(Long id, Long postId);
}
