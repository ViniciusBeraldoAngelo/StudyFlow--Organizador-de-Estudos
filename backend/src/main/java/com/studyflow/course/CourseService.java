package com.studyflow.course;

import com.studyflow.course.lesson.LessonRepository;
import com.studyflow.course.lesson.LessonRepository.LessonCount;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Course registration (RF02). Every operation is scoped to the course owner (RN10). */
@Service
@Transactional
public class CourseService {

    private final CourseRepository courses;
    private final LessonRepository lessons;
    private final Clock clock;

    public CourseService(CourseRepository courses, LessonRepository lessons, Clock clock) {
        this.courses = courses;
        this.lessons = lessons;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<CourseResponse> list(UUID ownerId, CourseStatus status) {
        List<Course> found = status == null
                ? courses.findByOwnerIdOrderByCreatedAtAsc(ownerId)
                : courses.findByOwnerIdAndStatusOrderByCreatedAtAsc(ownerId, status);
        if (found.isEmpty()) {
            return List.of();
        }
        Map<UUID, LessonCount> counts = lessons.countByCourseIds(found.stream().map(Course::getId).toList()).stream()
                .collect(Collectors.toMap(LessonCount::getCourseId, Function.identity()));
        return found.stream().map(course -> toResponse(course, counts.get(course.getId()))).toList();
    }

    @Transactional(readOnly = true)
    public CourseResponse get(UUID ownerId, UUID courseId) {
        return withCounts(owned(ownerId, courseId));
    }

    public CourseResponse create(UUID ownerId, CreateCourseRequest request) {
        String fallbackColor = CourseRules.PALETTE.get((int) (courses.countByOwnerId(ownerId) % CourseRules.PALETTE.size()));
        CourseDetails details = details(request.name(), request.institution(), request.link(), request.color(),
                request.targetDate(), fallbackColor);
        CourseStatus status = request.status() != null ? request.status() : CourseStatus.QUEUED;

        Course course = courses.save(new Course(ownerId, details, status, clock.instant()));
        return CourseResponse.from(course, 0, 0);
    }

    public CourseResponse update(UUID ownerId, UUID courseId, UpdateCourseRequest request) {
        Course course = owned(ownerId, courseId);
        course.apply(details(request.name(), request.institution(), request.link(), request.color(),
                request.targetDate(), course.getColor()), clock.instant());
        return withCounts(course);
    }

    public CourseResponse changeStatus(UUID ownerId, UUID courseId, CourseStatus status) {
        Course course = owned(ownerId, courseId);
        course.changeStatus(status, clock.instant());
        return withCounts(course);
    }

    public void delete(UUID ownerId, UUID courseId) {
        courses.delete(owned(ownerId, courseId));
    }

    private CourseResponse withCounts(Course course) {
        List<LessonCount> counts = lessons.countByCourseIds(List.of(course.getId()));
        return toResponse(course, counts.isEmpty() ? null : counts.getFirst());
    }

    private static CourseResponse toResponse(Course course, LessonCount count) {
        return count == null
                ? CourseResponse.from(course, 0, 0)
                : CourseResponse.from(course, count.getTotal(), count.getCompleted());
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
