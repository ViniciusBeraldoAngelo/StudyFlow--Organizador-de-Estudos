package com.studyflow.study.session;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.UUID;

/**
 * Body to enter a session by hand or correct one (RF07).
 *
 * @param lessonId        optional; must belong to the course
 * @param durationMinutes study time, from 1 minute (RN03) to 12 hours
 */
public record SessionRequest(
        @NotNull(message = "Escolha o curso.")
        UUID courseId,

        UUID lessonId,

        @NotNull(message = "Informe quando a sessão começou.")
        Instant startedAt,

        @NotNull(message = "Informe a duração.")
        @Min(value = 1, message = "A sessão precisa ter pelo menos 1 minuto.")
        @Max(value = 720, message = "A sessão pode ter no máximo 12 horas.")
        Integer durationMinutes) {
}
