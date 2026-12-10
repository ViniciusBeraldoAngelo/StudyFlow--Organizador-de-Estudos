package com.studyflow.study.settings;

import com.studyflow.study.timer.TimerMode;

public record StudySettingsResponse(
        int focusMinutes,
        int shortBreakMinutes,
        int longBreakMinutes,
        boolean autoStartNextPhase,
        int streakMinMinutes,
        TimerMode lastMode) {

    static StudySettingsResponse from(StudySettings settings) {
        return new StudySettingsResponse(settings.getFocusMinutes(), settings.getShortBreakMinutes(),
                settings.getLongBreakMinutes(), settings.isAutoStartNextPhase(), settings.getStreakMinMinutes(),
                settings.getLastMode());
    }
}
