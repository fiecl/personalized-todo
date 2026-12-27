package com.personalizedtodo.habit;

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

import com.personalizedtodo.habit.HabitDtos.DayStatus;
import com.personalizedtodo.habit.HabitDtos.HabitRequest;
import com.personalizedtodo.habit.HabitDtos.HabitView;

import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@Tag(name = "Habits", description = "Habit tracking with streaks")
@RestController
@RequestMapping("/api/habits")
@RequiredArgsConstructor
public class HabitController {

    private final HabitService service;

    @GetMapping
    public List<HabitView> list(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.list(date);
    }

    @GetMapping("/{id}/history")
    public List<DayStatus> history(@PathVariable Long id, @RequestParam(defaultValue = "84") int days) {
        return service.history(id, days);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public HabitView create(@Valid @RequestBody HabitRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public HabitView update(@PathVariable Long id, @Valid @RequestBody HabitRequest request) {
        return service.update(id, request);
    }

    /** Adds {@code delta} (default 1, may be negative) to the amount logged on the date. */
    @PostMapping("/{id}/log")
    public HabitView log(
            @PathVariable Long id,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(defaultValue = "1") int delta) {
        return service.log(id, date, delta);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
