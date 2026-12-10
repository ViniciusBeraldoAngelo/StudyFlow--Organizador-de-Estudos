package com.studyflow.course.lesson;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RenameLessonRequest(
        @NotBlank(message = "Informe o nome da aula.")
        @Size(max = LessonIndexParser.MAX_TITLE_LENGTH, message = "O nome da aula pode ter no máximo 300 caracteres.")
        String title) {
}
