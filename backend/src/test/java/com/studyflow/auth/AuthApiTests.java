package com.studyflow.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.studyflow.support.PostgresIntegrationTest;
import com.studyflow.user.UserResponse;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/** End-to-end checks of RF01 through the HTTP API, against a real database. */
class AuthApiTests extends PostgresIntegrationTest {

    private static final String PASSWORD = "senha-forte-123";

    @Test
    void signUpReturnsATokenThatOpensTheUsersOwnProfile() {
        String email = uniqueEmail();

        ResponseEntity<AuthResponse> signUp = register("Vinicius", email, PASSWORD);

        assertThat(signUp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        AuthResponse auth = signUp.getBody();
        assertThat(auth).isNotNull();
        assertThat(auth.tokenType()).isEqualTo("Bearer");
        assertThat(auth.user().email()).isEqualTo(email);
        assertThat(auth.user().timeZone()).isEqualTo("America/Sao_Paulo");

        ResponseEntity<UserResponse> me = api().get()
                .uri("/api/v1/users/me")
                .header("Authorization", "Bearer " + auth.accessToken())
                .retrieve()
                .toEntity(UserResponse.class);

        assertThat(me.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(me.getBody()).isEqualTo(auth.user());
    }

    @Test
    void signInIgnoresEmailCaseAndSurroundingSpaces() {
        String email = uniqueEmail();
        register("Vinicius", email, PASSWORD);

        ResponseEntity<AuthResponse> login = login("  " + email.toUpperCase() + " ", PASSWORD);

        assertThat(login.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(login.getBody().user().email()).isEqualTo(email);
    }

    @Test
    void signUpWithAnEmailAlreadyInUseIsRefused() {
        String email = uniqueEmail();
        register("Vinicius", email, PASSWORD);

        ResponseEntity<Map> second = api().post()
                .uri("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new RegisterRequest("Outra pessoa", email, PASSWORD))
                .retrieve()
                .toEntity(Map.class);

        assertThat(second.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(second.getBody()).containsEntry("title", "E-mail já cadastrado");
    }

    @Test
    void signUpWithInvalidFieldsListsEachProblem() {
        ResponseEntity<Map> response = api().post()
                .uri("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new RegisterRequest("", "not-an-email", "short"))
                .retrieve()
                .toEntity(Map.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        @SuppressWarnings("unchecked")
        Map<String, Object> errors = (Map<String, Object>) response.getBody().get("errors");
        assertThat(errors).containsOnlyKeys("name", "email", "password");
    }

    @Test
    void signInWithAWrongPasswordIsRefused() {
        String email = uniqueEmail();
        register("Vinicius", email, PASSWORD);

        ResponseEntity<Map> response = api().post()
                .uri("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new LoginRequest(email, "senha-errada-123"))
                .retrieve()
                .toEntity(Map.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(response.getBody()).containsEntry("detail", "E-mail ou senha incorretos.");
    }

    @Test
    void profileRequiresAToken() {
        ResponseEntity<Void> response = api().get()
                .uri("/api/v1/users/me")
                .retrieve()
                .toBodilessEntity();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void profileRejectsATamperedToken() {
        String token = register("Vinicius", uniqueEmail(), PASSWORD).getBody().accessToken();
        String tampered = token.substring(0, token.length() - 4) + "abcd";

        ResponseEntity<Void> response = api().get()
                .uri("/api/v1/users/me")
                .header("Authorization", "Bearer " + tampered)
                .retrieve()
                .toBodilessEntity();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    private ResponseEntity<AuthResponse> register(String name, String email, String password) {
        return api().post()
                .uri("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new RegisterRequest(name, email, password))
                .retrieve()
                .toEntity(AuthResponse.class);
    }

    private ResponseEntity<AuthResponse> login(String email, String password) {
        return api().post()
                .uri("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new LoginRequest(email, password))
                .retrieve()
                .toEntity(AuthResponse.class);
    }

    private static String uniqueEmail() {
        return "user-" + UUID.randomUUID() + "@example.com";
    }
}
