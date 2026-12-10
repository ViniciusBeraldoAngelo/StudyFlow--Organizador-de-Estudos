package com.studyflow.course.lesson;

import jakarta.validation.constraints.NotEmpty;
import java.util.List;
import java.util.UUID;

/** Every lesson id of the course, once each, in the new order. */
public record ReorderLessonsRequest(@NotEmpty(message = "Envie a lista de aulas na nova ordem.") List<UUID> lessonIds) {
}
