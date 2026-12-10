package com.studyflow.study.timer;

/** Phase lengths copied into a Pomodoro timer when it starts (RF17). */
public record PomodoroLengths(int focusSeconds, int shortBreakSeconds, int longBreakSeconds) {

    public static PomodoroLengths ofMinutes(int focus, int shortBreak, int longBreak) {
        return new PomodoroLengths(focus * 60, shortBreak * 60, longBreak * 60);
    }
}
