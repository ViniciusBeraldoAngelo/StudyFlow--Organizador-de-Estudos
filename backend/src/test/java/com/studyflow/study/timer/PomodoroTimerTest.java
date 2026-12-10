package com.studyflow.study.timer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** The Pomodoro arithmetic (RF17, RN11–RN13 and RN04), with no database. */
class PomodoroTimerTest {

    private static final Instant START = Instant.parse("2026-12-10T13:00:00Z");
    private static final PomodoroLengths CLASSIC = PomodoroLengths.ofMinutes(25, 5, 15);

    private static ActiveTimer timer(boolean autoStart) {
        return ActiveTimer.pomodoro(UUID.randomUUID(), UUID.randomUUID(), null, START, CLASSIC, autoStart);
    }

    @Test
    void startsFocusingRightAway() {
        ActiveTimer.Projection now = timer(false).project(at(10));

        assertThat(now.phase()).isEqualTo(PomodoroPhase.FOCUS);
        assertThat(now.phaseElapsedSeconds()).isEqualTo(600);
        assertThat(now.phaseLengthSeconds()).isEqualTo(1500);
        assertThat(now.studySeconds()).isEqualTo(600);
        assertThat(now.pausedAt()).isNull();
    }

    @Test
    void withoutAutoStartTheBreakWaitsForTheUser() {
        ActiveTimer timer = timer(false);

        ActiveTimer.Projection later = timer.project(at(60));

        assertThat(later.phase()).isEqualTo(PomodoroPhase.SHORT_BREAK);
        assertThat(later.completed()).isEqualTo(1);
        assertThat(later.phaseElapsedSeconds()).isZero();
        assertThat(later.pausedAt()).as("waiting since the focus ended").isEqualTo(at(25));
        assertThat(later.studySeconds()).isEqualTo(1500);
        assertThat(timer.endToSave(at(60))).isEqualTo(at(25));

        timer.resume(at(60));
        assertThat(timer.project(at(63)).phaseElapsedSeconds()).isEqualTo(180);
        assertThat(timer.project(at(65)).phase()).as("break over: focus waits").isEqualTo(PomodoroPhase.FOCUS);
        assertThat(timer.project(at(65)).pausedAt()).isEqualTo(at(65));
    }

    @Test
    void withAutoStartTheCyclesChainAndEveryFourthBreakIsLong() {
        ActiveTimer timer = timer(true);

        // 4 × (25 focus) + 3 × (5 break) = 115 min: the fourth pomodoro just ended.
        ActiveTimer.Projection afterFour = timer.project(at(116));

        assertThat(afterFour.completed()).isEqualTo(4);
        assertThat(afterFour.phase()).isEqualTo(PomodoroPhase.LONG_BREAK);
        assertThat(afterFour.phaseLengthSeconds()).isEqualTo(15 * 60);
        assertThat(afterFour.studySeconds()).as("breaks are not study (RN11)").isEqualTo(4 * 25 * 60);

        ActiveTimer.Projection afterLongBreak = timer.project(at(131));
        assertThat(afterLongBreak.phase()).isEqualTo(PomodoroPhase.FOCUS);
        assertThat(afterLongBreak.phaseElapsedSeconds()).isEqualTo(60);
        assertThat(timer.pomodorosToSave(at(131))).isEqualTo(4);
        assertThat(timer.secondsToSave(at(131))).isEqualTo(4 * 25 * 60 + 60);
    }

    @Test
    void pausesFreezeThePhase() {
        ActiveTimer timer = timer(true);
        timer.pause(at(10));

        assertThat(timer.project(at(90)).phaseElapsedSeconds()).isEqualTo(600);
        assertThat(timer.isPaused(at(90))).isTrue();

        timer.resume(at(90));
        assertThat(timer.project(at(100)).phaseElapsedSeconds()).isEqualTo(1200);
        assertThat(timer.project(at(105)).phase()).isEqualTo(PomodoroPhase.SHORT_BREAK);
    }

    @Test
    void anInterruptedPomodoroIsNotCountedButItsMinutesAre() {
        ActiveTimer timer = timer(false);

        timer.interrupt(at(12));

        ActiveTimer.Projection after = timer.project(at(30));
        assertThat(after.completed()).isZero();
        assertThat(after.studySeconds()).isEqualTo(12 * 60);
        assertThat(after.phase()).isEqualTo(PomodoroPhase.FOCUS);
        assertThat(after.pausedAt()).as("the new pomodoro waits for Começar").isEqualTo(at(12));
        assertThatThrownBy(() -> timer.interrupt(at(30))).isInstanceOf(TimerActionNotAllowedException.class);
    }

    @Test
    void aBreakCanBeSkippedButFocusCannot() {
        ActiveTimer timer = timer(false);
        assertThatThrownBy(() -> timer.skipBreak(at(5))).isInstanceOf(TimerActionNotAllowedException.class);

        timer.skipBreak(at(40));

        ActiveTimer.Projection after = timer.project(at(45));
        assertThat(after.phase()).isEqualTo(PomodoroPhase.FOCUS);
        assertThat(after.phaseElapsedSeconds()).isEqualTo(300);
        assertThat(after.completed()).isEqualTo(1);
    }

    @Test
    void fourHoursOfFocusTriggerTheQuestionEvenWithBreaksInBetween() {
        ActiveTimer timer = timer(true);
        // 4h of focus = 9.6 pomodoros; with breaks the mark is reached later on the wall clock.
        Instant justBefore = at(4 * 60);
        assertThat(timer.needsConfirmation(justBefore)).isFalse();

        // Pomodoros 1–9 end at 25, 55, 85, 115, 155, 185, 215, 245, 285 min; the 10th focus starts at
        // 290 and the 4-hour mark (15 min into it) falls at 305 min.
        assertThat(timer.questionAskedAt(at(310))).isEqualTo(at(305));
        assertThat(timer.expired(at(319))).isFalse();
        assertThat(timer.expired(at(320))).isTrue();
        assertThat(timer.secondsToSave(at(400))).isEqualTo(ActiveTimer.CONFIRM_AFTER.toSeconds());
        assertThat(timer.endToSave(at(400))).isEqualTo(at(305));
        assertThat(timer.pomodorosToSave(at(400))).isEqualTo(9);
    }

    @Test
    void freeModeRefusesPomodoroActions() {
        ActiveTimer free = new ActiveTimer(UUID.randomUUID(), UUID.randomUUID(), null, START);
        assertThatThrownBy(() -> free.interrupt(at(5))).isInstanceOf(TimerActionNotAllowedException.class);
        assertThat(free.pomodorosToSave(at(5))).isZero();
    }

    private static Instant at(int minutes) {
        return START.plus(Duration.ofMinutes(minutes));
    }
}
