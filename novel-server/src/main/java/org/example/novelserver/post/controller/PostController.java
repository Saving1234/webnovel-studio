package org.example.novelserver.post.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.novelserver.global.dto.CursorResponse;
import org.example.novelserver.global.dto.PageResponse;
import org.example.novelserver.global.security.LoginUser;
import org.example.novelserver.post.dto.PostCreateRequest;
import org.example.novelserver.post.dto.PostResponse;
import org.example.novelserver.post.dto.PostSummaryResponse;
import org.example.novelserver.post.dto.PostUpdateRequest;
import org.example.novelserver.post.service.PostService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/posts")
@RequiredArgsConstructor
public class PostController {

    private final PostService postService;

    /** 글 작성 (토큰 필요) */
    @PostMapping
    public ResponseEntity<PostResponse> create(LoginUser loginUser,
                                               @Valid @RequestBody PostCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(postService.create(loginUser.id(), request));
    }

    /**
     * 게시판 목록 (페이지 번호 방식)
     * 예: GET /api/posts?page=1&size=20&sort=createdAt,desc
     * - page 는 1부터 시작, size 는 최대 100
     * - sort 가능 항목: id, title, viewCount, createdAt, updatedAt
     * (@ParameterObject: Swagger 에서 page / size / sort 를 각각의 파라미터로 표시)
     */
    @GetMapping
    public ResponseEntity<PageResponse<PostSummaryResponse>> getList(
            @ParameterObject
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(postService.getList(pageable));
    }

    /**
     * 게시판 목록 (무한 스크롤 / 커서 방식, 최신순)
     * 예: 첫 요청 GET /api/posts/scroll?size=20
     *     다음 요청 GET /api/posts/scroll?lastId={응답의 nextCursor}&size=20
     */
    @GetMapping("/scroll")
    public ResponseEntity<CursorResponse<PostSummaryResponse>> scroll(
            @RequestParam(required = false) Long lastId,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(postService.scroll(lastId, size));
    }

    @GetMapping("/{postId}")
    public ResponseEntity<PostResponse> get(@PathVariable Long postId) {
        return ResponseEntity.ok(postService.get(postId));
    }

    /** 글 수정 (토큰 필요, 작성자만) */
    @PatchMapping("/{postId}")
    public ResponseEntity<PostResponse> update(@PathVariable Long postId,
                                               LoginUser loginUser,
                                               @Valid @RequestBody PostUpdateRequest request) {
        return ResponseEntity.ok(postService.update(postId, loginUser.id(), request));
    }

    /** 글 삭제 (토큰 필요, 작성자 또는 관리자) */
    @DeleteMapping("/{postId}")
    public ResponseEntity<Void> delete(@PathVariable Long postId, LoginUser loginUser) {
        postService.delete(postId, loginUser);
        return ResponseEntity.noContent().build();
    }
}
