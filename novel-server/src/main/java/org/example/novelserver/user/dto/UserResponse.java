package org.example.novelserver.user.dto;

import org.example.novelserver.user.entity.Role;
import org.example.novelserver.user.entity.User;

import java.time.LocalDateTime;

/**
 * 비밀번호는 응답에 포함하지 않습니다.
 */
public record UserResponse(
        Long id,
        String email,
        String nickname,
        Role role,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getNickname(),
                user.getRole(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
