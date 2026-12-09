package com.studyflow.course;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** Every lookup takes the owner, so one user can never reach another user's course (RN10). */
public interface CourseRepository extends JpaRepository<Course, UUID> {

    Optional<Course> findByIdAndOwnerId(UUID id, UUID ownerId);

    List<Course> findByOwnerIdOrderByCreatedAtAsc(UUID ownerId);

    List<Course> findByOwnerIdAndStatusOrderByCreatedAtAsc(UUID ownerId, CourseStatus status);

    long countByOwnerId(UUID ownerId);
}
