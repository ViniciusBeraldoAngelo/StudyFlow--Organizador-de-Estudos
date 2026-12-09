package com.studyflow.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.studyflow.support.PostgresIntegrationTest;
import com.studyflow.user.UserResponse;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/** End-to-end checks of RF01 through the HTTP API, against a real database. */
class AuthApiTests extends PostgresIntegrationTest {

    private static final String PASSWORD = "senha-forte-123";

    @Test
    void signUpOpensASessionInAnHttpOnlyCookie() {
        String email = uniqueEmail();

        ResponseEntity<SessionResponse> signUp = register("Vinicius", email, PASSWORD);

        assertThat(signUp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(signUp.getBody().user().email()).isEqualTo(email);
        assertThat(signUp.getBody().user().timeZone()).isEqualTo("America/Sao_Paulo");
        assertThat(signUp.getBody().expiresIn()).isEqualTo(7 * 24 * 3600);

        String setCookie = signUp.getHeaders().getFirst(HttpHeaders.SET_COOKIE);
        assertThat(setCookie)
                .startsWith(SessionCookies.NAME + "=")
                .contains("HttpOnly", "Secure", "SameSite=Strict", "Path=/api", "Max-Age=604800");
    }

    @Test
    void theSessionCookieOpensTheUsersOwnProfile() {
        ResponseEntity<SessionResponse> signUp = register("Vinicius", uniqueEmail(), PASSWORD);

        ResponseEntity<UserResponse> me = api().get()
                .uri("/api/v1/users/me")
                .header(HttpHeaders.COOKIE, sessionCookie(signUp))
                .retrieve()
                .toEntity(UserResponse.class);

        assertThat(me.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(me.getBody()).isEqualTo(signUp.getBody().user());
    }

    @Test
    void theTokenIsNeverInTheResponseBody() {
        ResponseEntity<String> signUp = api().post()
                .uri("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new RegisterRequest("Vinicius", uniqueEmail(), PASSWORD))
                .retrieve()
                .toEntity(String.class);

        String token = signUp.getHeaders().getFirst(HttpHeaders.SET_COOKIE).split(";")[0].split("=", 2)[1];
        assertThat(signUp.getBody()).doesNotContain(token).doesNotContain("accessToken");
    }

    @Test
    void signInIgnoresEmailCaseAndSurroundingSpaces() {
        String email = uniqueEmail();
        register("Vinicius", email, PASSWORD);

        ResponseEntity<SessionResponse> login = login("  " + email.toUpperCase() + " ", PASSWORD);

        assertThat(login.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(login.getBody().user().email()).isEqualTo(email);
        assertThat(login.getHeaders().getFirst(HttpHeaders.SET_COOKIE)).startsWith(SessionCookies.NAME + "=");
    }

    @Test
    void anExpiredOrInvalidCookieDoesNotBlockSigningInAgain() {
        String email = uniqueEmail();
        register("Vinicius", email, PASSWORD);

        ResponseEntity<SessionResponse> login = api().post()
                .uri("/api/v1/auth/login")
                .header(HttpHeaders.COOKIE, SessionCookies.NAME + "=not-a-valid-token")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new LoginRequest(email, PASSWORD))
                .retrieve()
                .toEntity(SessionResponse.class);

        assertThat(login.getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test
    void signOutDeletesTheCookie() {
        ResponseEntity<Void> logout = api().post()
                .uri("/api/v1/auth/logout")
                .retrieve()
                .toBodilessEntity();

        assertThat(logout.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(logout.getHeaders().getFirst(HttpHeaders.SET_COOKIE))
                .startsWith(SessionCookies.NAME + "=;")
                .contains("Max-Age=0", "Path=/api");
    }

    @Test
    void requestsThatChangeDataWithoutTheAppHeaderAreRefused() {
        ResponseEntity<Map> forged = apiWithoutAppHeader().post()
                .uri("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new LoginRequest(uniqueEmail(), PASSWORD))
                .retrieve()
                .toEntity(Map.class);

        assertThat(forged.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(forged.getBody()).containsEntry("title", "Requisição bloqueada");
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
        assertThat(response.getHeaders().get(HttpHeaders.SET_COOKIE)).isNull();
    }

    @Test
    void profileRequiresASession() {
        ResponseEntity<Void> response = api().get()
                .uri("/api/v1/users/me")
                .retrieve()
                .toBodilessEntity();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void profileRejectsATamperedToken() {
        String cookie = sessionCookie(register("Vinicius", uniqueEmail(), PASSWORD));
        String tampered = cookie.substring(0, cookie.length() - 4) + "abcd";

        ResponseEntity<Void> response = api().get()
                .uri("/api/v1/users/me")
                .header(HttpHeaders.COOKIE, tampered)
                .retrieve()
                .toBodilessEntity();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    private ResponseEntity<SessionResponse> register(String name, String email, String password) {
        return api().post()
                .uri("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new RegisterRequest(name, email, password))
                .retrieve()
                .toEntity(SessionResponse.class);
    }

    private ResponseEntity<SessionResponse> login(String email, String password) {
        return api().post()
                .uri("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new LoginRequest(email, password))
                .retrieve()
                .toEntity(SessionResponse.class);
    }

    /** The "name=value" part of the Set-Cookie header, as a browser would send it back. */
    static String sessionCookie(ResponseEntity<?> response) {
        return response.getHeaders().getFirst(HttpHeaders.SET_COOKIE).split(";")[0];
    }

    private static String uniqueEmail() {
        return "user-" + UUID.randomUUID() + "@example.com";
    }
}
