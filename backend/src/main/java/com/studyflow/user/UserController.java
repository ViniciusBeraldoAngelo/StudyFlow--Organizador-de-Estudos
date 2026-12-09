package com.studyflow.user;

import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserRepository users;

    public UserController(UserRepository users) {
        this.users = users;
    }

    /** Returns the user identified by the access token (the token's subject is the user id). */
    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal Jwt token) {
        UUID userId = UUID.fromString(token.getSubject());
        return users.findById(userId)
                .map(UserResponse::from)
                // The token is valid but the account no longer exists: treat it as signed out.
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }
}
