package com.studyflow.course;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Course registration (RF02). Every operation is scoped to the course owner (RN10). */
@Service
@Transactional
public class CourseService {

    private final CourseRepository courses;
    private final Clock clock;

    public CourseService(CourseRepository courses, Clock clock) {
        this.courses = courses;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<CourseResponse> list(UUID ownerId, CourseStatus status) {
        List<Course> found = status == null
                ? courses.findByOwnerIdOrderByCreatedAtAsc(ownerId)
                : courses.findByOwnerIdAndStatusOrderByCreatedAtAsc(ownerId, status);
        return found.stream().map(CourseResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public CourseResponse get(UUID ownerId, UUID courseId) {
        return CourseResponse.from(owned(ownerId, courseId));
    }

    public CourseResponse create(UUID ownerId, CreateCourseRequest request) {
        String fallbackColor = CourseRules.PALETTE.get((int) (courses.countByOwnerId(ownerId) % CourseRules.PALETTE.size()));
        CourseDetails details = details(request.name(), request.institution(), request.link(), request.color(),
                request.targetDate(), fallbackColor);
        CourseStatus status = request.status() != null ? request.status() : CourseStatus.QUEUED;

        Course course = courses.save(new Course(ownerId, details, status, clock.instant()));
        return CourseResponse.from(course);
    }

    public CourseResponse update(UUID ownerId, UUID courseId, UpdateCourseRequest request) {
        Course course = owned(ownerId, courseId);
        course.apply(details(request.name(), request.institution(), request.link(), request.color(),
                request.targetDate(), course.getColor()), clock.instant());
        return CourseResponse.from(course);
    }

    public CourseResponse changeStatus(UUID ownerId, UUID courseId, CourseStatus status) {
        Course course = owned(ownerId, courseId);
        course.changeStatus(status, clock.instant());
        return CourseResponse.from(course);
    }

    public void delete(UUID ownerId, UUID courseId) {
        courses.delete(owned(ownerId, courseId));
    }

    private Course owned(UUID ownerId, UUID courseId) {
        return courses.findByIdAndOwnerId(courseId, ownerId).orElseThrow(CourseNotFoundException::new);
    }

    /** Trims text, turns blanks into "not informed" and stores colors in upper case. */
    private static CourseDetails details(String name, String institution, String link, String color,
            LocalDate targetDate, String fallbackColor) {
        String cleanColor = blankToNull(color);
        return new CourseDetails(
                name.strip(),
                blankToNull(institution),
                blankToNull(link),
                cleanColor != null ? cleanColor.toUpperCase(Locale.ROOT) : fallbackColor,
                targetDate);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
