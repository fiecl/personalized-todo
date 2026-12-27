package com.personalizedtodo.achievement;

import java.time.LocalDateTime;
import java.util.List;

public final class AchievementDtos {

    private AchievementDtos() {
    }

    public record AchievementView(
            String code,
            String icon,
            String title,
            String description,
            AchievementCategory category,
            int xp,
            long target,
            long progress,
            boolean unlocked,
            LocalDateTime unlockedAt,
            boolean seen) {
    }

    public record LevelInfo(
            long xp,
            int level,
            long xpIntoLevel,
            long xpForLevel,
            int unlockedCount,
            int totalAchievements) {
    }

    public record SeenRequest(List<String> codes) {
    }
}
