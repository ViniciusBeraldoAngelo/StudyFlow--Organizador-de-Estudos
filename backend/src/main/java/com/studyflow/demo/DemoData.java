package com.studyflow.demo;

import com.studyflow.course.Course;
import com.studyflow.course.CourseDetails;
import com.studyflow.course.CourseRepository;
import com.studyflow.course.CourseStatus;
import com.studyflow.course.lesson.Lesson;
import com.studyflow.course.lesson.LessonRepository;
import com.studyflow.study.session.SessionSource;
import com.studyflow.study.session.StudySession;
import com.studyflow.study.session.StudySessionRepository;
import com.studyflow.user.User;
import com.studyflow.user.UserRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * A ready-made account for trying the app locally: the product owner's four courses, some lessons
 * done and a week of sessions, so the dashboard has something to show.
 *
 * <p>Only runs with {@code studyflow.demo.enabled=true} (the local Docker Compose turns it on), and only
 * once: when the demo account already exists, nothing is touched.
 */
@Component
@ConditionalOnProperty(name = "studyflow.demo.enabled", havingValue = "true")
public class DemoData implements ApplicationRunner {

    public static final String EMAIL = "demo@studyflow.app";
    public static final String PASSWORD = "estudar123";

    private static final Logger log = LoggerFactory.getLogger(DemoData.class);
    private static final ZoneId ZONE = ZoneId.of(User.DEFAULT_TIME_ZONE);

    private final UserRepository users;
    private final CourseRepository courses;
    private final LessonRepository lessons;
    private final StudySessionRepository sessions;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public DemoData(UserRepository users, CourseRepository courses, LessonRepository lessons,
            StudySessionRepository sessions, PasswordEncoder passwordEncoder, Clock clock) {
        this.users = users;
        this.courses = courses;
        this.lessons = lessons;
        this.sessions = sessions;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (users.existsByEmail(EMAIL)) {
            log.info("Demo account already exists: {}", EMAIL);
            return;
        }
        Instant now = clock.instant();
        LocalDate today = LocalDate.now(clock.withZone(ZONE));
        User user = users.save(new User("Conta Demo", EMAIL, passwordEncoder.encode(PASSWORD), now));
        UUID userId = user.getId();

        Course cs50x = course(userId, "CS50's Introduction to Computer Science", "HarvardX",
                "https://cs50.harvard.edu/x/", "#2563EB", today.plusWeeks(10), CourseStatus.ACTIVE, now);
        List<Lesson> cs50xLessons = lessons(cs50x, now, "Week 0 – Scratch", "Week 1 – C", "Week 2 – Arrays",
                "Week 3 – Algorithms", "Week 4 – Memory", "Week 5 – Data Structures", "Week 6 – Python",
                "Week 7 – SQL", "Week 8 – HTML, CSS, JavaScript", "Week 9 – Flask", "Final Project");
        // Four done, two of them in the last two weeks: on track for the deadline (RN08).
        cs50xLessons.get(0).complete(now.minus(Duration.ofDays(30)));
        cs50xLessons.get(1).complete(now.minus(Duration.ofDays(21)));
        cs50xLessons.get(2).complete(now.minus(Duration.ofDays(9)));
        cs50xLessons.get(3).complete(now.minus(Duration.ofDays(3)));
        cs50xLessons.get(0).writeNote("Blocos ajudam a pensar em laços e condições antes da sintaxe.", now);
        cs50xLessons.get(3).writeNote("Busca binária só funciona com o array ordenado. Revisar merge sort.", now);

        Course ai = course(userId, "CS50's Introduction to Artificial Intelligence with Python", "HarvardX",
                "https://learning.edx.org/course/course-v1:HarvardX+CS50AI+1T2020/home", "#7C3AED",
                today.plusWeeks(6), CourseStatus.ACTIVE, now);
        List<Lesson> aiLessons = lessons(ai, now, "Lecture 0 – Search", "Lecture 1 – Knowledge",
                "Lecture 2 – Uncertainty", "Lecture 3 – Optimization", "Lecture 4 – Learning",
                "Lecture 5 – Neural Networks", "Lecture 6 – Language");
        // One done a while ago: behind for its deadline (RN08).
        aiLessons.get(0).complete(now.minus(Duration.ofDays(20)));

        Course sql = course(userId, "CS50's Introduction to Databases with SQL", "HarvardX",
                "https://learning.edx.org/course/course-v1:HarvardX+CS50SQL+SQL/home", "#D97706", null,
                CourseStatus.QUEUED, now);
        lessons(sql, now, "Lecture 0 – Querying", "Lecture 1 – Relating", "Lecture 2 – Designing",
                "Lecture 3 – Writing", "Lecture 4 – Viewing", "Lecture 5 – Optimizing", "Lecture 6 – Scaling");

        // No lessons yet, so the import (RF04) can be tried with the real index from the Cisco site.
        course(userId, "Conceitos Básicos de Redes", "Cisco Networking Academy", null, "#0D9488", null,
                CourseStatus.ACTIVE, now);

        // Five days in a row up to yesterday (today is left for the user), plus some last week.
        session(userId, cs50x, cs50xLessons.get(3), today.minusDays(1), 50, SessionSource.TIMER, 0, now);
        session(userId, ai, aiLessons.get(1), today.minusDays(2), 50, SessionSource.POMODORO, 2, now);
        session(userId, cs50x, cs50xLessons.get(3), today.minusDays(3), 35, SessionSource.TIMER, 0, now);
        session(userId, cs50x, cs50xLessons.get(2), today.minusDays(4), 75, SessionSource.POMODORO, 3, now);
        session(userId, ai, aiLessons.get(1), today.minusDays(5), 20, SessionSource.MANUAL, 0, now);
        session(userId, cs50x, cs50xLessons.get(2), today.minusDays(8), 60, SessionSource.TIMER, 0, now);
        session(userId, cs50x, cs50xLessons.get(1), today.minusDays(10), 45, SessionSource.TIMER, 0, now);

        log.info("Demo account created: {} / {}", EMAIL, PASSWORD);
    }

    private Course course(UUID userId, String name, String institution, String link, String color,
            LocalDate targetDate, CourseStatus status, Instant now) {
        return courses.save(new Course(userId, new CourseDetails(name, institution, link, color, targetDate), status, now));
    }

    private List<Lesson> lessons(Course course, Instant now, String... titles) {
        List<Lesson> created = new ArrayList<>();
        for (int index = 0; index < titles.length; index++) {
            created.add(lessons.save(new Lesson(course.getId(), titles[index], index + 1, now)));
        }
        return created;
    }

    /** A session that started at 19:00 (São Paulo) on the given day. */
    private void session(UUID userId, Course course, Lesson lesson, LocalDate day, int minutes,
            SessionSource source, int pomodoros, Instant now) {
        Instant start = day.atTime(19, 0).atZone(ZONE).toInstant();
        // A Pomodoro session spans its breaks too, so it ends later than its study time.
        Instant end = start.plus(Duration.ofMinutes(minutes + 5L * pomodoros));
        sessions.save(new StudySession(userId, course.getId(), lesson.getId(), start, end, minutes * 60, source,
                pomodoros, now));
    }
}
