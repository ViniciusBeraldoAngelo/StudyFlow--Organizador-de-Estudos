package com.studyflow.auth;

import com.studyflow.user.UserResponse;

/**
 * Body returned after sign-up or sign-in. The token itself travels only in the HttpOnly
 * session cookie, so page scripts never see it.
 *
 * @param expiresIn seconds until the session ends
 */
public record SessionResponse(UserResponse user, long expiresIn) {
}
