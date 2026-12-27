package com.personalizedtodo.daily;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DailyCompletionRepository extends JpaRepository<DailyCompletion, Long> {

    interface DailyDate {
        Long getDailyId();

        LocalDate getCompletedOn();
    }

    Optional<DailyCompletion> findByDailyIdAndCompletedOn(Long dailyId, LocalDate completedOn);

    @Query("select c.completedOn from DailyCompletion c where c.daily.id = :dailyId")
    List<LocalDate> findDatesByDailyId(@Param("dailyId") Long dailyId);

    @Query("select c.daily.id as dailyId, c.completedOn as completedOn from DailyCompletion c")
    List<DailyDate> findAllDailyDates();
}
