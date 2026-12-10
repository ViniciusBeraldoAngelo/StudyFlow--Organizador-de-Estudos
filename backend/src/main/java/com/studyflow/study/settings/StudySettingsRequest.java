package com.studyflow.study.settings;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** Body of {@code PUT /api/v1/settings/study}. The last mode is not set here: starting a timer records it. */
public record StudySettingsRequest(
        @NotNull(message = "Informe o tempo de foco.")
        @Min(value = 5, message = "O foco precisa ter pelo menos 5 minutos.")
        @Max(value = 90, message = "O foco pode ter no máximo 90 minutos.")
        Integer focusMinutes,

        @NotNull(message = "Informe a pausa curta.")
        @Min(value = 1, message = "A pausa curta precisa ter pelo menos 1 minuto.")
        @Max(value = 30, message = "A pausa curta pode ter no máximo 30 minutos.")
        Integer shortBreakMinutes,

        @NotNull(message = "Informe a pausa longa.")
        @Min(value = 5, message = "A pausa longa precisa ter pelo menos 5 minutos.")
        @Max(value = 60, message = "A pausa longa pode ter no máximo 60 minutos.")
        Integer longBreakMinutes,

        @NotNull(message = "Diga se a próxima fase começa sozinha.")
        Boolean autoStartNextPhase,

        /** RN06; optional: when left out, the current value is kept. */
        @Min(value = 5, message = "O mínimo do dia precisa ser de pelo menos 5 minutos.")
        @Max(value = 240, message = "O mínimo do dia pode ser de no máximo 4 horas.")
        Integer streakMinMinutes) {
}
