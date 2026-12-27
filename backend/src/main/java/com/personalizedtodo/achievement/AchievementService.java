package com.personalizedtodo.achievement;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalizedtodo.achievement.AchievementDtos.AchievementView;
import com.personalizedtodo.achievement.AchievementDtos.LevelInfo;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AchievementService {

    private final UnlockedAchievementRepository unlocked;
    private final AchievementStatsService statsService;
    private final Clock clock;

    /**
     * Unlocks every achievement whose target has been reached. Safe to call any time; the other
     * services call it after each change that could move a number (completing a todo, logging...).
     */
    @Transactional
    public void evaluate() {
        AchievementStats stats = statsService.compute();
        Set<String> have = unlocked.findAll().stream()
                .map(UnlockedAchievement::getCode)
                .collect(Collectors.toSet());
        LocalDateTime now = LocalDateTime.now(clock);
        for (AchievementDefinition def : AchievementCatalog.ALL) {
            if (!have.contains(def.code()) && def.metric().applyAsLong(stats) >= def.target()) {
                UnlockedAchievement entry = new UnlockedAchievement();
                entry.setCode(def.code());
                entry.setUnlockedAt(now);
                entry.setSeen(false);
                unlocked.save(entry);
            }
        }
    }

    @Transactional
    public List<AchievementView> list() {
        return views(statsService.compute(), unlockedByCode());
    }

    /** Achievements unlocked but not yet announced in the UI. */
    @Transactional
    public List<AchievementView> unseen() {
        return list().stream().filter(v -> v.unlocked() && !v.seen()).toList();
    }

    @Transactional
    public List<AchievementView> recent(int limit) {
        return list().stream()
                .filter(AchievementView::unlocked)
                .sorted(Comparator.comparing(AchievementView::unlockedAt).reversed())
                .limit(limit)
                .toList();
    }

    @Transactional
    public void markSeen(List<String> codes) {
        if (codes == null || codes.isEmpty()) {
            return;
        }
        for (UnlockedAchievement entry : unlocked.findByCodeIn(codes)) {
            entry.setSeen(true);
        }
    }

    @Transactional
    public LevelInfo level() {
        AchievementStats s = statsService.compute();
        Map<String, UnlockedAchievement> have = unlockedByCode();

        long achievementXp = AchievementCatalog.ALL.stream()
                .filter(d -> have.containsKey(d.code()))
                .mapToLong(AchievementDefinition::xp)
                .sum();
        long activityXp = s.todosCompleted() * 10
                + s.highPriorityCompleted() * 10
                + s.dailyCompletions() * 5
                + s.habitDaysCompleted() * 5
                + s.healthLogs() * 3
                + s.mealsLogged()
                + s.workoutsLogged() * 8;
        long xp = achievementXp + activityXp;

        int level = (int) Math.floor(Math.sqrt(xp / 100.0)) + 1;
        long floor = 100L * (level - 1) * (level - 1);
        long ceiling = 100L * level * level;
        return new LevelInfo(xp, level, xp - floor, ceiling - floor, have.size(), AchievementCatalog.ALL.size());
    }

    // ---- internals ---------------------------------------------------------

    private Map<String, UnlockedAchievement> unlockedByCode() {
        Map<String, UnlockedAchievement> map = new HashMap<>();
        for (UnlockedAchievement u : unlocked.findAll()) {
            map.put(u.getCode(), u);
        }
        return map;
    }

    private static List<AchievementView> views(AchievementStats stats, Map<String, UnlockedAchievement> have) {
        return AchievementCatalog.ALL.stream().map(def -> {
            UnlockedAchievement u = have.get(def.code());
            long progress = Math.min(def.metric().applyAsLong(stats), def.target());
            return new AchievementView(def.code(), def.icon(), def.title(), def.description(), def.category(),
                    def.xp(), def.target(), progress, u != null, u == null ? null : u.getUnlockedAt(),
                    u != null && u.isSeen());
        }).toList();
    }
}
