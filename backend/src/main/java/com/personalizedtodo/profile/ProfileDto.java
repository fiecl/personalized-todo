package com.personalizedtodo.profile;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ProfileDto(
        @NotBlank @Size(max = 80) String displayName,
        @Min(1) @Max(200000) int stepGoal,
        @Min(100) @Max(20000) int waterGoalMl,
        @NotNull @DecimalMin("1.0") @DecimalMax("24.0") BigDecimal sleepGoalHours,
        @Min(500) @Max(10000) int calorieGoal,
        @Min(0) @Max(1000) int proteinGoalG,
        @DecimalMin("20.0") @DecimalMax("500.0") BigDecimal targetWeightKg) {
}
