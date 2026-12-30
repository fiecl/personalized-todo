package com.personalizedtodo.goal;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class GoalDtos {

    private GoalDtos() {
    }

    public record GoalRequest(
            @NotBlank @Size(max = 120) String title,
            @Size(max = 16) String emoji,
            @Size(max = 30) String unit,
            @NotNull @DecimalMin("-1000000000") @DecimalMax("1000000000") BigDecimal startValue,
            @NotNull @DecimalMin("0.01") @DecimalMax("1000000000") BigDecimal stepValue,
            @NotNull @DecimalMin("-1000000000") @DecimalMax("1000000000") BigDecimal endValue,
            /** Where you are now; defaults to the start value. */
            @DecimalMin("-1000000000") @DecimalMax("1000000000") BigDecimal currentValue) {
    }

    public record ValueRequest(@NotNull @DecimalMin("-1000000000") @DecimalMax("1000000000") BigDecimal value) {
    }

    public record GoalResponse(
            Long id,
            String title,
            String emoji,
            String unit,
            BigDecimal startValue,
            BigDecimal stepValue,
            BigDecimal endValue,
            BigDecimal currentValue,
            /** 0 to 100, one decimal. */
            BigDecimal percent,
            /** How far is left to go, always positive. */
            BigDecimal remaining,
            /** How many more steps it takes to finish at the configured step size. */
            int stepsLeft,
            /** UP when the end is above the start, DOWN when below (e.g. weight loss). */
            String direction,
            boolean completed,
            LocalDateTime createdAt,
            LocalDateTime completedAt) {
    }
}
