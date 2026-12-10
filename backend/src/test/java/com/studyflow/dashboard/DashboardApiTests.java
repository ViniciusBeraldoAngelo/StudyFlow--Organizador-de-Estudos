package com.studyflow.dashboard;

import static org.assertj.core.api.Assertions.assertThat;

import com.studyflow.course.CourseResponse;
import com.studyflow.support.MutableClock;
import com.studyflow.support.PostgresIntegrationTest;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.bean.override.convention.TestBean;

/** RF09 through the HTTP API, with "now" set to a Wednesday afternoon in São Paulo. */
class DashboardApiTests extends PostgresIntegrationTest {

    private static final ZoneId SAO_PAULO = ZoneId.of("America/Sao_Paulo");
    private static final MutableClock CLOCK = new MutableClock();

    @TestBean
    Clock clock;

    static Clock clock() {
        return CLOCK;
    }

    private LocalDate wednesday;
    private String session;
    private UUID courseId;

    @BeforeEach
    void setUp() {
        // Wednesday of the current real week, so session cookies issued "now" stay valid.
        wednesday = LocalDate.now(SAO_PAULO).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)).plusDays(2);
        CLOCK.setTo(wednesday.atTime(15, 0).atZone(SAO_PAULO).toInstant());
        session = newSession();
        courseId = createCourse(Map.of("name", "CS50's Introduction to Computer Science", "status", "ACTIVE"));
    }

    @Test
    void anEmptyDashboardHasZerosAndTheActiveCourses() {
        DashboardResponse dashboard = dashboard();

        assertThat(dashboard.today()).isEqualTo(wednesday);
        assertThat(dashboard.weekStart()).isEqualTo(wednesday.minusDays(2));
        assertThat(dashboard.weekSeconds()).isZero();
        assertThat(dashboard.days()).hasSize(7).allSatisfy(day -> assertThat(day.seconds()).isZero());
        assertThat(dashboard.days().getFirst().date().getDayOfWeek()).isEqualTo(DayOfWeek.MONDAY);
        assertThat(dashboard.streak().days()).isZero();
        assertThat(dashboard.streak().minMinutesPerDay()).isEqualTo(15);
        assertThat(dashboard.courses()).extracting(DashboardResponse.ActiveCourse::name)
                .containsExactly("CS50's Introduction to Computer Science");
        assertThat(dashboard.courses().getFirst().pace()).isEqualTo(PaceStatus.NO_LESSONS);
    }

    @Test
    void weekHoursDaysAndStreakComeFromTheSessions() {
        logStudy(wednesday, 20);                 // today
        logStudy(wednesday.minusDays(1), 25);    // Tuesday
        logStudy(wednesday.minusDays(2), 30);    // Monday
        logStudy(wednesday.minusDays(3), 40);    // last Sunday
        logStudy(wednesday.minusDays(4), 15);    // last Saturday
        logStudy(wednesday.minusDays(6), 60);    // last Thursday (the streak broke on Friday)

        DashboardResponse dashboard = dashboard();

        assertThat(dashboard.days()).extracting(DashboardResponse.Day::seconds)
                .containsExactly(1800L, 1500L, 1200L, 0L, 0L, 0L, 0L);
        assertThat(dashboard.weekSeconds()).isEqualTo(4500);
        assertThat(dashboard.lastWeekSeconds()).isEqualTo((40 + 15 + 60) * 60);
        assertThat(dashboard.streak().days()).isEqualTo(5);
        assertThat(dashboard.streak().todayCounts()).isTrue();
    }

    @Test
    void theStreakMinimumIsConfigurable() {
        logStudy(wednesday, 20);
        logStudy(wednesday.minusDays(1), 40);

        ResponseEntity<Map> saved = api().put()
                .uri("/api/v1/settings/study")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("focusMinutes", 25, "shortBreakMinutes", 5, "longBreakMinutes", 15,
                        "autoStartNextPhase", false, "streakMinMinutes", 30))
                .retrieve()
                .toEntity(Map.class);

        assertThat(saved.getStatusCode()).isEqualTo(HttpStatus.OK);
        DashboardResponse.Streak streak = dashboard().streak();
        assertThat(streak.minMinutesPerDay()).isEqualTo(30);
        assertThat(streak.days()).as("today is short, yesterday counts").isEqualTo(1);
        assertThat(streak.todayCounts()).isFalse();
    }

    @Test
    void coursesShowTheirPaceAgainstTheDeadline() {
        UUID withDeadline = createCourse(Map.of("name", "CS50's Introduction to Databases with SQL", "status", "ACTIVE",
                "targetDate", wednesday.plusWeeks(4).toString()));
        createCourse(Map.of("name", "Na fila", "status", "QUEUED"));
        List<UUID> lessonIds = importLessons(withDeadline, 8);

        DashboardResponse.ActiveCourse behind = course(dashboard(), withDeadline);
        assertThat(behind.pace()).isEqualTo(PaceStatus.BEHIND);
        assertThat(behind.requiredPerWeek()).isEqualTo(2.0);

        lessonIds.subList(0, 4).forEach(lesson -> complete(withDeadline, lesson));

        DashboardResponse dashboard = dashboard();
        DashboardResponse.ActiveCourse onTrack = course(dashboard, withDeadline);
        assertThat(onTrack.pace()).isEqualTo(PaceStatus.ON_TRACK);
        assertThat(onTrack.progress()).isEqualTo(50);
        assertThat(onTrack.recentPerWeek()).isEqualTo(2.0);
        assertThat(dashboard.courses()).extracting(DashboardResponse.ActiveCourse::name).doesNotContain("Na fila");
        assertThat(course(dashboard, courseId).pace()).isEqualTo(PaceStatus.NO_LESSONS);
    }

    @Test
    void anotherUsersStudyDoesNotCount() {
        logStudy(wednesday, 50);
        String stranger = newSession();

        DashboardResponse theirs = api().get()
                .uri("/api/v1/dashboard")
                .header(HttpHeaders.COOKIE, stranger)
                .retrieve()
                .body(DashboardResponse.class);

        assertThat(theirs.weekSeconds()).isZero();
        assertThat(theirs.courses()).isEmpty();
    }

    private DashboardResponse dashboard() {
        return api().get().uri("/api/v1/dashboard").header(HttpHeaders.COOKIE, session).retrieve()
                .body(DashboardResponse.class);
    }

    private static DashboardResponse.ActiveCourse course(DashboardResponse dashboard, UUID id) {
        return dashboard.courses().stream().filter(course -> course.id().equals(id)).findFirst().orElseThrow();
    }

    /** A manual session at 10:00 (São Paulo) of the given day. */
    private void logStudy(LocalDate day, int minutes) {
        Map<String, Object> body = new HashMap<>();
        body.put("courseId", courseId);
        body.put("startedAt", day.atTime(LocalTime.of(10, 0)).atZone(SAO_PAULO).toInstant().toString());
        body.put("durationMinutes", minutes);
        ResponseEntity<Map> created = api().post()
                .uri("/api/v1/sessions")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .toEntity(Map.class);
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }

    private UUID createCourse(Map<String, Object> body) {
        return api().post()
                .uri("/api/v1/courses")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(CourseResponse.class)
                .id();
    }

    @SuppressWarnings("unchecked")
    private List<UUID> importLessons(UUID course, int count) {
        List<String> titles = new java.util.ArrayList<>();
        for (int index = 1; index <= count; index++) {
            titles.add("Lecture " + index);
        }
        List<Map<String, Object>> created = api().post()
                .uri("/api/v1/courses/" + course + "/lessons/import")
                .header(HttpHeaders.COOKIE, session)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("titles", titles))
                .retrieve()
                .body(List.class);
        return created.stream().map(lesson -> UUID.fromString((String) lesson.get("id"))).toList();
    }

    private void complete(UUID course, UUID lesson) {
        api().put()
                .uri("/api/v1/courses/" + course + "/lessons/" + lesson + "/completion")
                .header(HttpHeaders.COOKIE, session)
                .retrieve()
                .toBodilessEntity();
    }
}
