package com.personalizedtodo.habit;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class HabitDtos {

    private HabitDtos() {
    }

    public record HabitRequest(
            @NotBlank @Size(max = 120) String name,
            @Size(max = 1000) String description,
            @Size(max = 16) String emoji,
            @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "must be a hex colour like #4f46e5") String color,
            @NotNull @Min(1) @Max(1000) Integer targetPerDay,
            @Size(max = 40) String unit,
            Boolean active) {
    }

    public record DayStatus(LocalDate date, int amount, boolean done) {
    }

    public record HabitView(
            Long id,
            String name,
            String description,
            String emoji,
            String color,
            int targetPerDay,
            String unit,
            boolean active,
            int amountOnDate,
            boolean doneOnDate,
            int currentStreak,
            int longestStreak,
            long totalDaysCompleted,
            int completionRate30d,
            List<DayStatus> last7) {
    }
}
