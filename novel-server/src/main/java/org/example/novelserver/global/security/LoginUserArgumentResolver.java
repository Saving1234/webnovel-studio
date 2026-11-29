package org.example.novelserver.global.security;

import org.example.novelserver.global.exception.CustomException;
import org.example.novelserver.global.exception.ErrorCode;
import org.example.novelserver.user.entity.Role;
import org.springframework.core.MethodParameter;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

/**
 * 컨트롤러 파라미터 LoginUser 에 검증된 JWT 의 사용자 정보를 넣어줌
 */
public class LoginUserArgumentResolver implements HandlerMethodArgumentResolver {

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return LoginUser.class.equals(parameter.getParameterType());
    }

    @Override
    public LoginUser resolveArgument(MethodParameter parameter, ModelAndViewContainer mavContainer,
                                     NativeWebRequest webRequest, WebDataBinderFactory binderFactory) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof Jwt jwt)) {
            throw new CustomException(ErrorCode.UNAUTHORIZED);
        }
        try {
            Long userId = Long.valueOf(jwt.getSubject());
            Role role = Role.valueOf(jwt.getClaimAsString(JwtTokenProvider.ROLE_CLAIM));
            return new LoginUser(userId, role);
        } catch (RuntimeException e) {
            throw new CustomException(ErrorCode.UNAUTHORIZED);
        }
    }
}
