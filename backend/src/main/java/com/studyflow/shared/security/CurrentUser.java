package com.studyflow.shared.security;

import java.util.UUID;
import org.springframework.security.oauth2.jwt.Jwt;

/** The signed-in user is the subject of the session token. */
public final class CurrentUser {

    private CurrentUser() {
    }

    public static UUID id(Jwt token) {
        return UUID.fromString(token.getSubject());
    }
}
