package com.studyflow.study.session;

import static org.assertj.core.api.Assertions.assertThat;

import com.studyflow.course.CourseResponse;
import com.studyflow.support.PostgresIntegrationTest;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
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

/** RF07 (enter, correct and delete sessions) through the HTTP API, against a real database. */
class SessionApiTests extends PostgresIntegrationTest {

    private static final ParameterizedTypeReference<List<StudySessionResponse>> SESSIONS =
            new ParameterizedTypeReference<>() { };
    private static final ZoneId SAO_PAULO = ZoneId.of("America/Sao_Paulo");

    private String session;
    private UUID courseId;
    private Instant twoDaysAgo;

    @BeforeEach
    void setUp() {
        session = newSession();
        courseId = createCourse(session, "CS50's Introduction to Artificial Intelligence with Python");
        twoDaysAgo = Instant.now().minus(Duration.ofDays(2)).truncatedTo(ChronoUnit.MINUTES);
    }

    @Test
    void aSessionCanBeEnteredByHand() {
        ResponseEntity<StudySessionResponse> created = create(body(courseId, null, twoDaysAgo, 50), StudySessionResponse.class);

        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(created.getHeaders().getLocation()).hasPath("/api/v1/sessions/" + created.getBody().id());
        StudySessionResponse saved = created.getBody();
        assertThat(saved.source()).isEqualTo(SessionSource.MANUAL);
        assertThat(saved.durationSeconds()).isEqualTo(50 * 60);
        assertThat(saved.startedAt()).isEqualTo(twoDaysAgo);
        assertThat(saved.endedAt()).isEqualTo(twoDaysAgo.plus(Duration.ofMinutes(50)));
        assertThat(saved.courseName()).isEqualTo("CS50's Introduction to Artificial Intelligence with Python");
        assertThat(list("")).extracting(StudySessionResponse::id).containsExactly(saved.id());
    }

