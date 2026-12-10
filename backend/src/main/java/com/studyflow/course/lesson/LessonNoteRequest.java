package com.studyflow.course.lesson;

import jakarta.validation.constraints.Size;

/** Body of {@code PUT …/lessons/{lessonId}/note}. Empty text removes the note. */
public record LessonNoteRequest(
        @Size(max = Lesson.MAX_NOTE_LENGTH, message = "A anotação pode ter no máximo 2.000 caracteres.")
        String text) {
}
