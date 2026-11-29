package org.example.novelserver.user.service;

import lombok.RequiredArgsConstructor;
import org.example.novelserver.global.exception.CustomException;
import org.example.novelserver.global.exception.ErrorCode;
import org.example.novelserver.global.security.JwtTokenProvider;
import org.example.novelserver.user.dto.LoginRequest;
import org.example.novelserver.user.dto.LoginResponse;
import org.example.novelserver.user.dto.UserCreateRequest;
import org.example.novelserver.user.dto.UserResponse;
import org.example.novelserver.user.dto.UserUpdateRequest;
import org.example.novelserver.user.entity.User;
import org.example.novelserver.user.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    /** 없는 이메일로 로그인할 때 비교용으로 쓰는 임의의 BCrypt 해시 (어떤 비밀번호와도 일치하지 않음) */
    private static final String DUMMY_PASSWORD_HASH =
            "$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5BWX4Z3vZ8nYb8ZdJ3D8YcUuCwXyG";

    @Transactional
    public UserResponse create(UserCreateRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new CustomException(ErrorCode.DUPLICATE_EMAIL);
        }
        if (userRepository.existsByNickname(request.nickname())) {
            throw new CustomException(ErrorCode.DUPLICATE_NICKNAME);
        }

        User user = User.builder()
                .email(request.email())
                .password(passwordEncoder.encode(request.password()))
                .nickname(request.nickname())
                .build();

        return UserResponse.from(userRepository.save(user));
    }

    public UserResponse get(Long userId) {
        return UserResponse.from(findUser(userId));
    }

    /**
     * 로그인: 이메일/비밀번호 확인 후 access token(JWT) 발급
     * - 이메일이 없을 때와 비밀번호가 틀릴 때 같은 에러를 돌려줌 (가입된 이메일인지 알 수 없게)
     * - 이메일이 없어도 비밀번호 비교를 한 번 수행해 응답 시간 차이로 가입 여부가 드러나지 않게 함
     */
    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email()).orElse(null);
        String hash = user != null ? user.getPassword() : DUMMY_PASSWORD_HASH;

        boolean matches = passwordEncoder.matches(request.password(), hash);
        if (user == null || !matches) {
            throw new CustomException(ErrorCode.INVALID_CREDENTIALS);
        }
        return new LoginResponse(
                jwtTokenProvider.createAccessToken(user),
                "Bearer",
                jwtTokenProvider.expiresInSeconds(),
                UserResponse.from(user));
    }

    @Transactional
    public UserResponse update(Long userId, UserUpdateRequest request) {
        User user = findUser(userId);

        if (request.nickname() != null && !request.nickname().equals(user.getNickname())) {
            if (userRepository.existsByNickname(request.nickname())) {
                throw new CustomException(ErrorCode.DUPLICATE_NICKNAME);
            }
            user.changeNickname(request.nickname());
        }
        if (request.password() != null) {
            user.changePassword(passwordEncoder.encode(request.password()));
        }
        userRepository.flush(); // updated_at 이 갱신된 값으로 응답하기 위해 즉시 반영
        return UserResponse.from(user);
    }

    /**
     * 유저 삭제 시 게시글/댓글/작품/회차는 DB 의 ON DELETE CASCADE 로 함께 삭제됩니다.
     */
    @Transactional
    public void delete(Long userId) {
        userRepository.delete(findUser(userId));
    }

    /** 다른 도메인 서비스에서 작성자 조회용으로 사용 */
    public User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
    }
}
