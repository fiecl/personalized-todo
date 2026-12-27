package com.personalizedtodo.health;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class HealthDtos {

    private HealthDtos() {
    }

    public record HealthLogRequest(
            @Min(0) @Max(200000) Integer steps,
            @Min(0) @Max(20000) Integer waterMl,
            @DecimalMin("0.0") @DecimalMax("24.0") BigDecimal sleepHours,
            @DecimalMin("0.0") @DecimalMax("700.0") BigDecimal weightKg,
            @Min(1) @Max(5) Integer mood,
            @Size(max = 2000) String notes) {
    }

    public record HealthLogResponse(
            LocalDate date,
            Integer steps,
            Integer waterMl,
            BigDecimal sleepHours,
            BigDecimal weightKg,
            Integer mood,
            String notes) {
    }

    public record MealRequest(
            @NotNull LocalDate date,
            @NotNull MealType mealType,
            @NotBlank @Size(max = 200) String name,
            @NotNull @Min(0) @Max(10000) Integer calories,
            @Min(0) @Max(1000) Integer proteinG,
            @Min(0) @Max(1000) Integer carbsG,
            @Min(0) @Max(1000) Integer fatG) {
    }

    public record MealResponse(
            Long id,
            LocalDate date,
            MealType mealType,
            String name,
            int calories,
            Integer proteinG,
            Integer carbsG,
            Integer fatG) {
    }

    public record WorkoutRequest(
            @NotNull LocalDate date,
            @NotBlank @Size(max = 80) String type,
            @NotNull @Min(1) @Max(1440) Integer durationMin,
            @Min(0) @Max(10000) Integer caloriesBurned,
            @Size(max = 1000) String notes) {
    }

    public record WorkoutResponse(
            Long id,
            LocalDate date,
            String type,
            int durationMin,
            Integer caloriesBurned,
            String notes) {
    }

    public record DayTotals(
            int caloriesIn,
            int proteinG,
            int carbsG,
            int fatG,
            int workoutMinutes,
            int caloriesBurned) {
    }

    public record HealthDayResponse(
            LocalDate date,
            HealthLogResponse log,
            List<MealResponse> meals,
            List<WorkoutResponse> workouts,
            DayTotals totals) {
    }

    public record HealthTrendPoint(
            LocalDate date,
            Integer steps,
            Integer waterMl,
            BigDecimal sleepHours,
            BigDecimal weightKg,
            Integer mood,
            int caloriesIn,
            int caloriesBurned,
            int workoutMinutes) {
    }
}
