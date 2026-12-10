package com.studyflow.study.settings;

import com.studyflow.study.timer.TimerMode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

/** A user's study preferences: Pomodoro lengths and auto-start (RF17), and the last mode used (HU07). */
@Entity
@Table(name = "study_settings")
public class StudySettings {

    public static final int DEFAULT_FOCUS_MINUTES = 25;
    public static final int DEFAULT_SHORT_BREAK_MINUTES = 5;
    public static final int DEFAULT_LONG_BREAK_MINUTES = 15;
    public static final int DEFAULT_STREAK_MIN_MINUTES = 15;

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "focus_minutes", nullable = false)
    private int focusMinutes = DEFAULT_FOCUS_MINUTES;

    @Column(name = "short_break_minutes", nullable = false)
    private int shortBreakMinutes = DEFAULT_SHORT_BREAK_MINUTES;

    @Column(name = "long_break_minutes", nullable = false)
    private int longBreakMinutes = DEFAULT_LONG_BREAK_MINUTES;

    @Column(name = "auto_start_next_phase", nullable = false)
    private boolean autoStartNextPhase;

    /** RN06: a day counts for the streak with at least this much study. */
    @Column(name = "streak_min_minutes", nullable = false)
    private int streakMinMinutes = DEFAULT_STREAK_MIN_MINUTES;

    @Enumerated(EnumType.STRING)
    @Column(name = "last_mode", nullable = false, length = 16)
    private TimerMode lastMode = TimerMode.FREE;

    protected StudySettings() {
        // required by JPA
    }

    /** The defaults, for a user who never changed anything. */
    public StudySettings(UUID userId) {
        this.userId = userId;
    }

    public void update(int focusMinutes, int shortBreakMinutes, int longBreakMinutes, boolean autoStartNextPhase) {
        this.focusMinutes = focusMinutes;
        this.shortBreakMinutes = shortBreakMinutes;
        this.longBreakMinutes = longBreakMinutes;
        this.autoStartNextPhase = autoStartNextPhase;
    }

    public void changeStreakMinimum(int minutes) {
        this.streakMinMinutes = minutes;
    }

    public void rememberMode(TimerMode mode) {
        this.lastMode = mode;
    }

    public UUID getUserId() {
        return userId;
    }

    public int getFocusMinutes() {
        return focusMinutes;
    }

    public int getShortBreakMinutes() {
        return shortBreakMinutes;
    }

    public int getLongBreakMinutes() {
        return longBreakMinutes;
    }

    public boolean isAutoStartNextPhase() {
        return autoStartNextPhase;
    }

    public int getStreakMinMinutes() {
        return streakMinMinutes;
    }

    public TimerMode getLastMode() {
        return lastMode;
    }
}
