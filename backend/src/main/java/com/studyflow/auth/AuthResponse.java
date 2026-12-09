package com.studyflow.auth;

import com.studyflow.user.UserResponse;

/**
 * Returned after a successful sign-up or sign-in.
 *
 * @param accessToken JWT to send as {@code Authorization: Bearer <token>}
 * @param expiresIn   seconds until the token expires
 */
public record AuthResponse(String accessToken, String tokenType, long expiresIn, UserResponse user) {

    static AuthResponse bearer(IssuedToken token, UserResponse user) {
        return new AuthResponse(token.value(), "Bearer", token.expiresInSeconds(), user);
    }
}
