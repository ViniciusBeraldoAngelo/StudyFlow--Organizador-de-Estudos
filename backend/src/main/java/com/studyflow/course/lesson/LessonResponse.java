package com.studyflow.course.lesson;

import java.time.Instant;
import java.util.UUID;

/**
 * @param note RF08: the user's note about the lesson, or null
 */
public record LessonResponse(UUID id, String title, int position, boolean completed, Instant completedAt,
        String note, Instant noteUpdatedAt) {

    public static LessonResponse from(Lesson lesson) {
        return new LessonResponse(lesson.getId(), lesson.getTitle(), lesson.getPosition(), lesson.isCompleted(),
                lesson.getCompletedAt(), lesson.getNote(), lesson.getNoteUpdatedAt());
    }
}
