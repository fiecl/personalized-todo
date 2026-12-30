package com.personalizedtodo.calendar;

import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class CalendarDtos {

    private CalendarDtos() {
    }

    public record EventRequest(
            @NotBlank @Size(max = 160) String title,
            @Size(max = 2000) String description,
            @Size(max = 200) String location,
            boolean allDay,
            /** Local date-time, e.g. 2026-12-31T19:30:00. For all-day events only the date part matters. */
            @NotNull LocalDateTime start,
            @NotNull LocalDateTime end,
            @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "must be a hex colour like #6366f1") String color,
            /** NONE (default), DAILY, WEEKLY, MONTHLY or YEARLY. */
            Recurrence recurrence,
            /** Last day a repeating event may occur; null repeats forever. */
            LocalDate recurrenceUntil) {
    }

    /**
     * One event as it appears on a particular day. For a repeating event {@code start}/{@code end}
     * are this occurrence's times, while {@code masterStart}/{@code masterEnd} are the first one's
     * (what you edit).
     */
    public record EventOccurrence(
            Long eventId,
            String title,
            String description,
            String location,
            boolean allDay,
            LocalDateTime start,
            LocalDateTime end,
            String color,
            Recurrence recurrence,
            LocalDate recurrenceUntil,
            LocalDateTime masterStart,
            LocalDateTime masterEnd) {
    }
}
