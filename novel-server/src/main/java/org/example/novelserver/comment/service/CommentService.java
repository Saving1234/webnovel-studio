package org.example.novelserver.comment.service;

import lombok.RequiredArgsConstructor;
import org.example.novelserver.comment.dto.CommentCreateRequest;
import org.example.novelserver.comment.dto.CommentResponse;
import org.example.novelserver.comment.dto.CommentUpdateRequest;
import org.example.novelserver.comment.entity.Comment;
import org.example.novelserver.comment.repository.CommentRepository;
import org.example.novelserver.global.dto.PageResponse;
import org.example.novelserver.global.exception.CustomException;
import org.example.novelserver.global.exception.ErrorCode;
import org.example.novelserver.global.security.LoginUser;
import org.example.novelserver.global.util.SortValidator;
import org.example.novelserver.post.entity.Post;
import org.example.novelserver.post.service.PostService;
import org.example.novelserver.user.entity.User;
import org.example.novelserver.user.service.UserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CommentService {

    private static final Set<String> SORTABLE_FIELDS = Set.of("id", "createdAt", "updatedAt");

    private final CommentRepository commentRepository;
    private final PostService postService;
    private final UserService userService;

    @Transactional
    public CommentResponse create(Long postId, Long userId, CommentCreateRequest request) {
        Post post = postService.findPost(postId);
        User writer = userService.findUser(userId);

        Comment comment = Comment.builder()
                .post(post)
                .user(writer)
                .content(request.content())
                .build();

        return CommentResponse.from(commentRepository.save(comment));
    }

    /**
     * 게시글의 댓글 목록
     * - Pageable 조건으로 해당 게시글의 댓글만 DB 에서 조회 (LIMIT/OFFSET + COUNT)
     * - repository 결과 Page<Comment> -> PageResponse<CommentResponse> 로 변환
     */
    public PageResponse<CommentResponse> getList(Long postId, Pageable pageable) {
        postService.validateExists(postId);
        SortValidator.validate(pageable.getSort(), SORTABLE_FIELDS);
        Page<Comment> page = commentRepository.findAllByPostId(postId, pageable);
        return PageResponse.from(page.map(CommentResponse::from));
    }

    @Transactional
    public CommentResponse update(Long postId, Long commentId, Long userId, CommentUpdateRequest request) {
        Comment comment = findComment(postId, commentId);
        checkWriter(comment, userId);
        comment.updateContent(request.content());
        commentRepository.flush(); // updated_at 이 갱신된 값으로 응답하기 위해 즉시 반영
        return CommentResponse.from(comment);
    }

    /** 댓글 삭제 (작성자 또는 관리자) */
    @Transactional
    public void delete(Long postId, Long commentId, LoginUser loginUser) {
        Comment comment = findComment(postId, commentId);
        if (!loginUser.isAdmin()) {
            checkWriter(comment, loginUser.id());
        }
        commentRepository.delete(comment);
    }

    private Comment findComment(Long postId, Long commentId) {
        return commentRepository.findByIdAndPostId(commentId, postId)
                .orElseThrow(() -> new CustomException(ErrorCode.COMMENT_NOT_FOUND));
    }

    private void checkWriter(Comment comment, Long userId) {
        if (!comment.isWrittenBy(userId)) {
            throw new CustomException(ErrorCode.FORBIDDEN);
        }
    }
}
