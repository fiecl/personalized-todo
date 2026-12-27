package com.personalizedtodo.habit;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalizedtodo.achievement.AchievementService;
import com.personalizedtodo.common.NotFoundException;
import com.personalizedtodo.common.StreakCalculator;
import com.personalizedtodo.habit.HabitDtos.DayStatus;
import com.personalizedtodo.habit.HabitDtos.HabitRequest;
import com.personalizedtodo.habit.HabitDtos.HabitView;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class HabitService {

    private final HabitRepository habits;
    private final HabitLogRepository logs;
    private final AchievementService achievements;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<HabitView> list(LocalDate date) {
        LocalDate day = date != null ? date : today();
        Map<Long, Map<LocalDate, Integer>> byHabit = new HashMap<>();
        for (HabitLogRepository.HabitDayAmount p : logs.findAllDayAmounts()) {
            byHabit.computeIfAbsent(p.getHabitId(), k -> new HashMap<>()).put(p.getLogDate(), p.getAmount());
        }
        return habits.findAllByOrderByCreatedAtAsc().stream()
                .map(h -> toView(h, byHabit.getOrDefault(h.getId(), Map.of()), day))
                .toList();
    }

    /** Per-day amounts for the last {@code days} days, for heat-maps. */
    @Transactional(readOnly = true)
    public List<DayStatus> history(Long id, int days) {
        Habit habit = find(id);
        int span = Math.max(7, Math.min(days, 365));
        Map<LocalDate, Integer> amounts = amountsFor(id);
        LocalDate today = today();
        return IntStream.range(0, span)
                .mapToObj(i -> today.minusDays(span - 1L - i))
                .map(d -> status(d, amounts, habit.getTargetPerDay()))
                .toList();
    }

    @Transactional
    public HabitView create(HabitRequest request) {
        Habit habit = new Habit();
        habit.setCreatedAt(LocalDateTime.now(clock));
        apply(habit, request);
        habits.save(habit);
        return toView(habit, Map.of(), today());
    }

    @Transactional
    public HabitView update(Long id, HabitRequest request) {
        Habit habit = find(id);
        apply(habit, request);
        return toView(habit, amountsFor(id), today());
    }

    @Transactional
    public void delete(Long id) {
        // logs are removed by the ON DELETE CASCADE foreign key
        habits.delete(find(id));
    }

    /**
     * Adds {@code delta} (may be negative) to the amount logged on a date.
     * An amount of zero removes the log row entirely.
     */
    @Transactional
    public HabitView log(Long id, LocalDate date, int delta) {
        Habit habit = find(id);
        LocalDate day = date != null ? date : today();
        if (day.isAfter(today())) {
            throw new IllegalArgumentException("Cannot log a habit in the future");
        }
        HabitLog entry = logs.findByHabitIdAndLogDate(id, day).orElse(null);
        int current = entry == null ? 0 : entry.getAmount();
        int next = Math.max(0, Math.min(current + delta, 100000));

        if (next == 0) {
            if (entry != null) {
                logs.delete(entry);
            }
        } else if (entry == null) {
            HabitLog created = new HabitLog();
            created.setHabit(habit);
            created.setLogDate(day);
            created.setAmount(next);
            logs.save(created);
        } else {
            entry.setAmount(next);
        }
        logs.flush();
        achievements.evaluate();
        return toView(habit, amountsFor(id), day);
    }

    // ---- internals ---------------------------------------------------------

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    private Habit find(Long id) {
        return habits.findById(id).orElseThrow(() -> new NotFoundException("Habit", id));
    }

    private Map<LocalDate, Integer> amountsFor(Long habitId) {
        Map<LocalDate, Integer> amounts = new HashMap<>();
        for (HabitLogRepository.HabitDayAmount p : logs.findByHabit(habitId)) {
            amounts.put(p.getLogDate(), p.getAmount());
        }
        return amounts;
    }

    private static void apply(Habit habit, HabitRequest r) {
        habit.setName(r.name().trim());
        habit.setDescription(blankToNull(r.description()));
        habit.setEmoji(blankToNull(r.emoji()));
        habit.setColor(blankToNull(r.color()));
        habit.setTargetPerDay(r.targetPerDay());
        habit.setUnit(blankToNull(r.unit()));
        if (r.active() != null) {
            habit.setActive(r.active());
        }
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static DayStatus status(LocalDate date, Map<LocalDate, Integer> amounts, int target) {
        int amount = amounts.getOrDefault(date, 0);
        return new DayStatus(date, amount, amount >= target);
    }

    private HabitView toView(Habit h, Map<LocalDate, Integer> amounts, LocalDate day) {
        LocalDate today = today();
        int target = h.getTargetPerDay();
        Set<LocalDate> doneDays = amounts.entrySet().stream()
                .filter(e -> e.getValue() >= target)
                .map(Map.Entry::getKey)
                .collect(Collectors.toSet());
        StreakCalculator.Result streak = StreakCalculator.compute(doneDays, today);

        List<DayStatus> last7 = IntStream.range(0, 7)
                .mapToObj(i -> today.minusDays(6L - i))
                .map(d -> status(d, amounts, target))
                .toList();

        long age = ChronoUnit.DAYS.between(h.getCreatedAt().toLocalDate(), today) + 1;
        int window = (int) Math.max(1, Math.min(30, age));
        long doneInWindow = IntStream.range(0, window).filter(i -> doneDays.contains(today.minusDays(i))).count();
        int rate = (int) Math.round(100.0 * doneInWindow / window);

        int amountOnDay = amounts.getOrDefault(day, 0);
        return new HabitView(h.getId(), h.getName(), h.getDescription(), h.getEmoji(), h.getColor(), target,
                h.getUnit(), h.isActive(), amountOnDay, amountOnDay >= target, streak.current(), streak.longest(),
                doneDays.size(), rate, last7);
    }
}
