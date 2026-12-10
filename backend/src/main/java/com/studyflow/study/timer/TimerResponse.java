package com.studyflow.study.timer;

import java.time.Instant;
import java.util.UUID;

/**
 * The running timer. The app shows {@code elapsedSeconds} and, while not paused, adds the time
 * passed since {@code serverTime}, so a wrong phone clock does not change the count.
 *
 * @param confirmationRequired RN04: the app must ask "still studying?"
 * @param confirmationDeadline RN04: without an answer by then, the session closes at the question time
 */
public record TimerResponse(
        UUID courseId,
        String courseName,
        String courseColor,
        UUID lessonId,
        String lessonTitle,
        Instant startedAt,
        boolean paused,
        Instant pausedAt,
        long elapsedSeconds,
        Instant serverTime,
        boolean confirmationRequired,
        Instant confirmationDeadline) {
}
