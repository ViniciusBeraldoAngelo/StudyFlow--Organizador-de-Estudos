package com.studyflow.course.lesson;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

/** The reviewed titles, in order. They are added after the lessons the course already has. */
public record ImportRequest(
        @NotEmpty(message = "Inclua pelo menos uma aula.")
        @Size(max = LessonService.MAX_LESSONS, message = "Importe no máximo 500 aulas de uma vez.")
        List<@NotBlank(message = "O nome da aula não pode ficar em branco.")
             @Size(max = LessonIndexParser.MAX_TITLE_LENGTH, message = "O nome da aula pode ter no máximo 300 caracteres.")
             String> titles) {
}
