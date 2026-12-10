package com.studyflow.course.lesson;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** The course index as the user pasted it. */
public record PreviewRequest(
        @NotNull(message = "Cole o índice do curso.")
        @Size(max = 50_000, message = "O texto colado é grande demais. Importe em partes.")
        String text) {
}
