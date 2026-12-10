package com.studyflow.study.timer;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

/** Body of {@code POST /api/v1/timer}. The lesson is optional and must belong to the course. */
public record StartTimerRequest(
        @NotNull(message = "Escolha o curso.")
        UUID courseId,

        UUID lessonId) {
}
