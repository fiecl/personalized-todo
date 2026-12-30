package com.personalizedtodo.consumable;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalizedtodo.common.HttpException;
import com.personalizedtodo.common.NotFoundException;
import com.personalizedtodo.consumable.ConsumableDtos.ConsumableRequest;
import com.personalizedtodo.consumable.ConsumableDtos.ConsumableResponse;
import com.personalizedtodo.consumable.ConsumableDtos.CycleRequest;
import com.personalizedtodo.consumable.ConsumableDtos.CycleView;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ConsumableService {

    /** Only the most recent finished units count toward the average, so habits can change. */
    private static final int HISTORY_WINDOW = 5;

    private final ConsumableRepository repo;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<ConsumableResponse> list() {
        LocalDate today = today();
        return repo.findAllByOrderByNameAsc().stream().map(c -> toResponse(c, today)).toList();
    }

    @Transactional
    public ConsumableResponse create(ConsumableRequest r) {
        Consumable c = new Consumable();
        c.setCreatedAt(LocalDateTime.now(clock));
        apply(c, r);
        return toResponse(repo.save(c), today());
    }

    @Transactional
    public ConsumableResponse update(Long id, ConsumableRequest r) {
        Consumable c = find(id);
        apply(c, r);
        return toResponse(c, today());
    }

    @Transactional
    public void delete(Long id) {
        repo.delete(find(id));
    }

    // ---- lifecycle ---------------------------------------------------------

    /** You bought one: it joins the cupboard as a spare until you start using it. */
    @Transactional
    public ConsumableResponse bought(Long id, LocalDate date) {
        Consumable c = find(id);
        ConsumableCycle cycle = new ConsumableCycle();
        cycle.setConsumable(c);
        cycle.setBoughtOn(orToday(date));
        c.getCycles().add(cycle);
        repo.flush(); // the new unit needs its id before we build the response
        return toResponse(c, today());
    }

    /** Starts using the oldest spare, or a new unit if there is none. */
    @Transactional
    public ConsumableResponse start(Long id, LocalDate date) {
        Consumable c = find(id);
        if (open(c) != null) {
            throw new HttpException(HttpStatus.CONFLICT, "Already in use. Mark the current one as finished first.");
        }
        LocalDate started = orToday(date);
        ConsumableCycle cycle = c.getCycles().stream().filter(ConsumableCycle::isSpare).findFirst().orElseGet(() -> {
            ConsumableCycle fresh = new ConsumableCycle();
            fresh.setConsumable(c);
            c.getCycles().add(fresh);
            return fresh;
        });
        cycle.setStartedOn(started);
        repo.flush();
        return toResponse(c, today());
    }

    /** The one in use is used up. */
    @Transactional
    public ConsumableResponse finish(Long id, LocalDate date) {
        Consumable c = find(id);
        ConsumableCycle open = open(c);
        if (open == null) {
            throw new HttpException(HttpStatus.CONFLICT, "Nothing is in use right now");
        }
        LocalDate ended = orToday(date);
        if (ended.isBefore(open.getStartedOn())) {
            throw new HttpException(HttpStatus.BAD_REQUEST, "It cannot finish before it was started");
        }
        open.setEndedOn(ended);
        return toResponse(c, today());
    }

    /** Corrects the dates of one unit. */
    @Transactional
    public ConsumableResponse updateCycle(Long id, Long cycleId, CycleRequest r) {
        Consumable c = find(id);
        ConsumableCycle cycle = cycle(c, cycleId);
        if (r.endedOn() != null && r.startedOn() == null) {
            throw new HttpException(HttpStatus.BAD_REQUEST, "A unit needs a start date before it can have an end date");
        }
        if (r.endedOn() != null && r.endedOn().isBefore(r.startedOn())) {
            throw new HttpException(HttpStatus.BAD_REQUEST, "The end date cannot be before the start date");
        }
        ConsumableCycle open = open(c);
        if (r.startedOn() != null && r.endedOn() == null && open != null && !open.getId().equals(cycleId)) {
            throw new HttpException(HttpStatus.CONFLICT, "Another unit is already in use");
        }
        cycle.setBoughtOn(r.boughtOn());
        cycle.setStartedOn(r.startedOn());
        cycle.setEndedOn(r.endedOn());
        return toResponse(c, today());
    }

    @Transactional
    public ConsumableResponse deleteCycle(Long id, Long cycleId) {
        Consumable c = find(id);
        c.getCycles().remove(cycle(c, cycleId));
        return toResponse(c, today());
    }

    // ---- internals ---------------------------------------------------------

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    private LocalDate orToday(LocalDate date) {
        return date != null ? date : today();
    }

    private Consumable find(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Consumable", id));
    }

    private static ConsumableCycle cycle(Consumable c, Long cycleId) {
        return c.getCycles().stream().filter(x -> x.getId().equals(cycleId)).findFirst()
                .orElseThrow(() -> new NotFoundException("Cycle", cycleId));
    }

    private static ConsumableCycle open(Consumable c) {
        return c.getCycles().stream().filter(ConsumableCycle::isOpen).findFirst().orElse(null);
    }

    private static void apply(Consumable c, ConsumableRequest r) {
        c.setName(r.name().trim());
        c.setEmoji(blankToNull(r.emoji()));
        c.setNote(blankToNull(r.note()));
        c.setExpectedDays(r.expectedDays());
        c.setLeadDays(r.leadDays() != null ? r.leadDays() : 3);
    }

    private static ConsumableResponse toResponse(Consumable c, LocalDate today) {
        List<ConsumableCycle> cycles = c.getCycles();
        ConsumableCycle open = open(c);
        int spares = (int) cycles.stream().filter(ConsumableCycle::isSpare).count();

        List<ConsumableCycle> finished = cycles.stream()
                .filter(ConsumableCycle::isFinished)
                .sorted(Comparator.comparing(ConsumableCycle::getEndedOn).reversed())
                .toList();
        Integer avgDays = null;
        if (!finished.isEmpty()) {
            double avg = finished.stream().limit(HISTORY_WINDOW)
                    .mapToLong(x -> Math.max(1, ChronoUnit.DAYS.between(x.getStartedOn(), x.getEndedOn())))
                    .average().orElse(0);
            avgDays = (int) Math.max(1, Math.round(avg));
        }
        Integer estimate = avgDays != null ? avgDays : c.getExpectedDays();

        Integer daysInUse = null;
        Integer daysLeft = null;
        Integer progress = null;
        LocalDate expectedEnd = null;
        LocalDate buyBy = null;
        if (open != null) {
            daysInUse = (int) ChronoUnit.DAYS.between(open.getStartedOn(), today);
            if (estimate != null) {
                expectedEnd = open.getStartedOn().plusDays(estimate);
                daysLeft = (int) ChronoUnit.DAYS.between(today, expectedEnd);
                buyBy = expectedEnd.minusDays(c.getLeadDays());
                progress = (int) Math.max(0, Math.min(100, Math.round(100.0 * daysInUse / estimate)));
            }
        }

        String status;
        if (open == null) {
            status = spares > 0 ? "READY" : cycles.isEmpty() ? "NEW" : "OUT";
        } else if (daysLeft == null) {
            status = "IN_USE";
        } else if (daysLeft < 0) {
            status = "OVERDUE";
        } else if (daysLeft <= c.getLeadDays()) {
            status = "DUE_SOON";
        } else {
            status = "IN_USE";
        }
        boolean needsBuy = spares == 0 && (status.equals("OUT") || status.equals("DUE_SOON") || status.equals("OVERDUE"));
        if (status.equals("OUT")) {
            buyBy = today;
        }

        List<CycleView> views = cycles.stream()
                .sorted(Comparator.comparing(ConsumableCycle::getId).reversed())
                .map(x -> view(x, today))
                .toList();
        CycleView current = open == null ? null : view(open, today);

        return new ConsumableResponse(c.getId(), c.getName(), c.getEmoji(), c.getNote(), c.getExpectedDays(),
                c.getLeadDays(), status, needsBuy, spares, avgDays, estimate, finished.size(),
                daysInUse, daysLeft, expectedEnd, buyBy, progress, current, views);
    }

    private static CycleView view(ConsumableCycle x, LocalDate today) {
        String state = x.isSpare() ? "SPARE" : x.isOpen() ? "IN_USE" : "FINISHED";
        Integer days = x.isSpare() ? null
                : (int) ChronoUnit.DAYS.between(x.getStartedOn(), x.getEndedOn() != null ? x.getEndedOn() : today);
        return new CycleView(x.getId(), x.getBoughtOn(), x.getStartedOn(), x.getEndedOn(), state, days);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
