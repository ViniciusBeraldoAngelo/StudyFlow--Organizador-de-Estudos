package com.studyflow.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.studyflow.user.User;
import com.studyflow.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Unit tests of the sign-up and sign-in rules, with no database or HTTP. */
class AuthServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-09T19:00:00Z");

    private final UserRepository users = mock(UserRepository.class);
    private final TokenService tokens = mock(TokenService.class);
    // Low cost factor keeps the tests fast; production uses the default (10).
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(4);

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(users, passwordEncoder, tokens, Clock.fixed(NOW, ZoneOffset.UTC));
        when(tokens.issue(any())).thenReturn(new IssuedToken("signed-token", 604_800));
        when(users.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void registerStoresANormalizedEmailAndOnlyAPasswordHash() {
        AuthResult response = authService.register(new RegisterRequest("  Vinicius ", " Vinicius@Mail.COM ", "senha-forte-123"));

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(users).saveAndFlush(saved.capture());
        User user = saved.getValue();
        assertThat(user.getName()).isEqualTo("Vinicius");
        assertThat(user.getEmail()).isEqualTo("vinicius@mail.com");
        assertThat(user.getPasswordHash()).isNotEqualTo("senha-forte-123");
        assertThat(passwordEncoder.matches("senha-forte-123", user.getPasswordHash())).isTrue();
        assertThat(user.getCreatedAt()).isEqualTo(NOW);
        assertThat(response.token().value()).isEqualTo("signed-token");
        assertThat(response.token().expiresInSeconds()).isEqualTo(604_800);
    }

    @Test
    void registerRefusesAnEmailAlreadyInUse() {
        when(users.existsByEmail("vinicius@mail.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(new RegisterRequest("Vinicius", "vinicius@mail.com", "senha-forte-123")))
                .isInstanceOf(EmailAlreadyRegisteredException.class);
        verify(users, never()).saveAndFlush(any());
    }

    @Test
    void registerTurnsAConcurrentDuplicateIntoTheSameError() {
        when(users.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("uk_users_email"));

        assertThatThrownBy(() -> authService.register(new RegisterRequest("Vinicius", "vinicius@mail.com", "senha-forte-123")))
                .isInstanceOf(EmailAlreadyRegisteredException.class);
    }

    @Test
    void loginSucceedsWithTheRightPassword() {
        givenAccount("vinicius@mail.com", "senha-forte-123");

        AuthResult response = authService.login(new LoginRequest("VINICIUS@mail.com", "senha-forte-123"));

        assertThat(response.user().email()).isEqualTo("vinicius@mail.com");
        assertThat(response.token().value()).isEqualTo("signed-token");
    }

    @Test
    void loginFailsWithAWrongPassword() {
        givenAccount("vinicius@mail.com", "senha-forte-123");

        assertThatThrownBy(() -> authService.login(new LoginRequest("vinicius@mail.com", "outra-senha-456")))
                .isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void loginFailsWithTheSameErrorForAnUnknownEmail() {
        when(users.findByEmail("ninguem@mail.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(new LoginRequest("ninguem@mail.com", "senha-forte-123")))
                .isInstanceOf(InvalidCredentialsException.class)
                .hasMessage("E-mail ou senha incorretos.");
    }

    private void givenAccount(String email, String password) {
        User user = new User("Vinicius", email, passwordEncoder.encode(password), NOW);
        when(users.findByEmail(email)).thenReturn(Optional.of(user));
    }
}
