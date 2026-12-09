package com.studyflow.user;

import java.util.UUID;

/** Public view of a user: never exposes the password hash. */
public record UserResponse(UUID id, String name, String email, String timeZone) {

    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getTimeZone());
    }
}
