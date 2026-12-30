package com.personalizedtodo.consumable;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * One unit of a consumable. No start date yet means it is bought and waiting ("spare");
 * a start date without an end date means it is being used now; both means it is used up.
 */
@Entity
@Table(name = "consumable_cycle")
@Getter
@Setter
@NoArgsConstructor
public class ConsumableCycle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "consumable_id", nullable = false)
    private Consumable consumable;

    @Column(name = "bought_on")
    private LocalDate boughtOn;

    @Column(name = "started_on")
    private LocalDate startedOn;

    @Column(name = "ended_on")
    private LocalDate endedOn;

    public boolean isSpare() {
        return startedOn == null;
    }

    public boolean isOpen() {
        return startedOn != null && endedOn == null;
    }

    public boolean isFinished() {
        return startedOn != null && endedOn != null;
    }
}
