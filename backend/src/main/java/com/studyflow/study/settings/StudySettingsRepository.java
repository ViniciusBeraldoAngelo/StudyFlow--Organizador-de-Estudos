package com.studyflow.study.settings;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** The id is the user's id. */
public interface StudySettingsRepository extends JpaRepository<StudySettings, UUID> {
}
