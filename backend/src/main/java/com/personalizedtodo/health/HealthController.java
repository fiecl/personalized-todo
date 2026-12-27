package com.personalizedtodo.health;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.personalizedtodo.health.HealthDtos.HealthDayResponse;
import com.personalizedtodo.health.HealthDtos.HealthLogRequest;
import com.personalizedtodo.health.HealthDtos.HealthLogResponse;
import com.personalizedtodo.health.HealthDtos.HealthTrendPoint;
import com.personalizedtodo.health.HealthDtos.MealRequest;
import com.personalizedtodo.health.HealthDtos.MealResponse;
import com.personalizedtodo.health.HealthDtos.WorkoutRequest;
import com.personalizedtodo.health.HealthDtos.WorkoutResponse;

import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@Tag(name = "Health", description = "Steps, water, sleep, weight, meals and workouts")
@RestController
@RequestMapping("/api/health")
@RequiredArgsConstructor
public class HealthController {

    private final HealthService service;

    @GetMapping("/day/{date}")
    public HealthDayResponse day(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.day(date);
    }

    @PutMapping("/day/{date}/log")
    public HealthLogResponse saveLog(
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @Valid @RequestBody HealthLogRequest request) {
        return service.saveLog(date, request);
    }

    @GetMapping("/trends")
    public List<HealthTrendPoint> trends(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return service.trends(from, to);
    }

    @PostMapping("/meals")
    @ResponseStatus(HttpStatus.CREATED)
    public MealResponse addMeal(@Valid @RequestBody MealRequest request) {
        return service.addMeal(request);
    }

    @DeleteMapping("/meals/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMeal(@PathVariable Long id) {
        service.deleteMeal(id);
    }

    @PostMapping("/workouts")
    @ResponseStatus(HttpStatus.CREATED)
    public WorkoutResponse addWorkout(@Valid @RequestBody WorkoutRequest request) {
        return service.addWorkout(request);
    }

    @DeleteMapping("/workouts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteWorkout(@PathVariable Long id) {
        service.deleteWorkout(id);
    }
}
