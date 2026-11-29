package org.example.novelserver.global.security;

import org.example.novelserver.global.config.SecurityConfig;
import org.example.novelserver.user.entity.Role;
import org.example.novelserver.user.entity.User;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * JWT 발급/검증 단위 테스트 (Spring 컨텍스트, DB 없이)
 */
class JwtTokenTest {

    private static final String SECRET = "test-secret-key-for-jwt-0123456789-abcdef";

    private static SecurityConfig config(String secret, String issuer) {
        return new SecurityConfig(new JwtProperties(secret, Duration.ofHours(1), issuer), new SecurityErrorHandler());
    }

    private static User user(long id, Role role) {
        User user = User.builder().email("a@b.com").password("x").nickname("작가").role(role).build();
        ReflectionTestUtils.setField(user, "id", id);
        return user;
    }

    @Test
    void 발급한_토큰을_검증하면_유저id와_role이_들어있다() {
        SecurityConfig config = config(SECRET, "novel-server");
        JwtTokenProvider provider = new JwtTokenProvider(config.jwtEncoder(), new JwtProperties(SECRET, Duration.ofHours(1), "novel-server"));

        String token = provider.createAccessToken(user(7L, Role.ADMIN));
        Jwt jwt = config.jwtDecoder().decode(token);

        assertThat(jwt.getSubject()).isEqualTo("7");
        assertThat(jwt.getClaimAsString(JwtTokenProvider.ROLE_CLAIM)).isEqualTo("ADMIN");
        assertThat(jwt.getClaimAsString("iss")).isEqualTo("novel-server");
        assertThat(provider.expiresInSeconds()).isEqualTo(3600);
    }

    @Test
    void 다른_키로_서명한_위조_토큰은_거부한다() {
        JwtProperties otherProps = new JwtProperties("another-secret-key-0123456789-abcdefgh", Duration.ofHours(1), "novel-server");
        String forged = new JwtTokenProvider(config("another-secret-key-0123456789-abcdefgh", "novel-server").jwtEncoder(), otherProps)
                .createAccessToken(user(1L, Role.ADMIN));

        assertThatThrownBy(() -> config(SECRET, "novel-server").jwtDecoder().decode(forged))
                .isInstanceOf(JwtException.class);
    }

    @Test
    void 만료된_토큰은_거부하고_메시지에_expired가_있다() {
        SecurityConfig config = config(SECRET, "novel-server");
        Instant past = Instant.now().minus(Duration.ofHours(2));
        String expired = encode(config.jwtEncoder(), "novel-server", past, past.plus(Duration.ofHours(1)));

        assertThatThrownBy(() -> config.jwtDecoder().decode(expired))
                .isInstanceOf(JwtException.class)
                .hasMessageContaining("expired");
    }

    @Test
    void 발급자가_다른_토큰은_거부한다() {
        SecurityConfig config = config(SECRET, "novel-server");
        Instant now = Instant.now();
        String token = encode(config.jwtEncoder(), "other-server", now, now.plus(Duration.ofHours(1)));

        assertThatThrownBy(() -> config.jwtDecoder().decode(token)).isInstanceOf(JwtException.class);
    }

    @Test
    void JWT_SECRET이_짧거나_없으면_서버가_시작되지_않는다() {
        assertThatThrownBy(() -> new JwtProperties("short", Duration.ofHours(1), "novel-server"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT_SECRET");
        assertThatThrownBy(() -> new JwtProperties(null, null, null))
                .isInstanceOf(IllegalStateException.class);
    }

    private static String encode(JwtEncoder encoder, String issuer, Instant issuedAt, Instant expiresAt) {
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer).subject("1").issuedAt(issuedAt).expiresAt(expiresAt)
                .claim(JwtTokenProvider.ROLE_CLAIM, "USER").build();
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
    }
}
