package org.example.novelserver.post.service;

import lombok.RequiredArgsConstructor;
import org.example.novelserver.global.dto.CursorResponse;
import org.example.novelserver.global.dto.PageResponse;
import org.example.novelserver.global.exception.CustomException;
import org.example.novelserver.global.exception.ErrorCode;
import org.example.novelserver.global.security.LoginUser;
import org.example.novelserver.global.util.SortValidator;
import org.example.novelserver.post.dto.PostCreateRequest;
import org.example.novelserver.post.dto.PostResponse;
import org.example.novelserver.post.dto.PostSummaryResponse;
import org.example.novelserver.post.dto.PostUpdateRequest;
import org.example.novelserver.post.entity.Post;
import org.example.novelserver.post.repository.PostRepository;
import org.example.novelserver.user.entity.User;
import org.example.novelserver.user.service.UserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PostService {

    private static final Set<String> SORTABLE_FIELDS = Set.of("id", "title", "viewCount", "createdAt", "updatedAt");
    private static final int MAX_SCROLL_SIZE = 100;

    private final PostRepository postRepository;
    private final UserService userService;

    @Transactional
    public PostResponse create(Long userId, PostCreateRequest request) {
        User writer = userService.findUser(userId);

        Post post = Post.builder()
                .user(writer)
                .title(request.title())
                .content(request.content())
                .build();

        return PostResponse.from(postRepository.save(post));
    }

    /**
     * 게시판 목록 (페이지 번호 방식)
     * - Pageable(page/size/sort) 조건으로 DB 에서 LIMIT/OFFSET + COUNT 쿼리 실행
     * - repository 결과 Page<Post> -> PageResponse<PostSummaryResponse> 로 변환
     */
    public PageResponse<PostSummaryResponse> getList(Pageable pageable) {
        SortValidator.validate(pageable.getSort(), SORTABLE_FIELDS);
        Page<Post> page = postRepository.findAll(pageable);
        return PageResponse.from(page.map(PostSummaryResponse::from));
    }

    /**
     * 게시판 목록 (무한 스크롤 / 커서 방식, 최신순)
     * - lastId 보다 작은 id 의 글을 size 개 조회 -> 새 글이 올라와도 중복/누락 없음
     */
    public CursorResponse<PostSummaryResponse> scroll(Long lastId, int size) {
        int pageSize = Math.clamp(size, 1, MAX_SCROLL_SIZE);
        long cursor = lastId == null ? Long.MAX_VALUE : lastId;

        Slice<Post> slice = postRepository.findByIdLessThanOrderByIdDesc(cursor, PageRequest.of(0, pageSize));
        List<PostSummaryResponse> content = slice.getContent().stream()
                .map(PostSummaryResponse::from)
                .toList();
        Long nextCursor = content.isEmpty() ? null : content.getLast().id();

        return new CursorResponse<>(content, pageSize, slice.hasNext(), slice.hasNext() ? nextCursor : null);
    }

    /** 상세 조회 (조회수 +1) */
    @Transactional
    public PostResponse get(Long postId) {
        if (postRepository.increaseViewCount(postId) == 0) {
            throw new CustomException(ErrorCode.POST_NOT_FOUND);
        }
        return PostResponse.from(findPost(postId));
    }

    @Transactional
    public PostResponse update(Long postId, Long userId, PostUpdateRequest request) {
        Post post = findPost(postId);
        checkWriter(post, userId);
        post.update(request.title(), request.content());
        postRepository.flush(); // updated_at 이 갱신된 값으로 응답하기 위해 즉시 반영
        return PostResponse.from(post);
    }

    /**
     * 게시글 삭제 (작성자 또는 관리자)
     * - 삭제 시 댓글(comments)도 함께 삭제됩니다.
     */
    @Transactional
    public void delete(Long postId, LoginUser loginUser) {
        Post post = findPost(postId);
        if (!loginUser.isAdmin()) {
            checkWriter(post, loginUser.id());
        }
        postRepository.delete(post);
    }

    // ---------- 다른 도메인(comment)에서 사용하는 조회 메서드 ----------

    public Post findPost(Long postId) {
        return postRepository.findWithUserById(postId)
                .orElseThrow(() -> new CustomException(ErrorCode.POST_NOT_FOUND));
    }

    public void validateExists(Long postId) {
        if (!postRepository.existsById(postId)) {
            throw new CustomException(ErrorCode.POST_NOT_FOUND);
        }
    }

    private void checkWriter(Post post, Long userId) {
        if (!post.isWrittenBy(userId)) {
            throw new CustomException(ErrorCode.FORBIDDEN);
        }
    }
}