    @Test
    @SuppressWarnings("unchecked")
    void invalidSessionsAreRefusedWithAClearMessage() {
        ResponseEntity<Map> tooShort = create(body(courseId, null, twoDaysAgo, 0), Map.class);
        ResponseEntity<Map> noCourse = create(body(null, null, twoDaysAgo, 30), Map.class);
        ResponseEntity<Map> future = create(body(courseId, null, Instant.now().plus(Duration.ofHours(1)), 30), Map.class);

        assertThat(tooShort.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat((Map<String, Object>) tooShort.getBody().get("errors"))
                .containsEntry("durationMinutes", "A sessão precisa ter pelo menos 1 minuto.");
        assertThat((Map<String, Object>) noCourse.getBody().get("errors")).containsKey("courseId");
        assertThat(future.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(future.getBody().get("detail")).isEqualTo("A sessão não pode terminar no futuro.");
    }

    @Test
    void sessionsCannotOverlap() {
        create(body(courseId, null, twoDaysAgo, 60), StudySessionResponse.class);

        ResponseEntity<Map> overlapping = create(body(courseId, null, twoDaysAgo.plus(Duration.ofMinutes(30)), 60), Map.class);
        ResponseEntity<StudySessionResponse> rightAfter =
                create(body(courseId, null, twoDaysAgo.plus(Duration.ofMinutes(60)), 30), StudySessionResponse.class);

        assertThat(overlapping.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(overlapping.getBody().get("title")).isEqualTo("Horário ocupado");
        assertThat(rightAfter.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }

    @Test
    void aSessionCanBeCorrected() {
        UUID lesson = importLesson(courseId, "Lecture 0 – Search");
        StudySessionResponse saved = create(body(courseId, null, twoDaysAgo, 40), StudySessionResponse.class).getBody();

        ResponseEntity<StudySessionResponse> sameTiming = update(saved.id(), body(courseId, lesson, twoDaysAgo, 40), StudySessionResponse.class);
        assertThat(sameTiming.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(sameTiming.getBody().lessonTitle()).isEqualTo("Lecture 0 – Search");
        assertThat(sameTiming.getBody().endedAt()).isEqualTo(saved.endedAt());

        Instant laterStart = twoDaysAgo.plus(Duration.ofMinutes(10));
        StudySessionResponse moved = update(saved.id(), body(courseId, lesson, laterStart, 55), StudySessionResponse.class).getBody();
        assertThat(moved.durationSeconds()).isEqualTo(55 * 60);
        assertThat(moved.endedAt()).isEqualTo(laterStart.plus(Duration.ofMinutes(55)));
        assertThat(moved.source()).isEqualTo(SessionSource.MANUAL);
    }

    @Test
    void correctingCannotCreateAnOverlap() {
        create(body(courseId, null, twoDaysAgo, 60), StudySessionResponse.class);
        StudySessionResponse later = create(body(courseId, null, twoDaysAgo.plus(Duration.ofHours(2)), 30),
                StudySessionResponse.class).getBody();

        ResponseEntity<Map> moved = update(later.id(), body(courseId, null, twoDaysAgo.plus(Duration.ofMinutes(45)), 30), Map.class);

        assertThat(moved.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void theLessonMustBeOfTheChosenCourse() {
        UUID otherCourse = createCourse(session, "CS50's Introduction to Databases with SQL");
        UUID foreignLesson = importLesson(otherCourse, "Lecture 0 – Querying");

        ResponseEntity<Map> created = create(body(courseId, foreignLesson, twoDaysAgo, 30), Map.class);

        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(created.getBody().get("title")).isEqualTo("Aula não encontrada");
    }

    @Test
    void aSessionCanBeDeleted() {
        StudySessionResponse saved = create(body(courseId, null, twoDaysAgo, 30), StudySessionResponse.class).getBody();

        ResponseEntity<Void> deleted = api().delete()
                .uri("/api/v1/sessions/" + saved.id())
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .toBodilessEntity();

        assertThat(deleted.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(list("")).isEmpty();
    }

    @Test
    void anotherUsersSessionsAreInvisible() {
        StudySessionResponse saved = create(body(courseId, null, twoDaysAgo, 30), StudySessionResponse.class).getBody();
        String stranger = newSession();
        UUID strangersCourse = createCourse(stranger, "Curso de outra pessoa");

        ResponseEntity<Map> edit = api().put()
                .uri("/api/v1/sessions/" + saved.id())
                .header(HttpHeaders.COOKIE, stranger)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body(strangersCourse, null, twoDaysAgo, 30))
                .retrieve()
                .toEntity(Map.class);
        ResponseEntity<Map> delete = api().delete()
                .uri("/api/v1/sessions/" + saved.id())
                .header(HttpHeaders.COOKIE, stranger)
                .retrieve()
                .toEntity(Map.class);
        List<StudySessionResponse> strangersList = api().get()
                .uri("/api/v1/sessions")
                .header(HttpHeaders.COOKIE, stranger)
                .retrieve()
                .body(SESSIONS);

        assertThat(edit.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(delete.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(strangersList).isEmpty();
        assertThat(create(body(strangersCourse, null, twoDaysAgo, 30), Map.class).getStatusCode())
                .as("cannot log time on someone else's course").isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void theListCanBeNarrowedByPeriodAndCourse() {
        UUID otherCourse = createCourse(session, "Conceitos Básicos de Redes");
        Instant tenDaysAgo = twoDaysAgo.minus(Duration.ofDays(8));
        StudySessionResponse recent = create(body(courseId, null, twoDaysAgo, 30), StudySessionResponse.class).getBody();
        StudySessionResponse older = create(body(otherCourse, null, tenDaysAgo, 30), StudySessionResponse.class).getBody();
        LocalDate recentDay = LocalDate.ofInstant(twoDaysAgo, SAO_PAULO);

        assertThat(list("")).extracting(StudySessionResponse::id).containsExactly(recent.id(), older.id());
        assertThat(list("?from=" + recentDay + "&to=" + recentDay)).extracting(StudySessionResponse::id)
                .containsExactly(recent.id());
        assertThat(list("?courseId=" + otherCourse)).extracting(StudySessionResponse::id).containsExactly(older.id());

        ResponseEntity<Map> backwards = api().get()
                .uri("/api/v1/sessions?from=" + recentDay + "&to=" + recentDay.minusDays(1))
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .toEntity(Map.class);
        assertThat(backwards.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void deletingACourseDeletesItsSessions() {
        create(body(courseId, null, twoDaysAgo, 30), StudySessionResponse.class);

        api().delete().uri("/api/v1/courses/" + courseId).header(HttpHeaders.COOKIE, session).retrieve().toBodilessEntity();

        assertThat(list("")).isEmpty();
    }

    private static Map<String, Object> body(UUID course, UUID lesson, Instant startedAt, int minutes) {
        Map<String, Object> body = new HashMap<>();
        body.put("courseId", course);
        body.put("lessonId", lesson);
        body.put("startedAt", startedAt.toString());
        body.put("durationMinutes", minutes);
        return body;
    }

    private <T> ResponseEntity<T> create(Map<String, Object> body, Class<T> type) {
        return api().post()
                .uri("/api/v1/sessions")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .toEntity(type);
    }

    private <T> ResponseEntity<T> update(UUID id, Map<String, Object> body, Class<T> type) {
        return api().put()
                .uri("/api/v1/sessions/" + id)
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .toEntity(type);
    }

    private List<StudySessionResponse> list(String query) {
        return api().get()
                .uri("/api/v1/sessions" + query)
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .body(SESSIONS);
    }

    private UUID createCourse(String cookie, String name) {
        return api().post()
                .uri("/api/v1/courses")
                .header(HttpHeaders.COOKIE, cookie)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("name", name))
                .retrieve()
                .body(CourseResponse.class)
                .id();
    }

    @SuppressWarnings("unchecked")
    private UUID importLesson(UUID course, String title) {
        List<Map<String, Object>> created = api().post()
                .uri("/api/v1/courses/" + course + "/lessons/import")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("titles", List.of(title)))
                .retrieve()
                .body(List.class);
        return UUID.fromString((String) created.getLast().get("id"));
    }
}
