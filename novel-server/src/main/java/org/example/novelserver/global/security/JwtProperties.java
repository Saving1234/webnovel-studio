package org.example.novelserver.global.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.nio.charset.StandardCharsets;
import java.time.Duration;

/**
 * application.yaml 의 app.jwt.* 설정
 * - secret    : HS256 서명 키 (환경 변수 JWT_SECRET, 32바이트 이상)
 * - expiration: access token 유효 시간
 * - issuer    : 토큰 발급자 (검증 시 일치 여부 확인)
 */
@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(String secret, Duration expiration, String issuer) {

    private static final int MIN_SECRET_BYTES = 32;

    public JwtProperties {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "환경 변수 JWT_SECRET 이 없거나 너무 짧습니다. 32바이트(영문 32자) 이상의 임의 문자열로 설정하세요.");
        }
        if (expiration == null || expiration.isNegative() || expiration.isZero()) {
            expiration = Duration.ofHours(1);
        }
        if (issuer == null || issuer.isBlank()) {
            issuer = "novel-server";
        }
    }
}
