package com.personalizedtodo.achievement;

/** Lifetime numbers that achievements (and XP) are computed from. */
public record AchievementStats(
        long todosCompleted,
        long todosOnTime,
        long highPriorityCompleted,
        long inboxZero,
        long dailyCompletions,
        long bestDailyStreak,
        long perfectDay,
        long habitDaysCompleted,
        long bestHabitStreak,
        long healthLogs,
        long stepGoalDays,
        long totalSteps,
        long waterGoalDays,
        long mealsLogged,
        long workoutsLogged,
        long workoutMinutes) {
}
