package com.personalizedtodo.health;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalizedtodo.achievement.AchievementService;
import com.personalizedtodo.common.NotFoundException;
import com.personalizedtodo.health.HealthDtos.DayTotals;
import com.personalizedtodo.health.HealthDtos.HealthDayResponse;
import com.personalizedtodo.health.HealthDtos.HealthLogRequest;
import com.personalizedtodo.health.HealthDtos.HealthLogResponse;
import com.personalizedtodo.health.HealthDtos.HealthTrendPoint;
import com.personalizedtodo.health.HealthDtos.MealRequest;
import com.personalizedtodo.health.HealthDtos.MealResponse;
import com.personalizedtodo.health.HealthDtos.WorkoutRequest;
import com.personalizedtodo.health.HealthDtos.WorkoutResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class HealthService {

    private static final int MAX_TREND_DAYS = 366;

    private final HealthLogRepository logs;
    private final MealRepository meals;
    private final WorkoutRepository workouts;
    private final AchievementService achievements;
    private final Clock clock;

    // ---- a single day ------------------------------------------------------

    @Transactional(readOnly = true)
    public HealthDayResponse day(LocalDate date) {
        LocalDate day = date != null ? date : today();
        HealthLogResponse log = logs.findByLogDate(day)
                .map(this::logDto)
                .orElseGet(() -> new HealthLogResponse(day, null, null, null, null, null, null));
        List<Meal> dayMeals = meals.findByMealDateOrderByCreatedAtAsc(day);
        List<Workout> dayWorkouts = workouts.findByWorkoutDateOrderByIdAsc(day);
        return new HealthDayResponse(day, log,
                dayMeals.stream().map(this::mealDto).toList(),
                dayWorkouts.stream().map(this::workoutDto).toList(),
                totals(dayMeals, dayWorkouts));
    }

    /** Creates or replaces the numbers logged for a day. */
    @Transactional
    public HealthLogResponse saveLog(LocalDate date, HealthLogRequest r) {
        requireNotFuture(date);
        HealthLog log = logs.findByLogDate(date).orElseGet(() -> {
            HealthLog created = new HealthLog();
            created.setLogDate(date);
            return created;
        });
        log.setSteps(r.steps());
        log.setWaterMl(r.waterMl());
        log.setSleepHours(r.sleepHours());
        log.setWeightKg(r.weightKg());
        log.setMood(r.mood());
        log.setNotes(r.notes() == null || r.notes().isBlank() ? null : r.notes().trim());
        logs.save(log);
        achievements.evaluate();
        return logDto(log);
    }

    // ---- meals -------------------------------------------------------------

    @Transactional
    public MealResponse addMeal(MealRequest r) {
        requireNotFuture(r.date());
        Meal meal = new Meal();
        meal.setMealDate(r.date());
        meal.setMealType(r.mealType());
        meal.setName(r.name().trim());
        meal.setCalories(r.calories());
        meal.setProteinG(r.proteinG());
        meal.setCarbsG(r.carbsG());
        meal.setFatG(r.fatG());
        meal.setCreatedAt(LocalDateTime.now(clock));
        meals.save(meal);
        achievements.evaluate();
        return mealDto(meal);
    }

    @Transactional
    public void deleteMeal(Long id) {
        meals.delete(meals.findById(id).orElseThrow(() -> new NotFoundException("Meal", id)));
    }

    // ---- workouts ----------------------------------------------------------

    @Transactional
    public WorkoutResponse addWorkout(WorkoutRequest r) {
        requireNotFuture(r.date());
        Workout workout = new Workout();
        workout.setWorkoutDate(r.date());
        workout.setType(r.type().trim());
        workout.setDurationMin(r.durationMin());
        workout.setCaloriesBurned(r.caloriesBurned());
        workout.setNotes(r.notes() == null || r.notes().isBlank() ? null : r.notes().trim());
        workouts.save(workout);
        achievements.evaluate();
        return workoutDto(workout);
    }

    @Transactional
    public void deleteWorkout(Long id) {
        workouts.delete(workouts.findById(id).orElseThrow(() -> new NotFoundException("Workout", id)));
    }

    // ---- trends ------------------------------------------------------------

    /** One point per calendar day in [from, to] (days with no data have null/zero values). */
    @Transactional(readOnly = true)
    public List<HealthTrendPoint> trends(LocalDate from, LocalDate to) {
        LocalDate end = to != null ? to : today();
        LocalDate start = from != null ? from : end.minusDays(6);
        if (start.isAfter(end)) {
            throw new IllegalArgumentException("'from' must not be after 'to'");
        }
        if (ChronoUnit.DAYS.between(start, end) >= MAX_TREND_DAYS) {
            throw new IllegalArgumentException("Range too large (max " + MAX_TREND_DAYS + " days)");
        }

        Map<LocalDate, HealthLog> logByDate = new HashMap<>();
        for (HealthLog l : logs.findByLogDateBetweenOrderByLogDate(start, end)) {
            logByDate.put(l.getLogDate(), l);
        }
        Map<LocalDate, List<Meal>> mealsByDate = new HashMap<>();
        for (Meal m : meals.findByMealDateBetween(start, end)) {
            mealsByDate.computeIfAbsent(m.getMealDate(), k -> new ArrayList<>()).add(m);
        }
        Map<LocalDate, List<Workout>> workoutsByDate = new HashMap<>();
        for (Workout w : workouts.findByWorkoutDateBetween(start, end)) {
            workoutsByDate.computeIfAbsent(w.getWorkoutDate(), k -> new ArrayList<>()).add(w);
        }

        List<HealthTrendPoint> points = new ArrayList<>();
        for (LocalDate d = start; !d.isAfter(end); d = d.plusDays(1)) {
            HealthLog log = logByDate.get(d);
            DayTotals t = totals(mealsByDate.getOrDefault(d, List.of()), workoutsByDate.getOrDefault(d, List.of()));
            points.add(new HealthTrendPoint(d,
                    log == null ? null : log.getSteps(),
                    log == null ? null : log.getWaterMl(),
                    log == null ? null : log.getSleepHours(),
                    log == null ? null : log.getWeightKg(),
                    log == null ? null : log.getMood(),
                    t.caloriesIn(), t.caloriesBurned(), t.workoutMinutes()));
        }
        return points;
    }

    // ---- internals ---------------------------------------------------------

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    private void requireNotFuture(LocalDate date) {
        if (date.isAfter(today())) {
            throw new IllegalArgumentException("Date cannot be in the future");
        }
    }

    private DayTotals totals(List<Meal> dayMeals, List<Workout> dayWorkouts) {
        int calories = 0;
        int protein = 0;
        int carbs = 0;
        int fat = 0;
        for (Meal m : dayMeals) {
            calories += m.getCalories();
            protein += orZero(m.getProteinG());
            carbs += orZero(m.getCarbsG());
            fat += orZero(m.getFatG());
        }
        int minutes = 0;
        int burned = 0;
        for (Workout w : dayWorkouts) {
            minutes += w.getDurationMin();
            burned += orZero(w.getCaloriesBurned());
        }
        return new DayTotals(calories, protein, carbs, fat, minutes, burned);
    }

    private static int orZero(Integer value) {
        return value == null ? 0 : value;
    }

    private HealthLogResponse logDto(HealthLog l) {
        return new HealthLogResponse(l.getLogDate(), l.getSteps(), l.getWaterMl(), l.getSleepHours(),
                l.getWeightKg(), l.getMood(), l.getNotes());
    }

    private MealResponse mealDto(Meal m) {
        return new MealResponse(m.getId(), m.getMealDate(), m.getMealType(), m.getName(), m.getCalories(),
                m.getProteinG(), m.getCarbsG(), m.getFatG());
    }

    private WorkoutResponse workoutDto(Workout w) {
        return new WorkoutResponse(w.getId(), w.getWorkoutDate(), w.getType(), w.getDurationMin(),
                w.getCaloriesBurned(), w.getNotes());
    }
}
