package com.studyflow.study.timer;

import static org.assertj.core.api.Assertions.assertThat;

import com.studyflow.course.CourseResponse;
import com.studyflow.study.session.SessionSource;
import com.studyflow.study.session.StudySessionResponse;
import com.studyflow.study.settings.StudySettingsResponse;
import com.studyflow.support.MutableClock;
import com.studyflow.support.PostgresIntegrationTest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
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
import org.springframework.test.context.bean.override.convention.TestBean;

/** RF05, RF06 and RN02–RN04 through the HTTP API, with a clock the test moves forward. */
class TimerApiTests extends PostgresIntegrationTest {

    private static final MutableClock CLOCK = new MutableClock();
    private static final ParameterizedTypeReference<List<StudySessionResponse>> SESSIONS =
            new ParameterizedTypeReference<>() { };

    @TestBean
    Clock clock;

    static Clock clock() {
        return CLOCK;
    }

    private String session;
    private UUID courseId;

    @BeforeEach
    void setUp() {
        CLOCK.reset();
        session = newSession();
        courseId = createCourse(session, "CS50's Introduction to Computer Science");
    }

    @Test
    void thereIsNoTimerUntilOneStarts() {
        TimerStatusResponse status = status();
        assertThat(status.timer()).isNull();
        assertThat(status.autoStopped()).isNull();
    }

