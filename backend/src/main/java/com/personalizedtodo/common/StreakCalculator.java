package com.personalizedtodo.common;

import java.time.LocalDate;
import java.util.Collection;
import java.util.TreeSet;

/**
 * Computes streaks from a set of "completed" dates.
 * <p>
 * The current streak stays alive if today is not done yet but yesterday was
 * (the day isn't over, so the streak hasn't been lost).
 */
public final class StreakCalculator {

    public record Result(int current, int longest) {
    }

    private StreakCalculator() {
    }

    public static Result compute(Collection<LocalDate> completed, LocalDate today) {
        if (completed == null || completed.isEmpty()) {
            return new Result(0, 0);
        }
        TreeSet<LocalDate> days = new TreeSet<>(completed);

        int longest = 0;
        int run = 0;
        LocalDate previous = null;
        for (LocalDate day : days) {
            run = (previous != null && previous.plusDays(1).equals(day)) ? run + 1 : 1;
            longest = Math.max(longest, run);
            previous = day;
        }

        LocalDate cursor = days.contains(today) ? today : today.minusDays(1);
        int current = 0;
        while (days.contains(cursor)) {
            current++;
            cursor = cursor.minusDays(1);
        }
        return new Result(current, longest);
    }
}
