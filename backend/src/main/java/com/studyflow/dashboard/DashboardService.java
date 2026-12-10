package com.studyflow.dashboard;

import com.studyflow.course.Course;
import com.studyflow.course.CourseRepository;
import com.studyflow.course.CourseStatus;
import com.studyflow.course.lesson.LessonRepository;
import com.studyflow.course.lesson.LessonRepository.LessonCount;
import com.studyflow.study.session.StudySession;
import com.studyflow.study.session.StudySessionRepository;
import com.studyflow.study.settings.StudySettingsService;
import com.studyflow.user.UserRepository;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The numbers of the home screen (RF09), all computed in the user's time zone (RN07). */
@Service
@Transactional(readOnly = true)
public class DashboardService {

    /** How far back the streak is followed. A longer streak is shown as this many days. */
    static final int STREAK_LOOKBACK_DAYS = 400;

    private final StudySessionRepository sessions;
    private final CourseRepository courses;
    private final LessonRepository lessons;
    private final UserRepository users;
    private final StudySettingsService settingsService;
    private final Clock clock;

    public DashboardService(StudySessionRepository sessions, CourseRepository courses, LessonRepository lessons,
            UserRepository users, StudySettingsService settingsService, Clock clock) {
        this.sessions = sessions;
        this.courses = courses;
        this.lessons = lessons;
        this.users = users;
        this.settingsService = settingsService;
        this.clock = clock;
    }

    public DashboardResponse of(UUID userId) {
        ZoneId zone = users.findById(userId).map(user -> ZoneId.of(user.getTimeZone())).orElse(ZoneId.of("America/Sao_Paulo"));
        LocalDate today = LocalDate.now(clock.withZone(zone));
        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));

        Map<LocalDate, Long> perDay = studyPerDay(userId, zone, today);
        List<DashboardResponse.Day> days = new ArrayList<>();
        long weekSeconds = 0;
        long lastWeekSeconds = 0;
        for (int offset = 0; offset < 7; offset++) {
            long seconds = perDay.getOrDefault(weekStart.plusDays(offset), 0L);
            days.add(new DashboardResponse.Day(weekStart.plusDays(offset), seconds));
            weekSeconds += seconds;
            lastWeekSeconds += perDay.getOrDefault(weekStart.minusDays(7 - offset), 0L);
        }

        int minMinutes = settingsService.of(userId).getStreakMinMinutes();
        return new DashboardResponse(today, weekStart, weekSeconds, lastWeekSeconds,
                streak(perDay, today, minMinutes), days, activeCourses(userId, zone, today));
    }

    /** Study seconds per calendar day; a session belongs to the day it started. */
    private Map<LocalDate, Long> studyPerDay(UUID userId, ZoneId zone, LocalDate today) {
        Instant from = today.minusDays(STREAK_LOOKBACK_DAYS).atStartOfDay(zone).toInstant();
        Instant to = today.plusDays(1).atStartOfDay(zone).toInstant();
        Map<LocalDate, Long> perDay = new HashMap<>();
        for (StudySession session : sessions
                .findByUserIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtDesc(userId, from, to)) {
            perDay.merge(LocalDate.ofInstant(session.getStartedAt(), zone), (long) session.getDurationSeconds(), Long::sum);
        }
        return perDay;
    }

    /** RN06: today does not break the streak until it is over, so counting starts yesterday when today is short. */
    static DashboardResponse.Streak streak(Map<LocalDate, Long> perDay, LocalDate today, int minMinutes) {
        long minimum = minMinutes * 60L;
        boolean todayCounts = perDay.getOrDefault(today, 0L) >= minimum;
        LocalDate day = todayCounts ? today : today.minusDays(1);
        int count = 0;
        while (count < STREAK_LOOKBACK_DAYS && perDay.getOrDefault(day, 0L) >= minimum) {
            count++;
            day = day.minusDays(1);
        }
        return new DashboardResponse.Streak(count, minMinutes, todayCounts);
    }

    private List<DashboardResponse.ActiveCourse> activeCourses(UUID userId, ZoneId zone, LocalDate today) {
        List<Course> active = courses.findByOwnerIdAndStatusOrderByCreatedAtAsc(userId, CourseStatus.ACTIVE);
        if (active.isEmpty()) {
            return List.of();
        }
        List<UUID> ids = active.stream().map(Course::getId).toList();
        Map<UUID, LessonCount> counts = lessons.countByCourseIds(ids).stream()
                .collect(Collectors.toMap(LessonCount::getCourseId, Function.identity()));
        Instant since = clock.instant().minus(Duration.ofDays(CoursePace.RECENT_DAYS));
        Map<UUID, Long> recent = lessons.countCompletedSince(ids, since).stream()
                .collect(Collectors.toMap(LessonCount::getCourseId, LessonCount::getCompleted));

        return active.stream().map(course -> {
            LessonCount count = counts.get(course.getId());
            long total = count == null ? 0 : count.getTotal();
            long completed = count == null ? 0 : count.getCompleted();
            CoursePace pace = CoursePace.of(today, course.getTargetDate(), total, completed,
                    recent.getOrDefault(course.getId(), 0L));
            return new DashboardResponse.ActiveCourse(course.getId(), course.getName(), course.getInstitution(),
                    course.getColor(), total, completed, total == 0 ? 0 : (int) (completed * 100 / total),
                    course.getTargetDate(), pace.status(), pace.requiredPerWeek(), pace.recentPerWeek());
        }).toList();
    }
}
