package com.personalizedtodo.calendar;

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

import com.personalizedtodo.calendar.CalendarDtos.EventOccurrence;
import com.personalizedtodo.calendar.CalendarDtos.EventRequest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@Tag(name = "Calendar", description = "Events with all-day, times, colours and repeating schedules")
@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
public class CalendarController {

    private final CalendarService service;

    @Operation(summary = "Events in a date range",
            description = "Repeating events are expanded into one entry per occurrence. from and to are inclusive dates (max 400 days).")
    @GetMapping
    public List<EventOccurrence> range(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return service.range(from, to);
    }

    @Operation(summary = "Create an event")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EventOccurrence create(@Valid @RequestBody EventRequest request) {
        return service.create(request);
    }

    @Operation(summary = "Edit an event", description = "For a repeating event this changes the whole series.")
    @PutMapping("/{id}")
    public EventOccurrence update(@PathVariable Long id, @Valid @RequestBody EventRequest request) {
        return service.update(id, request);
    }

    @Operation(summary = "Delete an event", description = "For a repeating event this deletes the whole series.")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
