package com.studyflow.study.session;

import java.time.Instant;
import java.util.UUID;

/**
 * A session as the app shows it, with the course and lesson names so lists need no extra calls.
 *
 * @param durationSeconds study time only (pauses excluded)
 */
public record StudySessionResponse(
        UUID id,
        UUID courseId,
        String courseName,
        String courseColor,
        UUID lessonId,
        String lessonTitle,
        Instant startedAt,
        Instant endedAt,
        int durationSeconds,
        SessionSource source,
        int pomodorosCompleted) {
}
