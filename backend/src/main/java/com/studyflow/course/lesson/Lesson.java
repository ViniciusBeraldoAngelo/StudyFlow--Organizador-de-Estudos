package com.studyflow.course.lesson;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** One lesson (or module) of a course, in a fixed order (RF03). */
@Entity
@Table(name = "lessons")
public class Lesson {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "course_id", nullable = false, updatable = false)
    private UUID courseId;

    @Column(nullable = false, length = 300)
    private String title;

    /** 1 for the first lesson, with no gaps. */
    @Column(nullable = false)
    private int position;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Lesson() {
        // required by JPA
    }

    public Lesson(UUID courseId, String title, int position, Instant now) {
        this.courseId = courseId;
        this.title = title;
        this.position = position;
        this.createdAt = now;
    }

    public void rename(String title) {
        this.title = title;
    }

    public void moveTo(int position) {
        this.position = position;
    }

    /** RF04. Completing twice keeps the first completion time. */
    public void complete(Instant now) {
        if (completedAt == null) {
            completedAt = now;
        }
    }

    public void reopen() {
        completedAt = null;
    }

    public boolean isCompleted() {
        return completedAt != null;
    }

    public UUID getId() {
        return id;
    }

    public UUID getCourseId() {
        return courseId;
    }

    public String getTitle() {
        return title;
    }

    public int getPosition() {
        return position;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }
}
