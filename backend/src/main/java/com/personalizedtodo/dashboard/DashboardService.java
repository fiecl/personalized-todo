package com.personalizedtodo.dashboard;

import java.time.Clock;
import java.time.LocalDate;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalizedtodo.achievement.AchievementService;
import com.personalizedtodo.dashboard.DashboardDtos.DashboardResponse;
import com.personalizedtodo.dashboard.DashboardDtos.HealthToday;
import com.personalizedtodo.daily.DailyService;
import com.personalizedtodo.habit.HabitService;
import com.personalizedtodo.health.HealthDtos.HealthDayResponse;
import com.personalizedtodo.health.HealthService;
import com.personalizedtodo.profile.ProfileDto;
import com.personalizedtodo.profile.ProfileService;
import com.personalizedtodo.todo.TodoService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final TodoService todos;
    private final DailyService dailies;
    private final HabitService habits;
    private final HealthService health;
    private final ProfileService profiles;
    private final AchievementService achievements;
    private final Clock clock;

    @Transactional
    public DashboardResponse today() {
        LocalDate today = LocalDate.now(clock);
        ProfileDto profile = profiles.get();
        HealthDayResponse day = health.day(today);

        HealthToday healthToday = new HealthToday(
                orZero(day.log().steps()), profile.stepGoal(),
                orZero(day.log().waterMl()), profile.waterGoalMl(),
                day.log().sleepHours(), profile.sleepGoalHours(),
                day.totals().caloriesIn(), profile.calorieGoal(),
                day.totals().proteinG(), profile.proteinGoalG(),
                day.totals().workoutMinutes());

        return new DashboardResponse(
                today,
                profile.displayName(),
                todos.summary(),
                todos.upcoming(6),
                dailies.list(today),
                habits.list(today),
                healthToday,
                achievements.level(),
                achievements.recent(3));
    }

    private static int orZero(Integer value) {
        return value == null ? 0 : value;
    }
}
