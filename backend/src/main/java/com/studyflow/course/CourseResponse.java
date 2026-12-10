package com.studyflow.course;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Public view of a course. Lesson counts and progress arrive with the lessons (RF03/RF04). */
public record CourseResponse(
        UUID id,
        String name,
        String institution,
        String link,
        String color,
        CourseStatus status,
        LocalDate targetDate,
        Instant createdAt,
        Instant updatedAt) {

    public static CourseResponse from(Course course) {
        return new CourseResponse(
                course.getId(),
                course.getName(),
                course.getInstitution(),
                course.getLink(),
                course.getColor(),
                course.getStatus(),
                course.getTargetDate(),
                course.getCreatedAt(),
                course.getUpdatedAt());
    }
}
