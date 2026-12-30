package com.personalizedtodo.calendar;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalizedtodo.calendar.CalendarDtos.EventOccurrence;
import com.personalizedtodo.calendar.CalendarDtos.EventRequest;
import com.personalizedtodo.common.HttpException;
import com.personalizedtodo.common.NotFoundException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CalendarService {

    /** Guards against absurd ranges (and the work of expanding them). */
    private static final int MAX_RANGE_DAYS = 400;
    /** Hard stop on occurrences generated for one event in one request. */
    private static final int MAX_OCCURRENCES = 1000;

    private final CalendarEventRepository repo;
    private final Clock clock;

    /** Every occurrence that touches the days from..to (inclusive), earliest first. */
    @Transactional(readOnly = true)
    public List<EventOccurrence> range(LocalDate from, LocalDate to) {
        if (to.isBefore(from)) {
            throw new HttpException(HttpStatus.BAD_REQUEST, "'to' must not be before 'from'");
        }
        if (ChronoUnit.DAYS.between(from, to) > MAX_RANGE_DAYS) {
            throw new HttpException(HttpStatus.BAD_REQUEST, "Ask for at most " + MAX_RANGE_DAYS + " days at a time");
        }
        LocalDateTime lo = from.atStartOfDay();
        LocalDateTime hi = to.plusDays(1).atStartOfDay();

        List<EventOccurrence> result = new ArrayList<>();
        for (CalendarEvent e : repo.findCandidates(lo, hi, Recurrence.NONE)) {
            expand(e, lo, hi, result);
        }
        result.sort(Comparator.comparing(EventOccurrence::start).thenComparing(EventOccurrence::title));
        return result;
    }

    @Transactional
    public EventOccurrence create(EventRequest r) {
        CalendarEvent e = new CalendarEvent();
        e.setCreatedAt(LocalDateTime.now(clock));
        apply(e, r);
        return master(repo.save(e));
    }

    @Transactional
    public EventOccurrence update(Long id, EventRequest r) {
        CalendarEvent e = find(id);
        apply(e, r);
        return master(e);
    }

    @Transactional
    public void delete(Long id) {
        repo.delete(find(id));
    }

    // ---- internals ---------------------------------------------------------

    private CalendarEvent find(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Event", id));
    }

    private static void apply(CalendarEvent e, EventRequest r) {
        LocalDateTime start = r.start();
        LocalDateTime end = r.end();
        if (r.allDay()) {
            // All-day events cover whole days: first day 00:00 through the end of the last day.
            start = start.toLocalDate().atStartOfDay();
            end = end.toLocalDate().atTime(LocalTime.of(23, 59));
        }
        if (end.isBefore(start)) {
            throw new HttpException(HttpStatus.BAD_REQUEST, "The event cannot end before it starts");
        }
        Recurrence recurrence = r.recurrence() == null ? Recurrence.NONE : r.recurrence();
        if (recurrence != Recurrence.NONE && r.recurrenceUntil() != null
                && r.recurrenceUntil().isBefore(start.toLocalDate())) {
            throw new HttpException(HttpStatus.BAD_REQUEST, "'Repeat until' cannot be before the first occurrence");
        }
        e.setTitle(r.title().trim());
        e.setDescription(blankToNull(r.description()));
        e.setLocation(blankToNull(r.location()));
        e.setAllDay(r.allDay());
        e.setStartAt(start);
        e.setEndAt(end);
        e.setColor(r.color() == null ? "#6366f1" : r.color().toLowerCase());
        e.setRecurrence(recurrence);
        e.setRecurrenceUntil(recurrence == Recurrence.NONE ? null : r.recurrenceUntil());
    }

    /** Adds the occurrences of one event that overlap [lo, hi). */
    private static void expand(CalendarEvent e, LocalDateTime lo, LocalDateTime hi, List<EventOccurrence> out) {
        Duration length = Duration.between(e.getStartAt(), e.getEndAt());

        if (e.getRecurrence() == Recurrence.NONE) {
            if (e.getStartAt().isBefore(hi) && !e.getEndAt().isBefore(lo)) {
                out.add(occurrence(e, e.getStartAt(), e.getEndAt()));
            }
            return;
        }

        ChronoUnit unit = e.getRecurrence().unit();
        // Jump close to the window instead of walking from the very first occurrence.
        long first = Math.max(0, unit.between(e.getStartAt(), lo.minus(length)) - 1);
        for (long n = first, produced = 0; produced < MAX_OCCURRENCES; n++) {
            LocalDateTime start = e.getStartAt().plus(n, unit);
            if (!start.isBefore(hi)) {
                break;
            }
            if (e.getRecurrenceUntil() != null && start.toLocalDate().isAfter(e.getRecurrenceUntil())) {
                break;
            }
            LocalDateTime end = start.plus(length);
            if (!end.isBefore(lo)) {
                out.add(occurrence(e, start, end));
                produced++;
            }
        }
    }

    private static EventOccurrence occurrence(CalendarEvent e, LocalDateTime start, LocalDateTime end) {
        return new EventOccurrence(e.getId(), e.getTitle(), e.getDescription(), e.getLocation(), e.isAllDay(),
                start, end, e.getColor(), e.getRecurrence(), e.getRecurrenceUntil(), e.getStartAt(), e.getEndAt());
    }

    private static EventOccurrence master(CalendarEvent e) {
        return occurrence(e, e.getStartAt(), e.getEndAt());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
