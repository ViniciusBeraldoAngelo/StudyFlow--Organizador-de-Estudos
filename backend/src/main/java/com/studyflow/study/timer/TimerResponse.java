package com.studyflow.study.timer;

import java.time.Instant;
import java.util.UUID;

/**
 * The running timer. The app shows {@code elapsedSeconds} and, while not paused, adds the time
 * passed since {@code serverTime}, so a wrong phone clock does not change the count.
 *
 * @param elapsedSeconds       study seconds: pauses, and Pomodoro breaks, excluded (RN11)
 * @param paused               also true while a Pomodoro phase waits for "Começar"
 * @param confirmationRequired RN04: the app must ask "still studying?"
 * @param confirmationDeadline RN04: without an answer by then, the session closes at the question time
 * @param pomodoro             the Pomodoro state, or null in free mode
 */
public record TimerResponse(
        UUID courseId,
        String courseName,
        String courseColor,
        UUID lessonId,
        String lessonTitle,
        TimerMode mode,
        Instant startedAt,
        boolean paused,
        long elapsedSeconds,
        Instant serverTime,
        boolean confirmationRequired,
        Instant confirmationDeadline,
        PomodoroState pomodoro) {

    /**
     * @param phaseElapsedSeconds seconds already done in the current phase (pauses excluded)
     * @param completed           pomodoros finished in this session (RN12, RN13)
     */
    public record PomodoroState(
            PomodoroPhase phase,
            long phaseElapsedSeconds,
            long phaseLengthSeconds,
            int completed,
            int longBreakEvery,
            boolean autoStart) {
    }
}