    @Test
    void startShowsTheCourseAndTheTimeKeepsCountingOnTheServer() {
        ResponseEntity<TimerResponse> started = start(courseId, null);

        assertThat(started.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(started.getBody().courseName()).isEqualTo("CS50's Introduction to Computer Science");
        assertThat(started.getBody().courseColor()).startsWith("#");
        assertThat(started.getBody().elapsedSeconds()).isZero();

        CLOCK.advance(Duration.ofMinutes(5));
        TimerResponse timer = status().timer();
        assertThat(timer.elapsedSeconds()).isEqualTo(300);
        assertThat(timer.paused()).isFalse();
        assertThat(timer.serverTime()).isEqualTo(CLOCK.instant());
    }

    @Test
    void onlyOneTimerCanRunAtATime() {
        UUID otherCourse = createCourse(session, "Conceitos Básicos de Redes");
        start(courseId, null);

        ResponseEntity<Map> second = startRaw(otherCourse, null);

        assertThat(second.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(second.getBody().get("title")).isEqualTo("Cronômetro em andamento");
    }

    @Test
    void pausesAreNotCountedAndStopSavesTheSession() {
        start(courseId, null);
        CLOCK.advance(Duration.ofMinutes(10));
        assertThat(action("/pause").getBody().paused()).isTrue();
        CLOCK.advance(Duration.ofMinutes(30));
        assertThat(status().timer().elapsedSeconds()).isEqualTo(600);

        action("/resume");
        CLOCK.advance(Duration.ofMinutes(5));
        ResponseEntity<StopTimerResponse> stopped = stop();

        assertThat(stopped.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(stopped.getBody().discarded()).isFalse();
        StudySessionResponse saved = stopped.getBody().session();
        assertThat(saved.durationSeconds()).isEqualTo(15 * 60);
        assertThat(saved.source()).isEqualTo(SessionSource.TIMER);
        assertThat(saved.courseName()).isEqualTo("CS50's Introduction to Computer Science");
        assertThat(Duration.between(saved.startedAt(), saved.endedAt())).isEqualTo(Duration.ofMinutes(45));
        assertThat(status().timer()).isNull();
        assertThat(sessions()).extracting(StudySessionResponse::id).containsExactly(saved.id());
    }

    @Test
    void sessionsUnderOneMinuteAreNotSaved() {
        start(courseId, null);
        CLOCK.advance(Duration.ofSeconds(45));

        StopTimerResponse stopped = stop().getBody();

        assertThat(stopped.discarded()).isTrue();
        assertThat(stopped.session()).isNull();
        assertThat(stopped.elapsedSeconds()).isEqualTo(45);
        assertThat(sessions()).isEmpty();
        assertThat(status().timer()).isNull();
    }

    @Test
    void afterFourHoursTheStudyMustBeConfirmed() {
        Instant startedAt = start(courseId, null).getBody().startedAt();
        CLOCK.advance(Duration.ofHours(4).plusMinutes(5));

        TimerResponse asking = status().timer();
        assertThat(asking.confirmationRequired()).isTrue();
        assertThat(asking.confirmationDeadline()).isEqualTo(startedAt.plus(Duration.ofHours(4)).plus(ActiveTimer.ANSWER_WINDOW));

        TimerResponse confirmed = action("/confirm").getBody();
        assertThat(confirmed.confirmationRequired()).isFalse();
        assertThat(confirmed.confirmationDeadline()).isNull();
        assertThat(confirmed.elapsedSeconds()).isEqualTo(Duration.ofHours(4).plusMinutes(5).toSeconds());
    }

    @Test
    void anUnansweredQuestionClosesTheSessionAtTheQuestionTime() {
        Instant startedAt = start(courseId, null).getBody().startedAt();
        CLOCK.advance(Duration.ofHours(7));

        TimerStatusResponse status = status();

        assertThat(status.timer()).isNull();
        assertThat(status.autoStopped().durationSeconds()).isEqualTo(4 * 3600);
        assertThat(status.autoStopped().endedAt()).isEqualTo(startedAt.plus(Duration.ofHours(4)));
        assertThat(status().autoStopped()).as("reported only once").isNull();
        assertThat(sessions()).hasSize(1);
    }

    @Test
    void touchingAnExpiredTimerSavesTheSessionAndExplainsWhy() {
        start(courseId, null);
        CLOCK.advance(Duration.ofHours(5));

        ResponseEntity<Map> pause = api().post()
                .uri("/api/v1/timer/pause")
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .toEntity(Map.class);

        assertThat(pause.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(pause.getBody().get("title")).isEqualTo("Cronômetro encerrado");
        assertThat(sessions()).hasSize(1);
        assertThat(status().timer()).isNull();
    }

    @Test
    void anExpiredTimerDoesNotBlockANewOne() {
        start(courseId, null);
        CLOCK.advance(Duration.ofHours(6));

        assertThat(start(courseId, null).getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(sessions()).hasSize(1);
    }

    @Test
    void theLessonIsOptionalButMustBeOfTheCourse() {
        UUID otherCourse = createCourse(session, "CS50's Introduction to Databases with SQL");
        UUID foreignLesson = importLesson(otherCourse, "Lecture 0 – Querying");
        UUID lesson = importLesson(courseId, "Semana 0 – Scratch");

        assertThat(startRaw(courseId, foreignLesson).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        TimerResponse started = start(courseId, lesson).getBody();
        assertThat(started.lessonTitle()).isEqualTo("Semana 0 – Scratch");
    }

    @Test
    void anotherUsersCourseCannotBeTimed() {
        UUID strangersCourse = createCourse(newSession(), "Curso de outra pessoa");
        assertThat(startRaw(strangersCourse, null).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void discardThrowsTheTimerAwayWithoutSaving() {
        start(courseId, null);
        CLOCK.advance(Duration.ofMinutes(20));

        ResponseEntity<Void> discarded = api().delete()
                .uri("/api/v1/timer")
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .toBodilessEntity();

        assertThat(discarded.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(sessions()).isEmpty();
        assertThat(stopRaw().getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void pomodoroCountsOnlyFocusAndRecordsTheFinishedPomodoros() {
        TimerResponse started = startPomodoro().getBody();
        assertThat(started.mode()).isEqualTo(TimerMode.POMODORO);
        assertThat(started.pomodoro().phase()).isEqualTo(PomodoroPhase.FOCUS);
        assertThat(started.pomodoro().phaseLengthSeconds()).isEqualTo(25 * 60);
        assertThat(started.pomodoro().autoStart()).isFalse();

        CLOCK.advance(Duration.ofMinutes(40));
        TimerResponse waiting = status().timer();
        assertThat(waiting.pomodoro().phase()).isEqualTo(PomodoroPhase.SHORT_BREAK);
        assertThat(waiting.pomodoro().completed()).isEqualTo(1);
        assertThat(waiting.paused()).as("the break waits for Começar").isTrue();
        assertThat(waiting.elapsedSeconds()).isEqualTo(25 * 60);

        action("/skip-break");
        CLOCK.advance(Duration.ofMinutes(10));
        TimerResponse interrupted = action("/interrupt").getBody();
        assertThat(interrupted.pomodoro().completed()).as("RN12").isEqualTo(1);
        assertThat(interrupted.elapsedSeconds()).isEqualTo(35 * 60);

        StudySessionResponse saved = stop().getBody().session();
        assertThat(saved.source()).isEqualTo(SessionSource.POMODORO);
        assertThat(saved.pomodorosCompleted()).isEqualTo(1);
        assertThat(saved.durationSeconds()).isEqualTo(35 * 60);
    }

    @Test
    void pomodoroUsesTheSavedSettingsAndTheModeIsRemembered() {
        assertThat(settings().lastMode()).isEqualTo(TimerMode.FREE);
        ResponseEntity<StudySettingsResponse> saved = api().put()
                .uri("/api/v1/settings/study")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("focusMinutes", 50, "shortBreakMinutes", 10, "longBreakMinutes", 30, "autoStartNextPhase", true))
                .retrieve()
                .toEntity(StudySettingsResponse.class);
        assertThat(saved.getStatusCode()).isEqualTo(HttpStatus.OK);

        TimerResponse started = startPomodoro().getBody();

        assertThat(started.pomodoro().phaseLengthSeconds()).isEqualTo(50 * 60);
        assertThat(started.pomodoro().autoStart()).isTrue();
        assertThat(settings().lastMode()).isEqualTo(TimerMode.POMODORO);
        CLOCK.advance(Duration.ofMinutes(55));
        TimerResponse onBreak = status().timer();
        assertThat(onBreak.pomodoro().phase()).isEqualTo(PomodoroPhase.SHORT_BREAK);
        assertThat(onBreak.paused()).isFalse();
        assertThat(onBreak.pomodoro().phaseElapsedSeconds()).isEqualTo(5 * 60);
    }

    @Test
    void settingsAreValidated() {
        ResponseEntity<Map> refused = api().put()
                .uri("/api/v1/settings/study")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("focusMinutes", 2, "shortBreakMinutes", 5, "longBreakMinutes", 15, "autoStartNextPhase", false))
                .retrieve()
                .toEntity(Map.class);

        assertThat(refused.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(refused.getBody().get("errors").toString()).contains("focusMinutes");
        assertThat(settings().focusMinutes()).isEqualTo(25);
    }

    @Test
    void freeTimersRefusePomodoroActions() {
        start(courseId, null);
        ResponseEntity<Map> skip = api().post()
                .uri("/api/v1/timer/skip-break")
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .toEntity(Map.class);
        assertThat(skip.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(status().timer().pomodoro()).isNull();
    }

    private ResponseEntity<TimerResponse> startPomodoro() {
        return api().post()
                .uri("/api/v1/timer")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("courseId", courseId, "mode", "POMODORO"))
                .retrieve()
                .toEntity(TimerResponse.class);
    }

    private StudySettingsResponse settings() {
        return api().get()
                .uri("/api/v1/settings/study")
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .body(StudySettingsResponse.class);
    }

    private ResponseEntity<TimerResponse> start(UUID course, UUID lesson) {
        return api().post()
                .uri("/api/v1/timer")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(startBody(course, lesson))
                .retrieve()
                .toEntity(TimerResponse.class);
    }

    private ResponseEntity<Map> startRaw(UUID course, UUID lesson) {
        return api().post()
                .uri("/api/v1/timer")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(startBody(course, lesson))
                .retrieve()
                .toEntity(Map.class);
    }

    private static Map<String, Object> startBody(UUID course, UUID lesson) {
        Map<String, Object> body = new HashMap<>();
        body.put("courseId", course);
        if (lesson != null) {
            body.put("lessonId", lesson);
        }
        return body;
    }

    private ResponseEntity<TimerResponse> action(String path) {
        return api().post()
                .uri("/api/v1/timer" + path)
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .toEntity(TimerResponse.class);
    }

    private ResponseEntity<StopTimerResponse> stop() {
        return api().post()
                .uri("/api/v1/timer/stop")
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .toEntity(StopTimerResponse.class);
    }

    private ResponseEntity<Map> stopRaw() {
        return api().post()
                .uri("/api/v1/timer/stop")
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .toEntity(Map.class);
    }

    private TimerStatusResponse status() {
        return api().get()
                .uri("/api/v1/timer")
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .body(TimerStatusResponse.class);
    }

    private List<StudySessionResponse> sessions() {
        return api().get()
                .uri("/api/v1/sessions")
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .body(SESSIONS);
    }

    private UUID createCourse(String cookie, String name) {
        return api().post()
                .uri("/api/v1/courses")
                .header(HttpHeaders.COOKIE, cookie)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("name", name, "status", "ACTIVE"))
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
