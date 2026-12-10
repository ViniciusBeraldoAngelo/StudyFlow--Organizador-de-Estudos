package com.studyflow.study.session;

import com.studyflow.course.Course;
import com.studyflow.course.CourseNotFoundException;
import com.studyflow.course.CourseRepository;
import com.studyflow.course.lesson.Lesson;
import com.studyflow.course.lesson.LessonNotFoundException;
import com.studyflow.course.lesson.LessonRepository;
import com.studyflow.user.UserRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Study history: list, enter by hand, correct and delete sessions (RF06, RF07). Scoped to the user (RN10). */
@Service
@Transactional
public class StudySessionService {

    static final int DEFAULT_PERIOD_DAYS = 30;
    static final int MAX_PERIOD_DAYS = 366;
    /** Small tolerance for the phone's clock being a little ahead of the server's. */
    private static final Duration CLOCK_TOLERANCE = Duration.ofMinutes(1);

    private final StudySessionRepository sessions;
    private final CourseRepository courses;
    private final LessonRepository lessons;
    private final UserRepository users;
    private final Clock clock;

    public StudySessionService(StudySessionRepository sessions, CourseRepository courses, LessonRepository lessons,
            UserRepository users, Clock clock) {
        this.sessions = sessions;
        this.courses = courses;
        this.lessons = lessons;
        this.users = users;
        this.clock = clock;
    }

    /**
     * Sessions that started between two days (both included), counted in the user's time zone (RN07).
     * Without dates, the last 30 days up to today.
     */
    @Transactional(readOnly = true)
    public List<StudySessionResponse> list(UUID userId, LocalDate from, LocalDate to, UUID courseId) {
        ZoneId zone = zoneOf(userId);
        LocalDate last = to != null ? to : LocalDate.now(clock.withZone(zone));
        LocalDate first = from != null ? from : last.minusDays(DEFAULT_PERIOD_DAYS - 1L);
        if (first.isAfter(last)) {
            throw new InvalidSessionException("Período inválido", "A data inicial precisa ser anterior à final.");
        }
        if (ChronoUnit.DAYS.between(first, last) >= MAX_PERIOD_DAYS) {
            throw new InvalidSessionException("Período inválido", "Escolha um período de até um ano.");
        }

        Instant start = first.atStartOfDay(zone).toInstant();
        Instant end = last.plusDays(1).atStartOfDay(zone).toInstant();
        List<StudySession> found = courseId == null
                ? sessions.findByUserIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtDesc(
                        userId, start, end)
                : sessions.findByUserIdAndCourseIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtDesc(
                        userId, courseId, start, end);
        return describe(userId, found);
    }

    /** RF07: a session entered by hand, for when the timer was forgotten. */
    public StudySessionResponse create(UUID userId, SessionRequest request) {
        requireCourseAndLesson(userId, request.courseId(), request.lessonId());
        Instant start = request.startedAt();
        int seconds = request.durationMinutes() * 60;
        Instant end = start.plusSeconds(seconds);
        requirePast(end);
        if (sessions.overlaps(userId, start, end)) {
            throw new SessionOverlapException();
        }

        StudySession session = sessions.save(new StudySession(userId, request.courseId(), request.lessonId(),
                start, end, seconds, SessionSource.MANUAL, 0, clock.instant()));
        return describe(userId, session);
    }

    /**
     * RF07: corrects a session. When the start and the minutes are the ones already shown,
     * the exact timing is kept (a timed session is not rounded just because its course changed).
     */
    public StudySessionResponse update(UUID userId, UUID sessionId, SessionRequest request) {
        StudySession session = sessions.findByIdAndUserId(sessionId, userId).orElseThrow(SessionNotFoundException::new);
        requireCourseAndLesson(userId, request.courseId(), request.lessonId());

        boolean sameTiming = request.startedAt().equals(session.getStartedAt())
                && request.durationMinutes() == session.getDurationSeconds() / 60;
        Instant start = request.startedAt();
        int seconds = sameTiming ? session.getDurationSeconds() : request.durationMinutes() * 60;
        Instant end = sameTiming ? session.getEndedAt() : start.plusSeconds(seconds);
        if (!sameTiming) {
            requirePast(end);
            if (sessions.overlapsOthers(userId, sessionId, start, end)) {
                throw new SessionOverlapException();
            }
        }

        session.correct(request.courseId(), request.lessonId(), start, end, seconds, clock.instant());
        return describe(userId, session);
    }

    public void delete(UUID userId, UUID sessionId) {
        sessions.delete(sessions.findByIdAndUserId(sessionId, userId).orElseThrow(SessionNotFoundException::new));
    }

    public StudySessionResponse describe(UUID userId, StudySession session) {
        return describe(userId, List.of(session)).getFirst();
    }

    /** Adds course and lesson names, loading each in one query. */
    public List<StudySessionResponse> describe(UUID userId, List<StudySession> found) {
        if (found.isEmpty()) {
            return List.of();
        }
        Map<UUID, Course> courseById = courses.findByOwnerIdOrderByCreatedAtAsc(userId).stream()
                .collect(Collectors.toMap(Course::getId, Function.identity()));
        Set<UUID> lessonIds = found.stream().map(StudySession::getLessonId).filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<UUID, Lesson> lessonById = lessonIds.isEmpty() ? Map.of() : lessons.findAllById(lessonIds).stream()
                .collect(Collectors.toMap(Lesson::getId, Function.identity()));

        return found.stream().map(session -> {
            Course course = courseById.get(session.getCourseId());
            Lesson lesson = session.getLessonId() == null ? null : lessonById.get(session.getLessonId());
            return new StudySessionResponse(
                    session.getId(),
                    session.getCourseId(),
                    course != null ? course.getName() : null,
                    course != null ? course.getColor() : null,
                    session.getLessonId(),
                    lesson != null ? lesson.getTitle() : null,
                    session.getStartedAt(),
                    session.getEndedAt(),
                    session.getDurationSeconds(),
                    session.getSource(),
                    session.getPomodorosCompleted());
        }).toList();
    }

    /** The course must be the user's, and the lesson (when given) must be of that course. */
    public void requireCourseAndLesson(UUID userId, UUID courseId, UUID lessonId) {
        courses.findByIdAndOwnerId(courseId, userId).orElseThrow(CourseNotFoundException::new);
        if (lessonId != null) {
            lessons.findByIdAndCourseId(lessonId, courseId).orElseThrow(LessonNotFoundException::new);
        }
    }

    private void requirePast(Instant end) {
        if (end.isAfter(clock.instant().plus(CLOCK_TOLERANCE))) {
            throw new InvalidSessionException("Horário inválido", "A sessão não pode terminar no futuro.");
        }
    }

    private ZoneId zoneOf(UUID userId) {
        return users.findById(userId).map(user -> ZoneId.of(user.getTimeZone())).orElse(ZoneId.of("America/Sao_Paulo"));
    }
}
