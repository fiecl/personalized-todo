package com.personalizedtodo.achievement;

import java.time.Clock;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalizedtodo.common.StreakCalculator;
import com.personalizedtodo.daily.Daily;
import com.personalizedtodo.daily.DailyCompletionRepository;
import com.personalizedtodo.daily.DailyRepository;
import com.personalizedtodo.habit.Habit;
import com.personalizedtodo.habit.HabitLogRepository;
import com.personalizedtodo.habit.HabitRepository;
import com.personalizedtodo.health.HealthLogRepository;
import com.personalizedtodo.health.MealRepository;
import com.personalizedtodo.health.WorkoutRepository;
import com.personalizedtodo.profile.ProfileService;
import com.personalizedtodo.profile.UserProfile;
import com.personalizedtodo.todo.Todo;
import com.personalizedtodo.todo.TodoPriority;
import com.personalizedtodo.todo.TodoRepository;
import com.personalizedtodo.todo.TodoStatus;

import lombok.RequiredArgsConstructor;

/** Gathers the lifetime numbers used to unlock achievements and to compute XP. */
@Service
@RequiredArgsConstructor
public class AchievementStatsService {

    private final TodoRepository todos;
    private final DailyRepository dailies;
    private final DailyCompletionRepository dailyCompletions;
    private final HabitRepository habits;
    private final HabitLogRepository habitLogs;
    private final HealthLogRepository healthLogs;
    private final MealRepository meals;
    private final WorkoutRepository workouts;
    private final ProfileService profileService;
    private final Clock clock;

    @Transactional
    public AchievementStats compute() {
        LocalDate today = LocalDate.now(clock);
        UserProfile profile = profileService.entity();

        // ---- todos
        List<Todo> done = todos.findByStatus(TodoStatus.DONE);
        long onTime = done.stream()
                .filter(t -> t.getDueDate() != null && t.getCompletedAt() != null
                        && !t.getCompletedAt().toLocalDate().isAfter(t.getDueDate()))
                .count();
        long highPriority = done.stream()
                .filter(t -> t.getPriority() == TodoPriority.HIGH || t.getPriority() == TodoPriority.URGENT)
                .count();
        long open = todos.countByStatus(TodoStatus.OPEN) + todos.countByStatus(TodoStatus.IN_PROGRESS);
        long inboxZero = (open == 0 && done.size() >= 3) ? 1 : 0;

        // ---- dailies
        Map<Long, Set<LocalDate>> dailyDates = new HashMap<>();
        for (DailyCompletionRepository.DailyDate p : dailyCompletions.findAllDailyDates()) {
            dailyDates.computeIfAbsent(p.getDailyId(), k -> new HashSet<>()).add(p.getCompletedOn());
        }
        long bestDailyStreak = dailyDates.values().stream()
                .mapToLong(dates -> StreakCalculator.compute(dates, today).longest())
                .max()
                .orElse(0);
        List<Daily> activeDailies = dailies.findByActiveTrue();
        boolean perfect = activeDailies.size() >= 3 && activeDailies.stream()
                .allMatch(d -> dailyDates.getOrDefault(d.getId(), Set.of()).contains(today));

        // ---- habits (a day counts when the logged amount reaches the habit's target)
        Map<Long, Integer> targets = habits.findAll().stream()
                .collect(Collectors.toMap(Habit::getId, Habit::getTargetPerDay));
        Map<Long, Set<LocalDate>> habitDoneDays = new HashMap<>();
        for (HabitLogRepository.HabitDayAmount p : habitLogs.findAllDayAmounts()) {
            Integer target = targets.get(p.getHabitId());
            if (target != null && p.getAmount() >= target) {
                habitDoneDays.computeIfAbsent(p.getHabitId(), k -> new HashSet<>()).add(p.getLogDate());
            }
        }
        long bestHabitStreak = habitDoneDays.values().stream()
                .mapToLong(dates -> StreakCalculator.compute(dates, today).longest())
                .max()
                .orElse(0);
        long habitDays = habitDoneDays.values().stream().mapToLong(Set::size).sum();

        // ---- health
        long stepGoalDays = healthLogs.countByStepsGreaterThanEqual(profile.getStepGoal());
        long waterGoalDays = healthLogs.countByWaterMlGreaterThanEqual(profile.getWaterGoalMl());

        return new AchievementStats(
                done.size(),
                onTime,
                highPriority,
                inboxZero,
                dailyCompletions.count(),
                bestDailyStreak,
                perfect ? 1 : 0,
                habitDays,
                bestHabitStreak,
                healthLogs.count(),
                stepGoalDays,
                healthLogs.sumSteps(),
                waterGoalDays,
                meals.count(),
                workouts.count(),
                workouts.sumDurationMin());
    }
}
