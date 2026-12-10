package com.studyflow.study.timer;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.springframework.data.domain.Persistable;

/**
 * The timer that is running for a user (RF05). Keyed by the user, so there is at most one (RN02).
 *
 * <p>Only instants are stored, never a counter that ticks: the elapsed time is always worked out
 * from them, which is why the timer stays right with the tab closed or the phone locked.
 */
@Entity
@Table(name = "active_timers")
public class ActiveTimer implements Persistable<UUID> {

    /** RN04: after this much study without a break in the answers, the app asks if the study goes on. */
    public static final Duration CONFIRM_AFTER = Duration.ofHours(4);
    /** RN04: time to answer before the session is closed at the moment of the question. */
    public static final Duration ANSWER_WINDOW = Duration.ofMinutes(15);

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "course_id", nullable = false)
    private UUID courseId;

    @Column(name = "lesson_id")
    private UUID lessonId;

    @Column(name = "started_at", nullable = false, updatable = false)
    private Instant startedAt;

    @Column(name = "paused_at")
    private Instant pausedAt;

    @Column(name = "paused_seconds", nullable = false)
    private long pausedSeconds;

    @Column(name = "confirmed_seconds", nullable = false)
    private long confirmedSeconds;

    @Transient
    private boolean isNew;

    protected ActiveTimer() {
        // required by JPA
    }

    public ActiveTimer(UUID userId, UUID courseId, UUID lessonId, Instant now) {
        this.userId = userId;
        this.courseId = courseId;
        this.lessonId = lessonId;
        this.startedAt = now;
        this.isNew = true;
    }

    /** Seconds of study so far: the time since the start minus the pauses. */
    public long studySeconds(Instant now) {
        Instant until = pausedAt != null ? pausedAt : now;
        return Math.max(0, Duration.between(startedAt, until).toSeconds() - pausedSeconds);
    }

    public boolean isPaused() {
        return pausedAt != null;
    }

    /** Pausing twice keeps the first pause. */
    public void pause(Instant now) {
        if (pausedAt == null) {
            pausedAt = now;
        }
    }

    /** Resuming a running timer does nothing. */
    public void resume(Instant now) {
        if (pausedAt != null) {
            pausedSeconds += Duration.between(pausedAt, now).toSeconds();
            pausedAt = null;
        }
    }

    /** RN04: whether the "still studying?" question is due. */
    public boolean needsConfirmation(Instant now) {
        return studySeconds(now) >= limitSeconds();
    }

    /** RN04: when the question became due (only meaningful while {@link #needsConfirmation} is true). */
    public Instant questionAskedAt(Instant now) {
        Instant reference = pausedAt != null ? pausedAt : now;
        return reference.minusSeconds(studySeconds(now) - limitSeconds());
    }

    /** RN04: the question went unanswered, so the session must be closed at the moment it was asked. */
    public boolean expired(Instant now) {
        return needsConfirmation(now) && !now.isBefore(questionAskedAt(now).plus(ANSWER_WINDOW));
    }

    /** RN04: "yes, still studying" — the next question comes after another four hours. */
    public void confirm(Instant now) {
        confirmedSeconds = studySeconds(now);
    }

    /** Study seconds to save when stopping: unanswered time after the question does not count. */
    public long secondsToSave(Instant now) {
        return Math.min(studySeconds(now), limitSeconds());
    }

    /** Wall-clock end of the session to save. */
    public Instant endToSave(Instant now) {
        if (needsConfirmation(now)) {
            return questionAskedAt(now);
        }
        return pausedAt != null ? pausedAt : now;
    }

    private long limitSeconds() {
        return confirmedSeconds + CONFIRM_AFTER.toSeconds();
    }

    @Override
    public UUID getId() {
        return userId;
    }

    @Override
    public boolean isNew() {
        return isNew;
    }

    @PostLoad
    @PostPersist
    void markNotNew() {
        isNew = false;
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

    public Instant getPausedAt() {
        return pausedAt;
    }
}
