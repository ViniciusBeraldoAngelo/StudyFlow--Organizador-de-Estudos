package com.studyflow.study.settings;

import com.studyflow.study.timer.TimerMode;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class StudySettingsService {

    private final StudySettingsRepository settings;

    public StudySettingsService(StudySettingsRepository settings) {
        this.settings = settings;
    }

    /** The user's settings, or the defaults when nothing was saved yet. */
    @Transactional(readOnly = true)
    public StudySettings of(UUID userId) {
        return settings.findById(userId).orElseGet(() -> new StudySettings(userId));
    }

    public StudySettingsResponse update(UUID userId, StudySettingsRequest request) {
        StudySettings current = of(userId);
        current.update(request.focusMinutes(), request.shortBreakMinutes(), request.longBreakMinutes(),
                request.autoStartNextPhase());
        if (request.streakMinMinutes() != null) {
            current.changeStreakMinimum(request.streakMinMinutes());
        }
        return StudySettingsResponse.from(settings.save(current));
    }

    /** HU07: called when a timer starts, so the next start offers the same mode. */
    public void rememberMode(UUID userId, TimerMode mode) {
        StudySettings current = of(userId);
        if (current.getLastMode() != mode) {
            current.rememberMode(mode);
            settings.save(current);
        }
    }
}
