package com.studyflow.dashboard;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * RN08: required pace = lessons left ÷ weeks until the target date. A course is behind when its pace over
 * the last 14 days is lower than the required one.
 *
 * @param requiredPerWeek lessons per week needed from today, or null without a deadline
 * @param recentPerWeek   lessons per week completed in the last 14 days
 */
public record CoursePace(PaceStatus status, Double requiredPerWeek, double recentPerWeek) {

    static final int RECENT_DAYS = 14;

    public static CoursePace of(LocalDate today, LocalDate targetDate, long lessons, long completed,
            long completedRecently) {
        double recent = round(completedRecently * 7.0 / RECENT_DAYS);
        long remaining = Math.max(0, lessons - completed);
        if (lessons == 0) {
            return new CoursePace(PaceStatus.NO_LESSONS, null, recent);
        }
        if (remaining == 0) {
            return new CoursePace(PaceStatus.FINISHED, 0.0, recent);
        }
        if (targetDate == null) {
            return new CoursePace(PaceStatus.NO_DEADLINE, null, recent);
        }
        long daysLeft = ChronoUnit.DAYS.between(today, targetDate);
        if (daysLeft <= 0) {
            // The deadline has come with lessons left: everything left is due now.
            return new CoursePace(PaceStatus.BEHIND, (double) remaining, recent);
        }
        double required = remaining / (daysLeft / 7.0);
        PaceStatus status = completedRecently * 7.0 / RECENT_DAYS >= required ? PaceStatus.ON_TRACK : PaceStatus.BEHIND;
        return new CoursePace(status, round(required), recent);
    }

    private static double round(double value) {
        return Math.round(value * 10) / 10.0;
    }
}
