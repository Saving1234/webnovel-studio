package org.example.novelserver.global.config;

import org.example.novelserver.global.security.LoginUserArgumentResolver;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.List;

/**
 * MVC 설정
 * - 컨트롤러 파라미터 LoginUser 에 JWT 사용자 정보 주입
 * - CORS 는 SecurityConfig 에서 설정 (Security 필터가 먼저 동작하므로)
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
        resolvers.add(new LoginUserArgumentResolver());
    }
}
