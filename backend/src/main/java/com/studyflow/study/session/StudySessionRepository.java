package com.studyflow.study.session;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** Every lookup takes the user, so nobody reaches another user's sessions (RN10). */
public interface StudySessionRepository extends JpaRepository<StudySession, UUID> {

    Optional<StudySession> findByIdAndUserId(UUID id, UUID userId);

    /** Sessions that started in [from, to), newest first. */
    List<StudySession> findByUserIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtDesc(
            UUID userId, Instant from, Instant to);

    /** The same, for one course. */
    List<StudySession> findByUserIdAndCourseIdAndStartedAtGreaterThanEqualAndStartedAtLessThanOrderByStartedAtDesc(
            UUID userId, UUID courseId, Instant from, Instant to);

    /** Whether a session of the user overlaps [start, end). */
    @Query("""
            select count(s) > 0 from StudySession s
            where s.userId = :userId and s.startedAt < :end and s.endedAt > :start""")
    boolean overlaps(UUID userId, Instant start, Instant end);

    /** The same, ignoring the session being corrected. */
    @Query("""
            select count(s) > 0 from StudySession s
            where s.userId = :userId and s.id <> :sessionId and s.startedAt < :end and s.endedAt > :start""")
    boolean overlapsOthers(UUID userId, UUID sessionId, Instant start, Instant end);
}
