package org.example.novelserver.global.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.example.novelserver.global.security.LoginUser;
import org.springdoc.core.models.GroupedOpenApi;
import org.springdoc.core.utils.SpringDocUtils;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Swagger(OpenAPI) 설정
 * - UI      : http://localhost:8080/swagger-ui/index.html
 * - API 문서 : http://localhost:8080/v3/api-docs
 * - 우측 상단 "Authorize" 에 로그인 응답의 accessToken 을 넣으면 인증이 필요한 API 테스트 가능
 */
@Configuration
public class SwaggerConfig {

    private static final String BEARER = "bearerAuth";

    static {
        // 컨트롤러의 LoginUser 파라미터는 JWT 에서 주입되므로 문서의 요청 파라미터에서 제외
        SpringDocUtils.getConfig().addRequestWrapperToIgnore(LoginUser.class);
    }

    @Bean
    public OpenAPI novelServerOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Novel Server API")
                        .description("웹소설 게시판 / 유저 / 집필 공간(작품·회차·AI 교정) API")
                        .version("v1"))
                .components(new Components().addSecuritySchemes(BEARER, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")
                        .description("POST /api/users/login 응답의 accessToken")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER));
    }

    @Bean
    public GroupedOpenApi novelServerApi() {
        return GroupedOpenApi.builder()
                .group("novel-server")
                .pathsToMatch("/api/**")
                .build();
    }
}
