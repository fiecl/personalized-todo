package com.personalizedtodo.calendar;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CalendarEventRepository extends JpaRepository<CalendarEvent, Long> {

    /**
     * Candidates for a window: one-off events that overlap it, plus every repeating event that
     * has begun by the end of the window (the service decides which occurrences actually land in it).
     */
    @Query("select e from CalendarEvent e where e.startAt < :hi "
            + "and (e.recurrence <> :none or e.endAt >= :lo) order by e.startAt")
    List<CalendarEvent> findCandidates(@Param("lo") LocalDateTime lo,
                                       @Param("hi") LocalDateTime hi,
                                       @Param("none") Recurrence none);
}
