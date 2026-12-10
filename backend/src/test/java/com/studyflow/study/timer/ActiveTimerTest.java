package com.studyflow.study.timer;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** The timer's arithmetic (RF05, RN04), with no database. */
class ActiveTimerTest {

    private static final Instant START = Instant.parse("2026-12-09T13:00:00Z");

    private final ActiveTimer timer = new ActiveTimer(UUID.randomUUID(), UUID.randomUUID(), null, START);

    @Test
    void countsTheTimeSinceTheStart() {
        assertThat(timer.studySeconds(START.plusSeconds(90))).isEqualTo(90);
        assertThat(timer.isPaused(at(0))).isFalse();
    }

    @Test
    void leavesPausesOut() {
        timer.pause(at(10));
        assertThat(timer.studySeconds(at(40))).isEqualTo(600);
        assertThat(timer.isPaused(at(0))).isTrue();

        timer.resume(at(40));
        assertThat(timer.studySeconds(at(50))).isEqualTo(20 * 60);
    }

    @Test
    void pausingOrResumingTwiceChangesNothing() {
        timer.pause(at(10));
        timer.pause(at(20));
        timer.resume(at(30));
        timer.resume(at(35));

        assertThat(timer.studySeconds(at(40))).isEqualTo(20 * 60);
    }

    @Test
    void asksAfterFourHoursOfStudyAndClosesAtTheQuestionWhenUnanswered() {
        Instant fourHours = START.plus(ActiveTimer.CONFIRM_AFTER);

        assertThat(timer.needsConfirmation(fourHours.minusSeconds(1))).isFalse();
        assertThat(timer.needsConfirmation(fourHours)).isTrue();
        assertThat(timer.questionAskedAt(fourHours.plusSeconds(300))).isEqualTo(fourHours);
        assertThat(timer.expired(fourHours.plus(ActiveTimer.ANSWER_WINDOW).minusSeconds(1))).isFalse();

        Instant late = fourHours.plus(Duration.ofHours(2));
        assertThat(timer.expired(late)).isTrue();
        assertThat(timer.secondsToSave(late)).isEqualTo(ActiveTimer.CONFIRM_AFTER.toSeconds());
        assertThat(timer.endToSave(late)).isEqualTo(fourHours);
    }

    @Test
    void pausesPushTheQuestionBack() {
        timer.pause(at(60));
        timer.resume(at(90));

        Instant fourHoursOfStudy = START.plus(ActiveTimer.CONFIRM_AFTER).plus(Duration.ofMinutes(30));
        assertThat(timer.needsConfirmation(fourHoursOfStudy.minusSeconds(1))).isFalse();
        assertThat(timer.needsConfirmation(fourHoursOfStudy)).isTrue();
    }

    @Test
    void confirmingStartsAnotherFourHours() {
        Instant firstQuestion = START.plus(ActiveTimer.CONFIRM_AFTER).plusSeconds(120);
        timer.confirm(firstQuestion);

        assertThat(timer.needsConfirmation(firstQuestion.plus(Duration.ofHours(3)))).isFalse();
        assertThat(timer.needsConfirmation(firstQuestion.plus(ActiveTimer.CONFIRM_AFTER))).isTrue();
        assertThat(timer.secondsToSave(firstQuestion.plus(Duration.ofHours(1))))
                .isEqualTo(ActiveTimer.CONFIRM_AFTER.toSeconds() + 120 + 3600);
    }

    @Test
    void savesUntilThePauseWhenStoppedWhilePaused() {
        timer.pause(at(25));
        assertThat(timer.endToSave(at(90))).isEqualTo(at(25));
        assertThat(timer.secondsToSave(at(90))).isEqualTo(25 * 60);
    }

    private static Instant at(int minutes) {
        return START.plus(Duration.ofMinutes(minutes));
    }
}
