package com.personalizedtodo.achievement;

import java.util.function.ToLongFunction;

/**
 * An achievement is unlocked as soon as {@code metric(stats) >= target}.
 * To add a new one, add an entry to {@link AchievementCatalog}; no database change needed.
 */
public record AchievementDefinition(
        String code,
        String icon,
        String title,
        String description,
        AchievementCategory category,
        int xp,
        long target,
        ToLongFunction<AchievementStats> metric) {
}
