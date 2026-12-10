package com.studyflow.dashboard;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Everything the home screen shows (RF09), worked out in the user's time zone (RN07).
 *
 * @param weekStart       Monday of the current week
 * @param weekSeconds     study saved this week (a running timer is not included until it stops)
 * @param lastWeekSeconds study saved last week, for comparison
 * @param days            the seven days of this week, Monday first
 * @param courses         the active courses
 */
public record DashboardResponse(
        LocalDate today,
        LocalDate weekStart,
        long weekSeconds,
        long lastWeekSeconds,
        Streak streak,
        List<Day> days,
        List<ActiveCourse> courses) {

    /**
     * RN06.
     *
     * @param days       consecutive days with at least the minimum, up to today (or yesterday while today
     *                   has not reached it yet)
     * @param todayCounts whether today already reached the minimum
     */
    public record Streak(int days, int minMinutesPerDay, boolean todayCounts) {
    }

    public record Day(LocalDate date, long seconds) {
    }

    /** A course with its progress and pace (RN08). */
    public record ActiveCourse(
            UUID id,
            String name,
            String institution,
            String color,
            long lessonCount,
            long completedLessonCount,
            int progress,
            LocalDate targetDate,
            PaceStatus pace,
            Double requiredPerWeek,
            double recentPerWeek) {
    }
}
