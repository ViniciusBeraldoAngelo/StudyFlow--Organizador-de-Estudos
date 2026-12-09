package com.studyflow.auth;

import com.studyflow.user.User;
import com.studyflow.user.UserRepository;
import com.studyflow.user.UserResponse;
import java.time.Clock;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Sign-up and sign-in (RF01). */
@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokens;
    private final Clock clock;

    /**
     * Hash compared against when the e-mail is unknown, so a failed sign-in takes about
     * the same time whether or not the account exists (no account enumeration by timing).
     */
    private final String unknownUserHash;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, TokenService tokens, Clock clock) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
        this.clock = clock;
        this.unknownUserHash = passwordEncoder.encode("studyflow-unknown-user");
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalize(request.email());
        if (users.existsByEmail(email)) {
            throw new EmailAlreadyRegisteredException();
        }

        User user = new User(request.name().strip(), email, passwordEncoder.encode(request.password()), clock.instant());
        try {
            user = users.saveAndFlush(user);
        } catch (DataIntegrityViolationException raceWithAnotherSignUp) {
            throw new EmailAlreadyRegisteredException();
        }
        return AuthResponse.bearer(tokens.issue(user), UserResponse.from(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = users.findByEmail(normalize(request.email())).orElse(null);
        String hash = user != null ? user.getPasswordHash() : unknownUserHash;

        boolean passwordMatches = passwordEncoder.matches(request.password(), hash);
        if (user == null || !passwordMatches) {
            throw new InvalidCredentialsException();
        }
        return AuthResponse.bearer(tokens.issue(user), UserResponse.from(user));
    }

    /** E-mails are stored trimmed and in lower case, so "Ana@Mail.com " and "ana@mail.com" are one account. */
    static String normalize(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }
}
