package com.studyflow.course.lesson;

import static org.assertj.core.api.Assertions.assertThat;

import com.studyflow.course.CourseResponse;
import com.studyflow.support.PostgresIntegrationTest;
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

/** RF03 and RF04 through the HTTP API, against a real database. */
class LessonApiTests extends PostgresIntegrationTest {

    private static final ParameterizedTypeReference<List<LessonResponse>> LESSONS = new ParameterizedTypeReference<>() { };

    private String session;
    private UUID courseId;

    @BeforeEach
    void createCourse() {
        session = newSession();
        courseId = api().post()
                .uri("/api/v1/courses")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("name", "CS50's Introduction to AI with Python"))
                .retrieve()
                .body(CourseResponse.class)
                .id();
    }

    @Test
    void previewParsesThePastedIndexWithoutSavingAnything() {
        ResponseEntity<PreviewResponse> preview = api().post()
                .uri(lessonsPath() + "/preview")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("text", "Lecture 0 – Search\n\nLecture 1 – Knowledge\n  Lecture 2 – Uncertainty  \n"))
                .retrieve()
                .toEntity(PreviewResponse.class);

        assertThat(preview.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(preview.getBody().titles()).containsExactly("Lecture 0 – Search", "Lecture 1 – Knowledge", "Lecture 2 – Uncertainty");
        assertThat(preview.getBody().skippedLines()).isEqualTo(1);
        assertThat(list()).isEmpty();
    }

    @Test
    void importCreatesTheLessonsInOrderAfterTheExistingOnes() {
        importTitles("Lecture 0 – Search", "Lecture 1 – Knowledge");

        ResponseEntity<List<LessonResponse>> second = api().post()
                .uri(lessonsPath() + "/import")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("titles", List.of("Lecture 2 – Uncertainty")))
                .retrieve()
                .toEntity(LESSONS);

        assertThat(second.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(second.getBody()).extracting(LessonResponse::position).containsExactly(1, 2, 3);
        assertThat(second.getBody()).extracting(LessonResponse::title)
                .containsExactly("Lecture 0 – Search", "Lecture 1 – Knowledge", "Lecture 2 – Uncertainty");
        assertThat(second.getBody()).noneMatch(LessonResponse::completed);
    }

    @Test
    void importRefusesBlankTitlesAndEmptyLists() {
        ResponseEntity<Map> blank = post(lessonsPath() + "/import", Map.of("titles", List.of("Aula 1", " ")));
        ResponseEntity<Map> empty = post(lessonsPath() + "/import", Map.of("titles", List.of()));

        assertThat(blank.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(empty.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        @SuppressWarnings("unchecked")
        Map<String, Object> errors = (Map<String, Object>) empty.getBody().get("errors");
        assertThat(errors).containsEntry("titles", "Inclua pelo menos uma aula.");
    }

    @Test
    void renamesALesson() {
        LessonResponse first = importTitles("Lecture 0 – Serch").getFirst();

        ResponseEntity<LessonResponse> renamed = api().patch()
                .uri(lessonsPath() + "/" + first.id())
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("title", "Lecture 0 – Search"))
                .retrieve()
                .toEntity(LessonResponse.class);

        assertThat(renamed.getBody().title()).isEqualTo("Lecture 0 – Search");
    }

    @Test
    void reordersTheLessons() {
        List<LessonResponse> lessons = importTitles("A", "B", "C");
        List<UUID> newOrder = List.of(lessons.get(2).id(), lessons.get(0).id(), lessons.get(1).id());

        ResponseEntity<List<LessonResponse>> reordered = api().put()
                .uri(lessonsPath() + "/order")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("lessonIds", newOrder))
                .retrieve()
                .toEntity(LESSONS);

        assertThat(reordered.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(list()).extracting(LessonResponse::title).containsExactly("C", "A", "B");
        assertThat(list()).extracting(LessonResponse::position).containsExactly(1, 2, 3);
    }

    @Test
    void refusesAnOrderThatMissesOrRepeatsLessons() {
        List<LessonResponse> lessons = importTitles("A", "B");

        ResponseEntity<Map> missing = put(lessonsPath() + "/order", Map.of("lessonIds", List.of(lessons.get(0).id())));
        ResponseEntity<Map> repeated = put(lessonsPath() + "/order",
                Map.of("lessonIds", List.of(lessons.get(0).id(), lessons.get(0).id())));

        assertThat(missing.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(missing.getBody()).containsEntry("title", "Ordem inválida");
        assertThat(repeated.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(list()).extracting(LessonResponse::title).containsExactly("A", "B");
    }

    @Test
    void deletingALessonClosesTheGapInTheNumbering() {
        List<LessonResponse> lessons = importTitles("A", "B", "C");

        ResponseEntity<Void> deleted = api().delete()
                .uri(lessonsPath() + "/" + lessons.get(1).id())
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .toBodilessEntity();

        assertThat(deleted.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(list()).extracting(LessonResponse::title).containsExactly("A", "C");
        assertThat(list()).extracting(LessonResponse::position).containsExactly(1, 2);
    }

    @Test
    void completingLessonsUpdatesTheCourseProgress() {
        List<LessonResponse> lessons = importTitles("A", "B", "C");

        LessonResponse done = complete(lessons.get(0).id()).getBody();
        complete(lessons.get(1).id());
        complete(lessons.get(1).id());

        assertThat(done.completed()).isTrue();
        assertThat(done.completedAt()).isNotNull();
        CourseResponse course = course();
        assertThat(course.lessonCount()).isEqualTo(3);
        assertThat(course.completedLessonCount()).isEqualTo(2);
        assertThat(course.progress()).isEqualTo(66);
    }

    @Test
    void reopeningALessonUndoesTheCompletion() {
        LessonResponse lesson = importTitles("A").getFirst();
        complete(lesson.id());

        ResponseEntity<LessonResponse> reopened = api().delete()
                .uri(lessonsPath() + "/" + lesson.id() + "/completion")
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .toEntity(LessonResponse.class);

        assertThat(reopened.getBody().completed()).isFalse();
        assertThat(course().progress()).isZero();
    }

    @Test
    void anotherUsersCourseAndLessonsAreHidden() {
        LessonResponse lesson = importTitles("A").getFirst();
        String someoneElse = newSession();

        ResponseEntity<Map> read = api().get()
                .uri(lessonsPath())
                .header(HttpHeaders.COOKIE, someoneElse)
                .retrieve()
                .toEntity(Map.class);
        ResponseEntity<Map> completion = api().put()
                .uri(lessonsPath() + "/" + lesson.id() + "/completion")
                .header(HttpHeaders.COOKIE, someoneElse)
                .retrieve()
                .toEntity(Map.class);

        assertThat(read.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(completion.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(list().getFirst().completed()).isFalse();
    }

    @Test
    void aLessonFromAnotherCourseIsNotFound() {
        LessonResponse lesson = importTitles("A").getFirst();
        UUID otherCourse = api().post()
                .uri("/api/v1/courses")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("name", "Outro curso"))
                .retrieve()
                .body(CourseResponse.class)
                .id();

        ResponseEntity<Map> response = api().put()
                .uri("/api/v1/courses/" + otherCourse + "/lessons/" + lesson.id() + "/completion")
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .toEntity(Map.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(response.getBody()).containsEntry("title", "Aula não encontrada");
    }

    @Test
    void theCourseListShowsEachCoursesProgress() {
        complete(importTitles("A", "B").getFirst().id());

        List<CourseResponse> courses = api().get()
                .uri("/api/v1/courses")
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .body(new ParameterizedTypeReference<List<CourseResponse>>() { });

        assertThat(courses).singleElement().satisfies(course -> {
            assertThat(course.lessonCount()).isEqualTo(2);
            assertThat(course.progress()).isEqualTo(50);
        });
    }

    @Test
    void aLessonCanHaveANoteThatIsEditedLater() {
        LessonResponse lesson = importTitles("Week 4 – Memory").getFirst();
        assertThat(lesson.note()).isNull();

        ResponseEntity<LessonResponse> written = writeNote(lesson.id(), "  Ponteiros fizeram sentido com o swap.  ");
        assertThat(written.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(written.getBody().note()).isEqualTo("Ponteiros fizeram sentido com o swap.");
        assertThat(written.getBody().noteUpdatedAt()).isNotNull();

        writeNote(lesson.id(), "Revisar malloc e free.");
        assertThat(list().getFirst().note()).isEqualTo("Revisar malloc e free.");

        LessonResponse cleared = writeNote(lesson.id(), "   ").getBody();
        assertThat(cleared.note()).isNull();
        assertThat(cleared.noteUpdatedAt()).isNull();
    }

    @Test
    void notesHaveALimitAndStayPrivate() {
        LessonResponse lesson = importTitles("A").getFirst();

        ResponseEntity<Map> tooLong = put(lessonsPath() + "/" + lesson.id() + "/note", Map.of("text", "x".repeat(2001)));
        ResponseEntity<Map> stranger = api().put()
                .uri(lessonsPath() + "/" + lesson.id() + "/note")
                .header(HttpHeaders.COOKIE, newSession())
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("text", "invasão"))
                .retrieve()
                .toEntity(Map.class);

        assertThat(tooLong.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(tooLong.getBody().get("errors").toString()).contains("no máximo 2.000 caracteres");
        assertThat(stranger.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(list().getFirst().note()).isNull();
    }

    private ResponseEntity<LessonResponse> writeNote(UUID lessonId, String text) {
        return api().put()
                .uri(lessonsPath() + "/" + lessonId + "/note")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("text", text))
                .retrieve()
                .toEntity(LessonResponse.class);
    }

    private String lessonsPath() {
        return "/api/v1/courses/" + courseId + "/lessons";
    }

    private List<LessonResponse> importTitles(String... titles) {
        return api().post()
                .uri(lessonsPath() + "/import")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("titles", List.of(titles)))
                .retrieve()
                .body(LESSONS);
    }

    private List<LessonResponse> list() {
        return api().get().uri(lessonsPath()).header(HttpHeaders.COOKIE, session).retrieve().body(LESSONS);
    }

    private CourseResponse course() {
        return api().get()
                .uri("/api/v1/courses/" + courseId)
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .body(CourseResponse.class);
    }

    private ResponseEntity<LessonResponse> complete(UUID lessonId) {
        return api().put()
                .uri(lessonsPath() + "/" + lessonId + "/completion")
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .toEntity(LessonResponse.class);
    }

    private ResponseEntity<Map> post(String path, Object body) {
        return api().post().uri(path).header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON).body(body).retrieve().toEntity(Map.class);
    }

    private ResponseEntity<Map> put(String path, Object body) {
        return api().put().uri(path).header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON).body(body).retrieve().toEntity(Map.class);
    }
}
