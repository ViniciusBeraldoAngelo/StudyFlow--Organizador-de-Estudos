package com.studyflow.dashboard;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** RN06 with no database. */
class StreakTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 10);

    @Test
    void countsConsecutiveDaysWithTheMinimumUpToToday() {
        Map<LocalDate, Long> perDay = Map.of(
                TODAY, 20 * 60L,
                TODAY.minusDays(1), 15 * 60L,
                TODAY.minusDays(2), 60 * 60L,
                TODAY.minusDays(3), 14 * 60L,
                TODAY.minusDays(4), 90 * 60L);

        DashboardResponse.Streak streak = DashboardService.streak(perDay, TODAY, 15);

        assertThat(streak.days()).isEqualTo(3);
        assertThat(streak.todayCounts()).isTrue();
    }

    @Test
    void todayDoesNotBreakTheStreakBeforeItEnds() {
        Map<LocalDate, Long> perDay = Map.of(TODAY, 5 * 60L, TODAY.minusDays(1), 30 * 60L, TODAY.minusDays(2), 30 * 60L);

        DashboardResponse.Streak streak = DashboardService.streak(perDay, TODAY, 15);

        assertThat(streak.days()).isEqualTo(2);
        assertThat(streak.todayCounts()).isFalse();
    }

    @Test
    void aMissedDayEndsIt() {
        assertThat(DashboardService.streak(Map.of(TODAY.minusDays(2), 3600L), TODAY, 15).days()).isZero();
    }

    @Test
    void theMinimumIsConfigurable() {
        Map<LocalDate, Long> perDay = Map.of(TODAY, 20 * 60L, TODAY.minusDays(1), 40 * 60L);

        assertThat(DashboardService.streak(perDay, TODAY, 30).days()).isEqualTo(1);
        assertThat(DashboardService.streak(perDay, TODAY, 30).todayCounts()).isFalse();
    }
}
