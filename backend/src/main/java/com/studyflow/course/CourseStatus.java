package com.studyflow.course;

/** Where a course stands in the student's plan (RF02). */
public enum CourseStatus {
    /** Waiting its turn. */
    QUEUED,
    /** Being studied now. */
    ACTIVE,
    /** Started, then put aside for a while. */
    PAUSED,
    /** Finished. */
    COMPLETED
}
