package org.example.novelserver.comment.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.novelserver.comment.dto.CommentCreateRequest;
import org.example.novelserver.comment.dto.CommentResponse;
import org.example.novelserver.comment.dto.CommentUpdateRequest;
import org.example.novelserver.comment.service.CommentService;
import org.example.novelserver.global.dto.PageResponse;
import org.example.novelserver.global.security.LoginUser;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/posts/{postId}/comments")
@RequiredArgsConstructor
public class CommentController {

    private final CommentService commentService;

    /** 댓글 작성 (토큰 필요) */
    @PostMapping
    public ResponseEntity<CommentResponse> create(@PathVariable Long postId,
                                                  LoginUser loginUser,
                                                  @Valid @RequestBody CommentCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(commentService.create(postId, loginUser.id(), request));
    }

    /**
     * 댓글 목록 (기본: 오래된 순)
     * 예: GET /api/posts/1/comments?page=1&size=20
     * - page 는 1부터 시작, size 는 최대 100
     * - sort 가능 항목: id, createdAt, updatedAt
     */
    @GetMapping
    public ResponseEntity<PageResponse<CommentResponse>> getList(
            @PathVariable Long postId,
            @ParameterObject
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.ASC) Pageable pageable) {
        return ResponseEntity.ok(commentService.getList(postId, pageable));
    }

    /** 댓글 수정 (토큰 필요, 작성자만) */
    @PatchMapping("/{commentId}")
    public ResponseEntity<CommentResponse> update(@PathVariable Long postId,
                                                  @PathVariable Long commentId,
                                                  LoginUser loginUser,
                                                  @Valid @RequestBody CommentUpdateRequest request) {
        return ResponseEntity.ok(commentService.update(postId, commentId, loginUser.id(), request));
    }

    /** 댓글 삭제 (토큰 필요, 작성자 또는 관리자) */
    @DeleteMapping("/{commentId}")
    public ResponseEntity<Void> delete(@PathVariable Long postId,
                                       @PathVariable Long commentId,
                                       LoginUser loginUser) {
        commentService.delete(postId, commentId, loginUser);
        return ResponseEntity.noContent().build();
    }
}
