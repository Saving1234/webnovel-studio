package org.example.novelserver.global.security;

import org.example.novelserver.user.entity.Role;

/**
 * JWT 에서 꺼낸 현재 로그인 사용자
 * - 컨트롤러 메서드 파라미터에 LoginUser 를 선언하면 자동으로 주입됨 (LoginUserArgumentResolver)
 * - Swagger 문서에는 표시되지 않음 (SwaggerConfig 에서 제외)
 */
public record LoginUser(Long id, Role role) {

    public boolean isAdmin() {
        return role == Role.ADMIN;
    }
}
