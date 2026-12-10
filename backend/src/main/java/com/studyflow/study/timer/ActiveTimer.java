package com.studyflow.study.timer;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.springframework.data.domain.Persistable;

/**
 * The timer that is running for a user (RF05). Keyed by the user, so there is at most one (RN02).
 *
 * <p>Only instants are stored, never a counter that ticks: the elapsed time is always worked out
 * from them, which is why the timer stays right with the tab closed or the phone locked.
 *
 * <p>In Pomodoro mode (RF17) the phases that ended while nobody was looking are worked out the same
 * way: {@link #project} replays them up to "now", and every action first saves that replay.
 */
@Entity
@Table(name = "active_timers")
public class ActiveTimer implements Persistable<UUID> {

    /** RN04: after this much study without an answer, the app asks if the study goes on. */
    public static final Duration CONFIRM_AFTER = Duration.ofHours(4);
    /** RN04: time to answer before the session is closed at the moment of the question. */
    public static final Duration ANSWER_WINDOW = Duration.ofMinutes(15);
    /** RF17: every fourth pomodoro is followed by a long break. */
    public static final int LONG_BREAK_EVERY = 4;
    /** A safety net for the replay; RN04 closes a timer long before this many phases. */
    private static final int MAX_REPLAYED_PHASES = 10_000;

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "course_id", nullable = false)
    private UUID courseId;

    @Column(name = "lesson_id")
    private UUID lessonId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16, updatable = false)
    private TimerMode mode = TimerMode.FREE;

    @Column(name = "started_at", nullable = false, updatable = false)
    private Instant startedAt;

    @Column(name = "paused_at")
    private Instant pausedAt;

    /** Free mode: seconds spent paused since the start. */
    @Column(name = "paused_seconds", nullable = false)
    private long pausedSeconds;

    /** Study seconds at the last "still studying?" answer (RN04). */
    @Column(name = "confirmed_seconds", nullable = false)
    private long confirmedSeconds;

    @Enumerated(EnumType.STRING)
    @Column(length = 16)
    private PomodoroPhase phase;

    @Column(name = "phase_started_at")
    private Instant phaseStartedAt;

    /** Pomodoro mode: seconds spent paused in the current phase. */
    @Column(name = "phase_paused_seconds", nullable = false)
    private long phasePausedSeconds;

    @Column(name = "completed_pomodoros", nullable = false)
    private int completedPomodoros;

    @Column(name = "banked_focus_seconds", nullable = false)
    private long bankedFocusSeconds;

    @Column(name = "focus_seconds")
    private Integer focusSeconds;

    @Column(name = "short_break_seconds")
    private Integer shortBreakSeconds;

    @Column(name = "long_break_seconds")
    private Integer longBreakSeconds;

    @Column(name = "auto_start", nullable = false)
    private boolean autoStart;

    @Transient
    private boolean isNew;

    protected ActiveTimer() {
        // required by JPA
    }

    /** A free-mode timer, running from {@code now}. */
    public ActiveTimer(UUID userId, UUID courseId, UUID lessonId, Instant now) {
        this.userId = userId;
        this.courseId = courseId;
        this.lessonId = lessonId;
        this.startedAt = now;
        this.isNew = true;
    }

    /** A Pomodoro timer whose first focus phase starts at {@code now}. */
    public static ActiveTimer pomodoro(UUID userId, UUID courseId, UUID lessonId, Instant now,
            PomodoroLengths lengths, boolean autoStart) {
        ActiveTimer timer = new ActiveTimer(userId, courseId, lessonId, now);
        timer.mode = TimerMode.POMODORO;
        timer.phase = PomodoroPhase.FOCUS;
        timer.phaseStartedAt = now;
        timer.focusSeconds = lengths.focusSeconds();
        timer.shortBreakSeconds = lengths.shortBreakSeconds();
        timer.longBreakSeconds = lengths.longBreakSeconds();
        timer.autoStart = autoStart;
        return timer;
    }

    /** Seconds of study so far: pauses never count, and in Pomodoro mode breaks don't either (RN11). */
    public long studySeconds(Instant now) {
        if (mode == TimerMode.POMODORO) {
            return project(now).studySeconds();
        }
        Instant until = pausedAt != null ? pausedAt : now;
        return Math.max(0, Duration.between(startedAt, until).toSeconds() - pausedSeconds);
    }

    public boolean isPaused(Instant now) {
        return mode == TimerMode.POMODORO ? project(now).pausedAt() != null : pausedAt != null;
    }

    /** Pausing twice keeps the first pause. */
    public void pause(Instant now) {
        settle(now);
        if (pausedAt == null) {
            pausedAt = now;
        }
    }

    /** Resuming a running timer does nothing. In Pomodoro mode this also starts a phase that is waiting. */
    public void resume(Instant now) {
        settle(now);
        if (pausedAt == null) {
            return;
        }
        long paused = Duration.between(pausedAt, now).toSeconds();
        if (mode == TimerMode.POMODORO) {
            phasePausedSeconds += paused;
        } else {
            pausedSeconds += paused;
        }
        pausedAt = null;
    }

    /** RN04: whether the "still studying?" question is due. */
    public boolean needsConfirmation(Instant now) {
        return questionAskedAt(now) != null;
    }

    /** RN04: when the question became due, or null while it is not due. */
    public Instant questionAskedAt(Instant now) {
        if (mode == TimerMode.POMODORO) {
            return project(now).questionAt();
        }
        long overshoot = studySeconds(now) - limitSeconds();
        if (overshoot < 0) {
            return null;
        }
        Instant reference = pausedAt != null ? pausedAt : now;
        return reference.minusSeconds(overshoot);
    }

    /** RN04: the question went unanswered, so the session must be closed at the moment it was asked. */
    public boolean expired(Instant now) {
        Instant question = questionAskedAt(now);
        return question != null && !now.isBefore(question.plus(ANSWER_WINDOW));
    }

    /** RN04: "yes, still studying" — the next question comes after another four hours. */
    public void confirm(Instant now) {
        settle(now);
        confirmedSeconds = studySeconds(now);
    }

    /** Study seconds to save when stopping: unanswered time after the question does not count. */
    public long secondsToSave(Instant now) {
        return needsConfirmation(now) ? limitSeconds() : studySeconds(now);
    }

    /** Wall-clock end of the session to save. */
    public Instant endToSave(Instant now) {
        Instant question = questionAskedAt(now);
        if (question != null) {
            return question;
        }
        if (mode == TimerMode.POMODORO) {
            Instant paused = project(now).pausedAt();
            return paused != null ? paused : now;
        }
        return pausedAt != null ? pausedAt : now;
    }

    /** Pomodoros to record with the session (RN12, RN13). */
    public int pomodorosToSave(Instant now) {
        if (mode != TimerMode.POMODORO) {
            return 0;
        }
        Projection projection = project(now);
        return projection.questionAt() != null ? projection.completedAtQuestion() : projection.completed();
    }

    /** "Pular pausa": the break ends now and a focus phase starts. */
    public void skipBreak(Instant now) {
        requirePomodoro();
        settle(now);
        if (phase == PomodoroPhase.FOCUS) {
            throw new TimerActionNotAllowedException("Não há pausa para pular", "Você está numa fase de foco.");
        }
        startPhase(PomodoroPhase.FOCUS, now, false);
    }

    /**
     * "Interromper" (RN12): the pomodoro is not counted as finished, but its focus minutes are kept
     * as study. A fresh focus phase waits for "Começar".
     */
    public void interrupt(Instant now) {
        requirePomodoro();
        settle(now);
        Projection current = project(now);
        if (phase != PomodoroPhase.FOCUS) {
            throw new TimerActionNotAllowedException("Nada para interromper", "Você está numa pausa. Use “Pular pausa”.");
        }
        if (current.phaseElapsedSeconds() == 0) {
            throw new TimerActionNotAllowedException("Nada para interromper", "Este pomodoro ainda não começou.");
        }
        bankedFocusSeconds += current.phaseElapsedSeconds();
        startPhase(PomodoroPhase.FOCUS, now, true);
    }

    /**
     * Where a Pomodoro timer stands at {@code now}, replaying the phases that ended since the last
     * saved state. Pure: nothing is changed.
     */
    public Projection project(Instant now) {
        requirePomodoro();
        PomodoroPhase currentPhase = phase;
        Instant start = phaseStartedAt;
        long paused = phasePausedSeconds;
        Instant pause = pausedAt;
        int completed = completedPomodoros;
        long banked = bankedFocusSeconds;
        long limit = limitSeconds();
        Instant question = null;
        int completedAtQuestion = 0;

        for (int replayed = 0; replayed < MAX_REPLAYED_PHASES; replayed++) {
            long length = lengthOf(currentPhase);
            Instant until = pause != null ? pause : now;
            long elapsed = Math.min(length, Math.max(0, Duration.between(start, until).toSeconds() - paused));

            // RN04: study only grows in focus, so the four-hour mark always falls inside a focus phase.
            if (question == null && currentPhase == PomodoroPhase.FOCUS && banked + elapsed >= limit) {
                question = start.plusSeconds(paused + (limit - banked));
                completedAtQuestion = completed;
            }
            boolean phaseOver = pause == null && !now.isBefore(start.plusSeconds(paused + length));
            if (!phaseOver || (question != null && !now.isBefore(question.plus(ANSWER_WINDOW)))) {
                long study = banked + (currentPhase == PomodoroPhase.FOCUS ? elapsed : 0);
                return new Projection(currentPhase, start, paused, pause, completed, banked, elapsed, length,
                        study, question, completedAtQuestion);
            }

            Instant end = start.plusSeconds(paused + length);
            if (currentPhase == PomodoroPhase.FOCUS) {
                completed++;
                banked += length;
            }
            currentPhase = nextPhase(currentPhase, completed);
            start = end;
            paused = 0;
            pause = autoStart ? null : end;
        }
        throw new IllegalStateException("Pomodoro replay did not settle for user " + userId);
    }

    /** Saves the replay, so actions apply to the phase the user is actually in. */
    private void settle(Instant now) {
        if (mode != TimerMode.POMODORO) {
            return;
        }
        Projection projection = project(now);
        phase = projection.phase();
        phaseStartedAt = projection.phaseStartedAt();
        phasePausedSeconds = projection.phasePausedSeconds();
        pausedAt = projection.pausedAt();
        completedPomodoros = projection.completed();
        bankedFocusSeconds = projection.bankedFocusSeconds();
    }

    private void startPhase(PomodoroPhase next, Instant now, boolean waiting) {
        phase = next;
        phaseStartedAt = now;
        phasePausedSeconds = 0;
        pausedAt = waiting ? now : null;
    }

    private static PomodoroPhase nextPhase(PomodoroPhase current, int completed) {
        if (current != PomodoroPhase.FOCUS) {
            return PomodoroPhase.FOCUS;
        }
        return completed % LONG_BREAK_EVERY == 0 ? PomodoroPhase.LONG_BREAK : PomodoroPhase.SHORT_BREAK;
    }

    private long lengthOf(PomodoroPhase which) {
        return switch (which) {
            case FOCUS -> focusSeconds;
            case SHORT_BREAK -> shortBreakSeconds;
            case LONG_BREAK -> longBreakSeconds;
        };
    }

    private long limitSeconds() {
        return confirmedSeconds + CONFIRM_AFTER.toSeconds();
    }

    private void requirePomodoro() {
        if (mode != TimerMode.POMODORO) {
            throw new TimerActionNotAllowedException("Disponível só no Pomodoro", "Este cronômetro está no modo livre.");
        }
    }

    @Override
    public UUID getId() {
        return userId;
    }

    @Override
    public boolean isNew() {
        return isNew;
    }

    @PostLoad
    @PostPersist
    void markNotNew() {
        isNew = false;
    }

    public UUID getUserId() {
        return userId;
    }

    public UUID getCourseId() {
        return courseId;
    }

    public UUID getLessonId() {
        return lessonId;
    }

    public TimerMode getMode() {
        return mode;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getPausedAt() {
        return pausedAt;
    }

    public boolean isAutoStart() {
        return autoStart;
    }

    /**
     * A Pomodoro timer at a given moment.
     *
     * @param pausedAt            set while paused, or while a phase waits for "Começar"
     * @param questionAt          RN04: when "still studying?" became due, or null
     * @param completedAtQuestion pomodoros finished before that question
     */
    public record Projection(
            PomodoroPhase phase,
            Instant phaseStartedAt,
            long phasePausedSeconds,
            Instant pausedAt,
            int completed,
            long bankedFocusSeconds,
            long phaseElapsedSeconds,
            long phaseLengthSeconds,
            long studySeconds,
            Instant questionAt,
            int completedAtQuestion) {
    }
}
