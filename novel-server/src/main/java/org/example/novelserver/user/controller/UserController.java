package org.example.novelserver.user.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.novelserver.global.security.LoginUser;
import org.example.novelserver.user.dto.LoginRequest;
import org.example.novelserver.user.dto.LoginResponse;
import org.example.novelserver.user.dto.UserCreateRequest;
import org.example.novelserver.user.dto.UserResponse;
import org.example.novelserver.user.dto.UserUpdateRequest;
import org.example.novelserver.user.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    /** 회원가입 (토큰 불필요) */
    @PostMapping
    public ResponseEntity<UserResponse> create(@Valid @RequestBody UserCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.create(request));
    }

    /**
     * 로그인 (토큰 불필요) -> access token 발급
     * 예: POST /api/users/login { "email": "a@b.com", "password": "password123" }
     * - 성공: 200 { accessToken, tokenType: "Bearer", expiresIn, user }
     * - 실패: 401 INVALID_CREDENTIALS
     */
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(userService.login(request));
    }

    /** 내 정보 */
    @GetMapping("/me")
    public ResponseEntity<UserResponse> me(LoginUser loginUser) {
        return ResponseEntity.ok(userService.get(loginUser.id()));
    }

    /** 내 닉네임/비밀번호 변경 */
    @PatchMapping("/me")
    public ResponseEntity<UserResponse> update(LoginUser loginUser,
                                               @Valid @RequestBody UserUpdateRequest request) {
        return ResponseEntity.ok(userService.update(loginUser.id(), request));
    }

    /** 회원 탈퇴 (게시글·댓글·작품·회차 함께 삭제) */
    @DeleteMapping("/me")
    public ResponseEntity<Void> delete(LoginUser loginUser) {
        userService.delete(loginUser.id());
        return ResponseEntity.noContent().build();
    }
}
