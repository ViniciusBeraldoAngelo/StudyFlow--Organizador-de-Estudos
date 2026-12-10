package com.studyflow.study.session;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** A period of study on one course (RF06). It always belongs to one user (RN10). */
@Entity
@Table(name = "study_sessions")
public class StudySession {

    /** RN03: anything shorter is not a session. */
    public static final int MIN_SECONDS = 60;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "course_id", nullable = false)
    private UUID courseId;

    @Column(name = "lesson_id")
    private UUID lessonId;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "ended_at", nullable = false)
    private Instant endedAt;

    /** Study time only; pauses are left out, so it can be shorter than the end minus the start. */
    @Column(name = "duration_seconds", nullable = false)
    private int durationSeconds;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16, updatable = false)
    private SessionSource source;

    @Column(name = "pomodoros_completed", nullable = false)
    private int pomodorosCompleted;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected StudySession() {
        // required by JPA
    }

    public StudySession(UUID userId, UUID courseId, UUID lessonId, Instant startedAt, Instant endedAt,
            int durationSeconds, SessionSource source, int pomodorosCompleted, Instant now) {
        if (durationSeconds < MIN_SECONDS) {
            throw new IllegalArgumentException("A session lasts at least one minute");
        }
        this.userId = userId;
        this.courseId = courseId;
        this.lessonId = lessonId;
        this.startedAt = startedAt;
        this.endedAt = endedAt;
        this.durationSeconds = durationSeconds;
        this.source = source;
        this.pomodorosCompleted = pomodorosCompleted;
        this.createdAt = now;
        this.updatedAt = now;
    }

    /** RF07: corrects course, lesson and timing. */
    public void correct(UUID courseId, UUID lessonId, Instant startedAt, Instant endedAt, int durationSeconds,
            Instant now) {
        if (durationSeconds < MIN_SECONDS) {
            throw new IllegalArgumentException("A session lasts at least one minute");
        }
        this.courseId = courseId;
        this.lessonId = lessonId;
        this.startedAt = startedAt;
        this.endedAt = endedAt;
        this.durationSeconds = durationSeconds;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public UUID getUserId() {
        return userId;
    }

    public UUID getCourseId() {
        return courseId;
    }

    public UUID getLessonId() {
        return lessonId;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getEndedAt() {
        return endedAt;
    }

    public int getDurationSeconds() {
        return durationSeconds;
    }

    public SessionSource getSource() {
        return source;
    }

    public int getPomodorosCompleted() {
        return pomodorosCompleted;
    }
}
