package com.studyflow.course.lesson;

import java.time.Instant;
import java.util.UUID;

public record LessonResponse(UUID id, String title, int position, boolean completed, Instant completedAt) {

    public static LessonResponse from(Lesson lesson) {
        return new LessonResponse(lesson.getId(), lesson.getTitle(), lesson.getPosition(), lesson.isCompleted(),
                lesson.getCompletedAt());
    }
}
