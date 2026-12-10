package com.studyflow.study.timer;

import com.studyflow.course.Course;
import com.studyflow.course.CourseRepository;
import com.studyflow.course.lesson.Lesson;
import com.studyflow.course.lesson.LessonRepository;
import com.studyflow.study.session.SessionSource;
import com.studyflow.study.session.StudySession;
import com.studyflow.study.session.StudySessionRepository;
import com.studyflow.study.session.StudySessionResponse;
import com.studyflow.study.session.StudySessionService;
import com.studyflow.study.settings.StudySettings;
import com.studyflow.study.settings.StudySettingsService;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The study timer (RF05): start, pause, resume and stop, which saves the session (RF06), in free or
 * Pomodoro mode (RF17). Rules: one timer per user (RN02), sessions under a minute are not saved (RN03),
 * after four hours the study must be confirmed or the session closes at the question (RN04), and in
 * Pomodoro mode only focus counts (RN11–RN13).
 *
 * <p>RN04 is applied whenever the timer is read or touched, so no background job is needed:
 * an unanswered timer is closed the next time the user opens the app.
 */
@Service
@Transactional
public class TimerService {

    private final ActiveTimerRepository timers;
    private final StudySessionRepository sessions;
    private final StudySessionService sessionService;
    private final CourseRepository courses;
    private final LessonRepository lessons;
    private final StudySettingsService settingsService;
    private final Clock clock;

    public TimerService(ActiveTimerRepository timers, StudySessionRepository sessions,
            StudySessionService sessionService, CourseRepository courses, LessonRepository lessons,
            StudySettingsService settingsService, Clock clock) {
        this.timers = timers;
        this.sessions = sessions;
        this.sessionService = sessionService;
        this.courses = courses;
        this.lessons = lessons;
        this.settingsService = settingsService;
        this.clock = clock;
    }

    public TimerStatusResponse status(UUID userId) {
        Optional<ActiveTimer> found = timers.findById(userId);
        if (found.isEmpty()) {
            return new TimerStatusResponse(null, null);
        }
        Instant now = clock.instant();
        ActiveTimer timer = found.get();
        if (timer.expired(now)) {
            return new TimerStatusResponse(null, finish(timer, now));
        }
        return new TimerStatusResponse(describe(timer, now), null);
    }

    public TimerResponse start(UUID userId, StartTimerRequest request) {
        sessionService.requireCourseAndLesson(userId, request.courseId(), request.lessonId());
        Instant now = clock.instant();

        Optional<ActiveTimer> existing = timers.findById(userId);
        if (existing.isPresent()) {
            if (!existing.get().expired(now)) {
                throw new TimerAlreadyRunningException();
            }
            finish(existing.get(), now);
            timers.flush();
        }

        TimerMode mode = request.modeOrDefault();
        ActiveTimer timer;
        if (mode == TimerMode.POMODORO) {
            StudySettings settings = settingsService.of(userId);
            timer = ActiveTimer.pomodoro(userId, request.courseId(), request.lessonId(), now,
                    PomodoroLengths.ofMinutes(settings.getFocusMinutes(), settings.getShortBreakMinutes(),
                            settings.getLongBreakMinutes()),
                    settings.isAutoStartNextPhase());
        } else {
            timer = new ActiveTimer(userId, request.courseId(), request.lessonId(), now);
        }
        try {
            timers.saveAndFlush(timer);
        } catch (DataIntegrityViolationException raced) {
            // Two starts at the same time: the primary key lets only one through (RN02).
            throw new TimerAlreadyRunningException();
        }
        settingsService.rememberMode(userId, mode);
        return describe(timer, now);
    }

    @Transactional(noRollbackFor = TimerExpiredException.class)
    public TimerResponse pause(UUID userId) {
        Instant now = clock.instant();
        ActiveTimer timer = running(userId, now);
        timer.pause(now);
        return describe(timer, now);
    }

    @Transactional(noRollbackFor = TimerExpiredException.class)
    public TimerResponse resume(UUID userId) {
        Instant now = clock.instant();
        ActiveTimer timer = running(userId, now);
        timer.resume(now);
        return describe(timer, now);
    }

