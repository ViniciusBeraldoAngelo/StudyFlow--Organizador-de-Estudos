package com.studyflow.dashboard;

/** RN08: whether a course keeps the pace its deadline needs. */
public enum PaceStatus {
    /** The last 14 days were at least as fast as needed. */
    ON_TRACK,
    /** Slower than needed, or past the deadline with lessons left. */
    BEHIND,
    /** No target date: nothing to compare against. */
    NO_DEADLINE,
    /** No lessons yet, so no pace to work out. */
    NO_LESSONS,
    /** Every lesson is done. */
    FINISHED
}
