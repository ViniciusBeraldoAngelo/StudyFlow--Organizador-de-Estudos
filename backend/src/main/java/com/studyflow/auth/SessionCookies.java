package com.studyflow.auth;

import com.studyflow.config.SessionCookieProperties;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

/**
 * The session cookie that carries the access token (RNF08).
 *
 * <ul>
 *   <li>{@code HttpOnly}: page scripts cannot read it, so an XSS cannot steal the token.</li>
 *   <li>{@code Secure}: sent only over HTTPS (configurable for plain-HTTP development).</li>
 *   <li>{@code SameSite=Strict}: never sent on requests started by another site (first CSRF defense).</li>
 *   <li>{@code Path=/api}: sent only to the API, not with static files.</li>
 * </ul>
 */
@Component
public class SessionCookies {

    public static final String NAME = "studyflow_session";
    private static final String PATH = "/api";

    private final SessionCookieProperties properties;

    public SessionCookies(SessionCookieProperties properties) {
        this.properties = properties;
    }

    public ResponseCookie issue(IssuedToken token) {
        return base(token.value()).maxAge(Duration.ofSeconds(token.expiresInSeconds())).build();
    }

    /** An already-expired cookie with the same name and path, which makes the browser delete it. */
    public ResponseCookie clear() {
        return base("").maxAge(Duration.ZERO).build();
    }

    /** The token sent by the browser, if any. */
    public static String read(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (NAME.equals(cookie.getName()) && !cookie.getValue().isBlank()) {
                return cookie.getValue();
            }
        }
        return null;
    }

    private ResponseCookie.ResponseCookieBuilder base(String value) {
        return ResponseCookie.from(NAME, value)
                .httpOnly(true)
                .secure(properties.secure())
                .sameSite("Strict")
                .path(PATH);
    }
}
