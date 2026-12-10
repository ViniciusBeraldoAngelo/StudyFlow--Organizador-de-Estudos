package com.studyflow.dashboard;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;

/** RN08 with no database. */
class CoursePaceTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 10);

    @Test
    void onTrackWhenTheLastTwoWeeksWereFastEnough() {
        // 8 lessons left in 4 weeks: 2 per week needed; 4 done in 14 days = 2 per week.
        CoursePace pace = CoursePace.of(TODAY, TODAY.plusWeeks(4), 12, 4, 4);

        assertThat(pace.status()).isEqualTo(PaceStatus.ON_TRACK);
        assertThat(pace.requiredPerWeek()).isEqualTo(2.0);
        assertThat(pace.recentPerWeek()).isEqualTo(2.0);
    }

    @Test
    void behindWhenSlowerThanNeeded() {
        CoursePace pace = CoursePace.of(TODAY, TODAY.plusWeeks(4), 12, 4, 3);

        assertThat(pace.status()).isEqualTo(PaceStatus.BEHIND);
        assertThat(pace.recentPerWeek()).isEqualTo(1.5);
    }

    @Test
    void behindWhenTheDeadlinePassedWithLessonsLeft() {
        CoursePace pace = CoursePace.of(TODAY, TODAY.minusDays(1), 10, 7, 5);

        assertThat(pace.status()).isEqualTo(PaceStatus.BEHIND);
        assertThat(pace.requiredPerWeek()).isEqualTo(3.0);
    }

    @Test
    void otherCasesHaveNoComparison() {
        assertThat(CoursePace.of(TODAY, null, 10, 2, 1).status()).isEqualTo(PaceStatus.NO_DEADLINE);
        assertThat(CoursePace.of(TODAY, TODAY.plusWeeks(2), 0, 0, 0).status()).isEqualTo(PaceStatus.NO_LESSONS);
        assertThat(CoursePace.of(TODAY, TODAY.minusDays(3), 5, 5, 0).status()).isEqualTo(PaceStatus.FINISHED);
    }
}
