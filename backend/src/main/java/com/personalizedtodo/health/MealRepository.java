package com.personalizedtodo.health;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MealRepository extends JpaRepository<Meal, Long> {

    List<Meal> findByMealDateOrderByCreatedAtAsc(LocalDate mealDate);

    List<Meal> findByMealDateBetween(LocalDate from, LocalDate to);
}
