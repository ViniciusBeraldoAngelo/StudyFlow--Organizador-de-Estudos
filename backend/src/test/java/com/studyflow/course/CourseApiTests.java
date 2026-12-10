package com.studyflow.course;

import static org.assertj.core.api.Assertions.assertThat;

import com.studyflow.support.PostgresIntegrationTest;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/** RF02 through the HTTP API, against a real database. */
class CourseApiTests extends PostgresIntegrationTest {

    private static final ParameterizedTypeReference<List<CourseResponse>> COURSE_LIST = new ParameterizedTypeReference<>() { };

    private String session;

    @BeforeEach
    void signIn() {
        session = newSession();
    }

    @Test
    void createsACourseWithOnlyANameUsingSensibleDefaults() {
        ResponseEntity<CourseResponse> created = create(session, Map.of("name", "  CS50's Introduction to Computer Science  "));

        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        CourseResponse course = created.getBody();
        assertThat(created.getHeaders().getLocation()).hasToString("/api/v1/courses/" + course.id());
        assertThat(course.name()).isEqualTo("CS50's Introduction to Computer Science");
        assertThat(course.status()).isEqualTo(CourseStatus.QUEUED);
        assertThat(course.color()).isEqualTo("#2563EB");
        assertThat(course.institution()).isNull();
        assertThat(course.link()).isNull();
    }

    @Test
    void createsACourseWithEveryField() {
        CourseResponse course = create(session, Map.of(
                "name", "CS50's Introduction to Databases with SQL",
                "institution", "HarvardX",
                "link", "https://learning.edx.org/course/course-v1:HarvardX+CS50SQL+SQL/home",
                "color", "#d97706",
                "targetDate", "2027-01-31",
                "status", "ACTIVE")).getBody();

        assertThat(course.institution()).isEqualTo("HarvardX");
        assertThat(course.color()).isEqualTo("#D97706");
        assertThat(course.targetDate()).isEqualTo(LocalDate.of(2027, 1, 31));
        assertThat(course.status()).isEqualTo(CourseStatus.ACTIVE);
    }

    @Test
    void newCoursesWithoutAColorTakeTheNextColorOfThePalette() {
        String first = create(session, Map.of("name", "Primeiro")).getBody().color();
        String second = create(session, Map.of("name", "Segundo")).getBody().color();

        assertThat(List.of(first, second)).containsExactly("#2563EB", "#D97706");
    }

    @Test
    void listsOnlyTheUsersOwnCoursesAndFiltersByStatus() {
        create(session, Map.of("name", "Ativo", "status", "ACTIVE"));
        create(session, Map.of("name", "Na fila"));
        create(newSession(), Map.of("name", "De outra pessoa", "status", "ACTIVE"));

        List<CourseResponse> all = list(session, "");
        List<CourseResponse> active = list(session, "?status=ACTIVE");

        assertThat(all).extracting(CourseResponse::name).containsExactly("Ativo", "Na fila");
        assertThat(active).extracting(CourseResponse::name).containsExactly("Ativo");
    }

    @Test
    void updatesTheDetailsAndKeepsTheColorWhenNoneIsSent() {
        CourseResponse course = create(session, Map.of("name", "Redes", "color", "#0D9488")).getBody();

        ResponseEntity<CourseResponse> updated = api().put()
                .uri("/api/v1/courses/" + course.id())
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("name", "Conceitos Básicos de Redes", "institution", "Cisco Networking Academy"))
                .retrieve()
                .toEntity(CourseResponse.class);

        assertThat(updated.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(updated.getBody().name()).isEqualTo("Conceitos Básicos de Redes");
        assertThat(updated.getBody().institution()).isEqualTo("Cisco Networking Academy");
        assertThat(updated.getBody().color()).isEqualTo("#0D9488");
        assertThat(updated.getBody().updatedAt()).isAfterOrEqualTo(course.updatedAt());
    }

    @Test
    void changesTheStatus() {
        CourseResponse course = create(session, Map.of("name", "CS50 AI")).getBody();

        ResponseEntity<CourseResponse> activated = api().patch()
                .uri("/api/v1/courses/" + course.id() + "/status")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("status", "ACTIVE"))
                .retrieve()
                .toEntity(CourseResponse.class);

        assertThat(activated.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(activated.getBody().status()).isEqualTo(CourseStatus.ACTIVE);
    }

    @Test
    void deletesACourse() {
        CourseResponse course = create(session, Map.of("name", "Para excluir")).getBody();

        ResponseEntity<Void> deleted = api().delete()
                .uri("/api/v1/courses/" + course.id())
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .toBodilessEntity();

        assertThat(deleted.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(get(session, course.id()).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void anotherUsersCourseLooksLikeItDoesNotExist() {
        CourseResponse mine = create(session, Map.of("name", "Meu curso")).getBody();
        String someoneElse = newSession();

        ResponseEntity<Map> read = get(someoneElse, mine.id());
        ResponseEntity<Void> delete = api().delete()
                .uri("/api/v1/courses/" + mine.id())
                .header(HttpHeaders.COOKIE, someoneElse)
                .retrieve()
                .toBodilessEntity();

        assertThat(read.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(read.getBody()).containsEntry("title", "Curso não encontrado");
        assertThat(delete.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(get(session, mine.id()).getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test
    void invalidFieldsAreListedOneByOne() {
        ResponseEntity<Map> response = api().post()
                .uri("/api/v1/courses")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("name", " ", "link", "edx.org/curso", "color", "azul"))
                .retrieve()
                .toEntity(Map.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        @SuppressWarnings("unchecked")
        Map<String, Object> errors = (Map<String, Object>) response.getBody().get("errors");
        assertThat(errors).containsOnlyKeys("name", "link", "color");
        assertThat(errors.get("link")).isEqualTo("Informe um link que comece com http:// ou https://.");
    }

    @Test
    void anUnknownStatusOrDateIsExplainedInPortuguese() {
        ResponseEntity<Map> response = api().post()
                .uri("/api/v1/courses")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("name", "Curso", "status", "TALVEZ"))
                .retrieve()
                .toEntity(Map.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(response.getBody()).containsEntry("title", "Dados inválidos");
    }

    @Test
    void coursesRequireASession() {
        ResponseEntity<Void> response = api().get().uri("/api/v1/courses").retrieve().toBodilessEntity();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    private ResponseEntity<CourseResponse> create(String cookie, Map<String, String> body) {
        return api().post()
                .uri("/api/v1/courses")
                .header(HttpHeaders.COOKIE, cookie)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .toEntity(CourseResponse.class);
    }

    private List<CourseResponse> list(String cookie, String query) {
        return api().get()
                .uri("/api/v1/courses" + query)
                .header(HttpHeaders.COOKIE, cookie)
                .retrieve()
                .body(COURSE_LIST);
    }

    private ResponseEntity<Map> get(String cookie, UUID id) {
        return api().get()
                .uri("/api/v1/courses/" + id)
                .header(HttpHeaders.COOKIE, cookie)
                .retrieve()
                .toEntity(Map.class);
    }
}
