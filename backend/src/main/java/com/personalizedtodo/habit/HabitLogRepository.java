package com.personalizedtodo.habit;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface HabitLogRepository extends JpaRepository<HabitLog, Long> {

    interface HabitDayAmount {
        Long getHabitId();

        LocalDate getLogDate();

        Integer getAmount();
    }

    Optional<HabitLog> findByHabitIdAndLogDate(Long habitId, LocalDate logDate);

    @Query("select l.habit.id as habitId, l.logDate as logDate, l.amount as amount "
            + "from HabitLog l where l.habit.id = :habitId")
    List<HabitDayAmount> findByHabit(@Param("habitId") Long habitId);

    @Query("select l.habit.id as habitId, l.logDate as logDate, l.amount as amount from HabitLog l")
    List<HabitDayAmount> findAllDayAmounts();
}
