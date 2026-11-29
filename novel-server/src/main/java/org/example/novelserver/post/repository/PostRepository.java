package org.example.novelserver.post.repository;

import org.example.novelserver.post.entity.Post;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PostRepository extends JpaRepository<Post, Long> {

    /** 목록 조회 시 작성자를 함께 가져와 N+1 방지 */
    @Override
    @EntityGraph(attributePaths = "user")
    Page<Post> findAll(Pageable pageable);

    @EntityGraph(attributePaths = "user")
    Optional<Post> findWithUserById(Long id);

    /** 무한 스크롤(커서) 조회: id < lastId 인 글을 최신순으로 size+1 개 조회해 다음 페이지 여부 판단 */
    @EntityGraph(attributePaths = "user")
    Slice<Post> findByIdLessThanOrderByIdDesc(Long id, Pageable pageable);

    /** 조회수 증가 (동시 요청에도 값이 유실되지 않도록 DB 에서 직접 +1) */
    @Modifying(clearAutomatically = true)
    @Query("update Post p set p.viewCount = p.viewCount + 1 where p.id = :id")
    int increaseViewCount(@Param("id") Long id);
}
