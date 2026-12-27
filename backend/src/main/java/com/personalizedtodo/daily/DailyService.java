package com.personalizedtodo.daily;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalizedtodo.achievement.AchievementService;
import com.personalizedtodo.common.NotFoundException;
import com.personalizedtodo.common.StreakCalculator;
import com.personalizedtodo.daily.DailyDtos.DailyRequest;
import com.personalizedtodo.daily.DailyDtos.DailyView;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DailyService {

    private final DailyRepository dailies;
    private final DailyCompletionRepository completions;
    private final AchievementService achievements;
    private final Clock clock;

    /** All dailies, with completion state evaluated for the given date (default: today). */
    @Transactional(readOnly = true)
    public List<DailyView> list(LocalDate date) {
        LocalDate day = date != null ? date : today();
        Map<Long, Set<LocalDate>> datesByDaily = new HashMap<>();
        for (DailyCompletionRepository.DailyDate p : completions.findAllDailyDates()) {
            datesByDaily.computeIfAbsent(p.getDailyId(), k -> new HashSet<>()).add(p.getCompletedOn());
        }
        return dailies.findAllByOrderByCreatedAtAsc().stream()
                .map(d -> toView(d, datesByDaily.getOrDefault(d.getId(), Set.of()), day))
                .toList();
    }

    @Transactional
    public DailyView create(DailyRequest request) {
        Daily daily = new Daily();
        daily.setCreatedAt(LocalDateTime.now(clock));
        apply(daily, request);
        dailies.save(daily);
        return toView(daily, Set.of(), today());
    }

    @Transactional
    public DailyView update(Long id, DailyRequest request) {
        Daily daily = find(id);
        apply(daily, request);
        return toView(daily, new HashSet<>(completions.findDatesByDailyId(id)), today());
    }

    @Transactional
    public void delete(Long id) {
        // completions are removed by the ON DELETE CASCADE foreign key
        dailies.delete(find(id));
    }

    /** Marks the daily done for the date, or undoes it if it was already done. */
    @Transactional
    public DailyView toggle(Long id, LocalDate date) {
        Daily daily = find(id);
        LocalDate day = date != null ? date : today();
        if (day.isAfter(today())) {
            throw new IllegalArgumentException("Cannot complete a daily in the future");
        }
        Optional<DailyCompletion> existing = completions.findByDailyIdAndCompletedOn(id, day);
        if (existing.isPresent()) {
            completions.delete(existing.get());
        } else {
            DailyCompletion completion = new DailyCompletion();
            completion.setDaily(daily);
            completion.setCompletedOn(day);
            completions.save(completion);
        }
        completions.flush();
        achievements.evaluate();
        return toView(daily, new HashSet<>(completions.findDatesByDailyId(id)), day);
    }

    // ---- internals ---------------------------------------------------------

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    private Daily find(Long id) {
        return dailies.findById(id).orElseThrow(() -> new NotFoundException("Daily", id));
    }

    private static void apply(Daily daily, DailyRequest r) {
        daily.setTitle(r.title().trim());
        daily.setDescription(r.description() == null || r.description().isBlank() ? null : r.description().trim());
        daily.setEmoji(r.emoji() == null || r.emoji().isBlank() ? null : r.emoji().trim());
        if (r.active() != null) {
            daily.setActive(r.active());
        }
    }

    private DailyView toView(Daily d, Set<LocalDate> dates, LocalDate day) {
        StreakCalculator.Result streak = StreakCalculator.compute(dates, today());
        return new DailyView(d.getId(), d.getTitle(), d.getDescription(), d.getEmoji(), d.isActive(),
                dates.contains(day), streak.current(), streak.longest(), dates.size());
    }
}
