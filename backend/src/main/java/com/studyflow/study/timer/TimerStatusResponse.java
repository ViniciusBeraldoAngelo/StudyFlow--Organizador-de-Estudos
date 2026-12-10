package com.studyflow.study.timer;

import com.studyflow.study.session.StudySessionResponse;

/**
 * Answer of {@code GET /api/v1/timer}.
 *
 * @param timer       the running timer, or null when there is none
 * @param autoStopped RN04: the session saved because the "still studying?" question went unanswered
 */
public record TimerStatusResponse(TimerResponse timer, StudySessionResponse autoStopped) {
}
