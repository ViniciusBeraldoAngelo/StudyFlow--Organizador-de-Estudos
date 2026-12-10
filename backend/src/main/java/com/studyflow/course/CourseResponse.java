package com.studyflow.course;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Public view of a course, with its lesson counts.
 *
 * @param progress completed lessons as a whole percentage, rounded down (0 when there are no lessons)
 */
public record CourseResponse(
        UUID id,
        String name,
        String institution,
        String link,
        String color,
        CourseStatus status,
        LocalDate targetDate,
        Instant createdAt,
        Instant updatedAt,
        long lessonCount,
        long completedLessonCount,
        int progress) {

    public static CourseResponse from(Course course, long lessonCount, long completedLessonCount) {
        return new CourseResponse(
                course.getId(),
                course.getName(),
                course.getInstitution(),
                course.getLink(),
                course.getColor(),
                course.getStatus(),
                course.getTargetDate(),
                course.getCreatedAt(),
                course.getUpdatedAt(),
                lessonCount,
                completedLessonCount,
                lessonCount == 0 ? 0 : (int) (completedLessonCount * 100 / lessonCount));
    }
}
