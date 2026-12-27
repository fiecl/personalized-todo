package com.personalizedtodo.achievement;

import static com.personalizedtodo.achievement.AchievementCategory.DAILY;
import static com.personalizedtodo.achievement.AchievementCategory.HABIT;
import static com.personalizedtodo.achievement.AchievementCategory.HEALTH;
import static com.personalizedtodo.achievement.AchievementCategory.TODO;

import java.util.List;
import java.util.function.ToLongFunction;

/** The full list of achievements. Edit freely: codes are what get stored when something unlocks. */
public final class AchievementCatalog {

    private AchievementCatalog() {
    }

    public static final List<AchievementDefinition> ALL = List.of(
            // ---- todos ----
            def("first_step", "🎯", "First Step", "Complete your first todo", TODO, 10, 1,
                    AchievementStats::todosCompleted),
            def("getting_things_done", "✅", "Getting Things Done", "Complete 10 todos", TODO, 30, 10,
                    AchievementStats::todosCompleted),
            def("todo_machine", "⚙️", "Todo Machine", "Complete 50 todos", TODO, 80, 50,
                    AchievementStats::todosCompleted),
            def("todo_legend", "🏆", "Todo Legend", "Complete 250 todos", TODO, 200, 250,
                    AchievementStats::todosCompleted),
            def("punctual", "⏰", "Punctual", "Finish 10 todos on or before their due date", TODO, 50, 10,
                    AchievementStats::todosOnTime),
            def("heavy_lifter", "💪", "Heavy Lifter", "Complete 5 high-priority or urgent todos", TODO, 40, 5,
                    AchievementStats::highPriorityCompleted),
            def("inbox_zero", "📭", "Inbox Zero", "Clear every open todo (after completing at least 3)", TODO, 30, 1,
                    AchievementStats::inboxZero),

            // ---- dailies ----
            def("daily_starter", "🌅", "Daily Starter", "Complete a daily for the first time", DAILY, 10, 1,
                    AchievementStats::dailyCompletions),
            def("daily_regular", "📅", "Daily Regular", "Complete 50 dailies", DAILY, 60, 50,
                    AchievementStats::dailyCompletions),
            def("daily_century", "💯", "Daily Century", "Complete 200 dailies", DAILY, 150, 200,
                    AchievementStats::dailyCompletions),
            def("daily_streak_7", "🔥", "Week Warrior", "Keep a daily going for 7 days in a row", DAILY, 40, 7,
                    AchievementStats::bestDailyStreak),
            def("daily_streak_30", "🌋", "Unstoppable", "Keep a daily going for 30 days in a row", DAILY, 120, 30,
                    AchievementStats::bestDailyStreak),
            def("perfect_day", "🌟", "Perfect Day",
                    "Finish every daily in one day (needs at least 3 active dailies)", DAILY, 30, 1,
                    AchievementStats::perfectDay),

            // ---- habits ----
            def("habit_started", "🌱", "Seed Planted", "Hit a habit target for the first time", HABIT, 10, 1,
                    AchievementStats::habitDaysCompleted),
            def("habit_streak_7", "🔥", "One Week Strong", "Reach a 7-day habit streak", HABIT, 40, 7,
                    AchievementStats::bestHabitStreak),
            def("habit_streak_21", "🌿", "Habit Forming", "Reach a 21-day habit streak", HABIT, 100, 21,
                    AchievementStats::bestHabitStreak),
            def("habit_streak_66", "🌳", "Second Nature", "Reach a 66-day habit streak", HABIT, 200, 66,
                    AchievementStats::bestHabitStreak),
            def("habit_streak_100", "🏔️", "Centurion", "Reach a 100-day habit streak", HABIT, 300, 100,
                    AchievementStats::bestHabitStreak),
            def("habit_days_100", "🗓️", "Hundred Habit Days", "Hit habit targets on 100 days in total", HABIT, 100, 100,
                    AchievementStats::habitDaysCompleted),

            // ---- health ----
            def("first_log", "📝", "Health Check-in", "Log your health numbers for the first time", HEALTH, 10, 1,
                    AchievementStats::healthLogs),
            def("health_logs_30", "📈", "Consistent Tracker", "Log your health on 30 different days", HEALTH, 60, 30,
                    AchievementStats::healthLogs),
            def("step_goal_1", "👟", "Stepping Out", "Reach your daily step goal once", HEALTH, 15, 1,
                    AchievementStats::stepGoalDays),
            def("step_goal_30", "🚶", "Step Master", "Reach your daily step goal on 30 days", HEALTH, 150, 30,
                    AchievementStats::stepGoalDays),
            def("steps_100k", "🥾", "100K Club", "Walk 100,000 steps in total", HEALTH, 60, 100_000,
                    AchievementStats::totalSteps),
            def("steps_1m", "🌍", "Million Steps", "Walk 1,000,000 steps in total", HEALTH, 300, 1_000_000,
                    AchievementStats::totalSteps),
            def("hydrated_7", "💧", "Hydration Hero", "Reach your water goal on 7 days", HEALTH, 50, 7,
                    AchievementStats::waterGoalDays),
            def("meals_25", "🥗", "Mindful Eater", "Log 25 meals", HEALTH, 30, 25,
                    AchievementStats::mealsLogged),
            def("meals_100", "🍽️", "Meal Logger", "Log 100 meals", HEALTH, 80, 100,
                    AchievementStats::mealsLogged),
            def("first_workout", "🏃", "First Workout", "Log your first workout", HEALTH, 15, 1,
                    AchievementStats::workoutsLogged),
            def("workouts_25", "🏅", "Gym Regular", "Log 25 workouts", HEALTH, 100, 25,
                    AchievementStats::workoutsLogged),
            def("workout_minutes_1000", "⏱️", "1,000 Minutes Moving", "Work out for 1,000 minutes in total", HEALTH,
                    120, 1000, AchievementStats::workoutMinutes));

    private static AchievementDefinition def(String code, String icon, String title, String description,
            AchievementCategory category, int xp, long target, ToLongFunction<AchievementStats> metric) {
        return new AchievementDefinition(code, icon, title, description, category, xp, target, metric);
    }
}
