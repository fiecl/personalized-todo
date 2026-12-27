package com.personalizedtodo.health;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface HealthLogRepository extends JpaRepository<HealthLog, Long> {

    Optional<HealthLog> findByLogDate(LocalDate logDate);

    List<HealthLog> findByLogDateBetweenOrderByLogDate(LocalDate from, LocalDate to);

    long countByStepsGreaterThanEqual(Integer steps);

    long countByWaterMlGreaterThanEqual(Integer waterMl);

    @Query("select coalesce(sum(h.steps), 0L) from HealthLog h")
    long sumSteps();
}
