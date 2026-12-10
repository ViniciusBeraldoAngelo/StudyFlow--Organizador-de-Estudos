package com.studyflow.course.lesson;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface LessonRepository extends JpaRepository<Lesson, UUID> {

    List<Lesson> findByCourseIdOrderByPositionAsc(UUID courseId);

    Optional<Lesson> findByIdAndCourseId(UUID id, UUID courseId);

    /** Lesson and completed-lesson counts for several courses in one query (no N+1 on the course list). */
    @Query("""
            select l.courseId as courseId, count(l) as total, count(l.completedAt) as completed
            from Lesson l
            where l.courseId in :courseIds
            group by l.courseId""")
    List<LessonCount> countByCourseIds(Collection<UUID> courseIds);

    /** RN08: lessons of each course completed since a moment (the last 14 days). */
    @Query("""
            select l.courseId as courseId, count(l) as total, count(l.completedAt) as completed
            from Lesson l
            where l.courseId in :courseIds and l.completedAt >= :since
            group by l.courseId""")
    List<LessonCount> countCompletedSince(Collection<UUID> courseIds, Instant since);

    interface LessonCount {
        UUID getCourseId();

        long getTotal();

        long getCompleted();
    }
}
