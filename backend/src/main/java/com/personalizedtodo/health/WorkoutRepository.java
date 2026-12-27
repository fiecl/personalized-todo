package com.personalizedtodo.health;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface WorkoutRepository extends JpaRepository<Workout, Long> {

    List<Workout> findByWorkoutDateOrderByIdAsc(LocalDate workoutDate);

    List<Workout> findByWorkoutDateBetween(LocalDate from, LocalDate to);

    @Query("select coalesce(sum(w.durationMin), 0L) from Workout w")
    long sumDurationMin();
}
