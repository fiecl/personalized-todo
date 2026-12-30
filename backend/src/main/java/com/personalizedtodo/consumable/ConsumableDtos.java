package com.personalizedtodo.consumable;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class ConsumableDtos {

    private ConsumableDtos() {
    }

    public record ConsumableRequest(
            @NotBlank @Size(max = 120) String name,
            @Size(max = 16) String emoji,
            @Size(max = 300) String note,
            /** Optional guess of how many days one lasts. */
            @Min(1) @Max(3650) Integer expectedDays,
            /** Days of warning before it runs out (default 3). */
            @Min(0) @Max(120) Integer leadDays) {
    }

    /** Body for bought / start / finish; a missing date means today. */
    public record DateRequest(LocalDate date) {
    }

    public record CycleRequest(LocalDate boughtOn, LocalDate startedOn, LocalDate endedOn) {
    }

    public record CycleView(Long id, LocalDate boughtOn, LocalDate startedOn, LocalDate endedOn, String state,
                            /** Days it lasted (finished) or has lasted so far (in use); null for spares. */
                            Integer days) {
    }

    public record ConsumableResponse(
            Long id,
            String name,
            String emoji,
            String note,
            Integer expectedDays,
            int leadDays,
            /** NEW, IN_USE, DUE_SOON, OVERDUE, READY (a spare is waiting) or OUT. */
            String status,
            /** True when it is (nearly) gone and no spare is waiting: time to buy. */
            boolean needsBuy,
            int spares,
            /** Average days a finished one lasted (last 5), or null with no history. */
            Integer avgDays,
            /** The estimate actually used: avgDays, else your expectedDays, else null. */
            Integer estimateDays,
            int finishedCount,
            Integer daysInUse,
            Integer daysLeft,
            LocalDate expectedEnd,
            LocalDate buyBy,
            /** 0 to 100 through the estimated life of the current one. */
            Integer progressPercent,
            CycleView current,
            /** Newest first. */
            List<CycleView> cycles) {
    }
}
