package com.studyflow.study.timer;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

/**
 * Body of {@code POST /api/v1/timer}. The lesson is optional and must belong to the course.
 * Without a mode, the timer runs free.
 */
public record StartTimerRequest(
        @NotNull(message = "Escolha o curso.")
        UUID courseId,

        UUID lessonId,

        TimerMode mode) {

    public TimerMode modeOrDefault() {
        return mode != null ? mode : TimerMode.FREE;
    }
}
