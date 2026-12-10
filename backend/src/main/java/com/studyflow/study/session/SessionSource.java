package com.studyflow.study.session;

/** How a study session was recorded. */
public enum SessionSource {
    /** Stopwatch (RF05). */
    TIMER,
    /** Pomodoro mode (RF17). */
    POMODORO,
    /** Entered by hand to fix a forgotten timer (RF07). */
    MANUAL
}
