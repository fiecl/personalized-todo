package com.personalizedtodo.dashboard;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import com.personalizedtodo.achievement.AchievementDtos.AchievementView;
import com.personalizedtodo.achievement.AchievementDtos.LevelInfo;
import com.personalizedtodo.daily.DailyDtos.DailyView;
import com.personalizedtodo.habit.HabitDtos.HabitView;
import com.personalizedtodo.todo.TodoDtos.TodoResponse;
import com.personalizedtodo.todo.TodoDtos.TodoSummary;

public final class DashboardDtos {

    private DashboardDtos() {
    }

    public record HealthToday(
            int steps,
            int stepGoal,
            int waterMl,
            int waterGoalMl,
            BigDecimal sleepHours,
            BigDecimal sleepGoalHours,
            int caloriesIn,
            int calorieGoal,
            int proteinG,
            int proteinGoalG,
            int workoutMinutes) {
    }

    public record DashboardResponse(
            LocalDate today,
            String displayName,
            TodoSummary todos,
            List<TodoResponse> upcomingTodos,
            List<DailyView> dailies,
            List<HabitView> habits,
            HealthToday health,
            LevelInfo level,
            List<AchievementView> recentAchievements) {
    }
}
