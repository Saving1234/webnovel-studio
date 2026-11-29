package org.example.novelserver.global.security;

import jakarta.servlet.http.HttpServletResponse;
import org.example.novelserver.global.exception.ErrorCode;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * Security 필터 단계의 401 / 403 을 다른 API 와 같은 {code, message, errors} 형식으로 응답
 * - 토큰 없음 / 위조 / 형식 오류 -> 401 UNAUTHORIZED
 * - 토큰 만료                   -> 401 TOKEN_EXPIRED (프론트에서 재로그인 유도)
 * - 권한 부족                   -> 403 FORBIDDEN
 */
@Component
public class SecurityErrorHandler {

    public AuthenticationEntryPoint authenticationEntryPoint() {
        return (request, response, ex) -> write(response, isExpired(ex) ? ErrorCode.TOKEN_EXPIRED : ErrorCode.UNAUTHORIZED);
    }

    public AccessDeniedHandler accessDeniedHandler() {
        return (request, response, ex) -> write(response, ErrorCode.FORBIDDEN);
    }

    private boolean isExpired(AuthenticationException ex) {
        String message = ex.getMessage();
        return message != null && message.toLowerCase().contains("expired");
    }

    /** ErrorResponse 와 같은 모양의 JSON (메시지는 고정 문구라 따옴표/역슬래시 없음) */
    private void write(HttpServletResponse response, ErrorCode code) throws IOException {
        response.setStatus(code.getStatus().value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write(
                "{\"code\":\"" + code.name() + "\",\"message\":\"" + code.getMessage() + "\",\"errors\":{}}");
    }
}
