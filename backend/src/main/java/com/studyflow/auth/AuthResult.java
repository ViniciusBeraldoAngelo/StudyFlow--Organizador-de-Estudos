package com.studyflow.auth;

import com.studyflow.user.UserResponse;

/** Outcome of a sign-up or sign-in: who signed in and the token that goes into the session cookie. */
public record AuthResult(UserResponse user, IssuedToken token) {
}
