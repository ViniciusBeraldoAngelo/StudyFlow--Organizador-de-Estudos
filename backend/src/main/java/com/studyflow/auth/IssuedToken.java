package com.studyflow.auth;

public record IssuedToken(String value, long expiresInSeconds) {
}
