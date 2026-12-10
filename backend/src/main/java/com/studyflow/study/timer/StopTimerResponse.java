package com.studyflow.study.timer;

import com.studyflow.study.session.StudySessionResponse;

/**
 * Answer of {@code POST /api/v1/timer/stop}.
 *
 * @param session   the saved session, or null when it was discarded
 * @param discarded RN03: shorter than one minute, so nothing was saved
 */
public record StopTimerResponse(StudySessionResponse session, boolean discarded, long elapsedSeconds) {
}
