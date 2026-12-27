package com.personalizedtodo.common;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

class StreakCalculatorTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 27);

    @Test
    void emptyHasNoStreak() {
        StreakCalculator.Result r = StreakCalculator.compute(Set.of(), TODAY);
        assertEquals(0, r.current());
        assertEquals(0, r.longest());
    }

    @Test
    void streakIncludingToday() {
        StreakCalculator.Result r = StreakCalculator.compute(
                List.of(TODAY, TODAY.minusDays(1), TODAY.minusDays(2)), TODAY);
        assertEquals(3, r.current());
        assertEquals(3, r.longest());
    }

    @Test
    void streakStaysAliveWhenTodayNotDoneYet() {
        StreakCalculator.Result r = StreakCalculator.compute(
                List.of(TODAY.minusDays(1), TODAY.minusDays(2)), TODAY);
        assertEquals(2, r.current());
    }

    @Test
    void streakBrokenAfterMissingYesterday() {
        StreakCalculator.Result r = StreakCalculator.compute(
                List.of(TODAY.minusDays(2), TODAY.minusDays(3), TODAY.minusDays(4)), TODAY);
        assertEquals(0, r.current());
        assertEquals(3, r.longest());
    }

    @Test
    void longestCanBeInThePast() {
        StreakCalculator.Result r = StreakCalculator.compute(
                List.of(TODAY, TODAY.minusDays(10), TODAY.minusDays(11), TODAY.minusDays(12), TODAY.minusDays(13)),
                TODAY);
        assertEquals(1, r.current());
        assertEquals(4, r.longest());
    }
}
