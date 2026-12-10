package com.studyflow.course.lesson;

import com.studyflow.course.CourseNotFoundException;
import com.studyflow.course.CourseRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Lessons of a course: import from a pasted index (RF03), rename, reorder, delete and mark as
 * completed (RF04). Every operation first checks that the course belongs to the user (RN10).
 */
@Service
@Transactional
public class LessonService {

    public static final int MAX_LESSONS = 500;

    private final CourseRepository courses;
    private final LessonRepository lessons;
    private final Clock clock;

    public LessonService(CourseRepository courses, LessonRepository lessons, Clock clock) {
        this.courses = courses;
        this.lessons = lessons;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PreviewResponse preview(UUID ownerId, UUID courseId, String text) {
        requireCourse(ownerId, courseId);
        LessonIndexParser.Result parsed = LessonIndexParser.parse(text);
        return new PreviewResponse(parsed.titles(), parsed.skippedLines());
    }

    @Transactional(readOnly = true)
    public List<LessonResponse> list(UUID ownerId, UUID courseId) {
        requireCourse(ownerId, courseId);
        return ordered(courseId);
    }

    /** Adds the titles after the existing lessons, keeping their order. Returns the whole list. */
    public List<LessonResponse> importLessons(UUID ownerId, UUID courseId, List<String> titles) {
        requireCourse(ownerId, courseId);
        List<Lesson> existing = lessons.findByCourseIdOrderByPositionAsc(courseId);
        if (existing.size() + titles.size() > MAX_LESSONS) {
            throw new LessonLimitExceededException(existing.size());
        }

        Instant now = clock.instant();
        List<Lesson> created = new ArrayList<>();
        int position = existing.size();
        for (String title : titles) {
            created.add(new Lesson(courseId, LessonIndexParser.clean(title), ++position, now));
        }
        lessons.saveAll(created);
        return ordered(courseId);
    }

    public LessonResponse rename(UUID ownerId, UUID courseId, UUID lessonId, String title) {
        Lesson lesson = ownedLesson(ownerId, courseId, lessonId);
        lesson.rename(LessonIndexParser.clean(title));
        return LessonResponse.from(lesson);
    }

    /** The request must list every lesson of the course exactly once; anything else is refused. */
    public List<LessonResponse> reorder(UUID ownerId, UUID courseId, List<UUID> lessonIds) {
        requireCourse(ownerId, courseId);
        Map<UUID, Lesson> byId = lessons.findByCourseIdOrderByPositionAsc(courseId).stream()
                .collect(Collectors.toMap(Lesson::getId, Function.identity()));
        boolean sameLessons = lessonIds.size() == byId.size() && new HashSet<>(lessonIds).equals(byId.keySet());
        if (!sameLessons) {
            throw new InvalidLessonOrderException();
        }

        for (int i = 0; i < lessonIds.size(); i++) {
            byId.get(lessonIds.get(i)).moveTo(i + 1);
        }
        return lessonIds.stream().map(byId::get).map(LessonResponse::from).toList();
    }

    /** Deletes the lesson and closes the gap it leaves in the numbering. */
    public void delete(UUID ownerId, UUID courseId, UUID lessonId) {
        Lesson lesson = ownedLesson(ownerId, courseId, lessonId);
        lessons.delete(lesson);
        lessons.flush();

        List<Lesson> remaining = lessons.findByCourseIdOrderByPositionAsc(courseId);
        for (int i = 0; i < remaining.size(); i++) {
            remaining.get(i).moveTo(i + 1);
        }
    }

    public LessonResponse complete(UUID ownerId, UUID courseId, UUID lessonId) {
        Lesson lesson = ownedLesson(ownerId, courseId, lessonId);
        lesson.complete(clock.instant());
        return LessonResponse.from(lesson);
    }

    public LessonResponse reopen(UUID ownerId, UUID courseId, UUID lessonId) {
        Lesson lesson = ownedLesson(ownerId, courseId, lessonId);
        lesson.reopen();
        return LessonResponse.from(lesson);
    }

    /** RF08: writes, replaces or (with empty text) removes the lesson's note. */
    public LessonResponse writeNote(UUID ownerId, UUID courseId, UUID lessonId, String text) {
        Lesson lesson = ownedLesson(ownerId, courseId, lessonId);
        lesson.writeNote(text, clock.instant());
        return LessonResponse.from(lesson);
    }

    private List<LessonResponse> ordered(UUID courseId) {
        return lessons.findByCourseIdOrderByPositionAsc(courseId).stream().map(LessonResponse::from).toList();
    }

    private Lesson ownedLesson(UUID ownerId, UUID courseId, UUID lessonId) {
        requireCourse(ownerId, courseId);
        return lessons.findByIdAndCourseId(lessonId, courseId).orElseThrow(LessonNotFoundException::new);
    }

    private void requireCourse(UUID ownerId, UUID courseId) {
        if (courses.findByIdAndOwnerId(courseId, ownerId).isEmpty()) {
            throw new CourseNotFoundException();
        }
    }
}
