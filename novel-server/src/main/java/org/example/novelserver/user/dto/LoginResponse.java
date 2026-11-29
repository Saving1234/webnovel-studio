package org.example.novelserver.user.dto;

/**
 * 로그인 응답
 * - accessToken: 이후 요청 헤더에 "Authorization: Bearer {accessToken}" 으로 전송
 * - expiresIn  : 토큰 유효 시간(초). 만료되면 401 TOKEN_EXPIRED -> 다시 로그인
 */
public record LoginResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        UserResponse user
) {
}
