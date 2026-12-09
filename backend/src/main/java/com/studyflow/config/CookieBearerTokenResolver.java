package com.studyflow.config;

import com.studyflow.auth.SessionCookies;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;

/**
 * Reads the access token from the HttpOnly session cookie instead of the Authorization header.
 * Sign-up, sign-in and sign-out ignore the cookie, so an expired session never blocks a new sign-in.
 */
class CookieBearerTokenResolver implements BearerTokenResolver {

    private static final String AUTH_PATH = "/api/v1/auth/";

    @Override
    public String resolve(HttpServletRequest request) {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        if (path.startsWith(AUTH_PATH)) {
            return null;
        }
        return SessionCookies.read(request);
    }
}
