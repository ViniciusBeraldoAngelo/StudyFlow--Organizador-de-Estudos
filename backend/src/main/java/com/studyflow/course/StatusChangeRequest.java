package com.studyflow.course;

import jakarta.validation.constraints.NotNull;

/** Body of {@code PATCH /api/v1/courses/{id}/status}. */
public record StatusChangeRequest(@NotNull(message = "Informe o novo status.") CourseStatus status) {
}
