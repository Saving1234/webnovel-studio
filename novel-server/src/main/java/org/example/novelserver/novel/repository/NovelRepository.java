package org.example.novelserver.novel.repository;

import org.example.novelserver.novel.entity.Novel;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NovelRepository extends JpaRepository<Novel, Long> {

    @EntityGraph(attributePaths = "user")
    List<Novel> findAllByUserIdOrderByIdDesc(Long userId);

    @EntityGraph(attributePaths = "user")
    Optional<Novel> findWithUserById(Long id);
}