    /** RN04: "yes, I am still studying". */
    @Transactional(noRollbackFor = TimerExpiredException.class)
    public TimerResponse confirm(UUID userId) {
        Instant now = clock.instant();
        ActiveTimer timer = running(userId, now);
        timer.confirm(now);
        return describe(timer, now);
    }

    /** RF17: ends the break now and starts focusing. */
    @Transactional(noRollbackFor = TimerExpiredException.class)
    public TimerResponse skipBreak(UUID userId) {
        Instant now = clock.instant();
        ActiveTimer timer = running(userId, now);
        timer.skipBreak(now);
        return describe(timer, now);
    }

    /** RN12: stops the current pomodoro without counting it; its focus minutes stay as study. */
    @Transactional(noRollbackFor = TimerExpiredException.class)
    public TimerResponse interrupt(UUID userId) {
        Instant now = clock.instant();
        ActiveTimer timer = running(userId, now);
        timer.interrupt(now);
        return describe(timer, now);
    }

    /** RF06: saves the session, unless it lasted under a minute (RN03). */
    public StopTimerResponse stop(UUID userId) {
        Instant now = clock.instant();
        ActiveTimer timer = timers.findById(userId).orElseThrow(NoActiveTimerException::new);
        long elapsed = timer.secondsToSave(now);
        StudySessionResponse saved = finish(timer, now);
        return new StopTimerResponse(saved, saved == null, elapsed);
    }

    /** Throws the timer away without saving anything (the user started it by mistake). */
    public void discard(UUID userId) {
        timers.delete(timers.findById(userId).orElseThrow(NoActiveTimerException::new));
    }

    /** The user's timer, closing it first if the RN04 question went unanswered. */
    private ActiveTimer running(UUID userId, Instant now) {
        ActiveTimer timer = timers.findById(userId).orElseThrow(NoActiveTimerException::new);
        if (timer.expired(now)) {
            finish(timer, now);
            throw new TimerExpiredException();
        }
        return timer;
    }

    /** Removes the timer and saves its session; returns null when it was too short to keep. */
    private StudySessionResponse finish(ActiveTimer timer, Instant now) {
        long seconds = timer.secondsToSave(now);
        Instant end = timer.endToSave(now);
        int pomodoros = timer.pomodorosToSave(now);
        timers.delete(timer);
        if (seconds < StudySession.MIN_SECONDS) {
            return null;
        }
        // RN13: the pomodoros of one run form a single session that records how many were finished.
        SessionSource source = timer.getMode() == TimerMode.POMODORO ? SessionSource.POMODORO : SessionSource.TIMER;
        StudySession session = sessions.save(new StudySession(timer.getUserId(), timer.getCourseId(),
                timer.getLessonId(), timer.getStartedAt(), end, (int) seconds, source, pomodoros, now));
        return sessionService.describe(timer.getUserId(), session);
    }

    private TimerResponse describe(ActiveTimer timer, Instant now) {
        Course course = courses.findById(timer.getCourseId()).orElse(null);
        Lesson lesson = timer.getLessonId() == null ? null : lessons.findById(timer.getLessonId()).orElse(null);
        Instant question = timer.questionAskedAt(now);
        TimerResponse.PomodoroState pomodoro = null;
        if (timer.getMode() == TimerMode.POMODORO) {
            ActiveTimer.Projection projection = timer.project(now);
            pomodoro = new TimerResponse.PomodoroState(projection.phase(), projection.phaseElapsedSeconds(),
                    projection.phaseLengthSeconds(), projection.completed(), ActiveTimer.LONG_BREAK_EVERY,
                    timer.isAutoStart());
        }
        return new TimerResponse(
                timer.getCourseId(),
                course != null ? course.getName() : null,
                course != null ? course.getColor() : null,
                lesson != null ? lesson.getId() : null,
                lesson != null ? lesson.getTitle() : null,
                timer.getMode(),
                timer.getStartedAt(),
                timer.isPaused(now),
                timer.studySeconds(now),
                now,
                question != null,
                question != null ? question.plus(ActiveTimer.ANSWER_WINDOW) : null,
                pomodoro);
    }
}
