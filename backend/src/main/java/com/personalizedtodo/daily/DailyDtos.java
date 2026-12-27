package com.personalizedtodo.daily;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class DailyDtos {

    private DailyDtos() {
    }

    public record DailyRequest(
            @NotBlank @Size(max = 200) String title,
            @Size(max = 1000) String description,
            @Size(max = 16) String emoji,
            Boolean active) {
    }

    public record DailyView(
            Long id,
            String title,
            String description,
            String emoji,
            boolean active,
            boolean doneOnDate,
            int currentStreak,
            int longestStreak,
            long totalCompletions) {
    }
}
