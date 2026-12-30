package com.personalizedtodo.consumable;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.TenantId;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Something you buy, use up and buy again: soap, shampoo, rice. */
@Entity
@Table(name = "consumable")
@Getter
@Setter
@NoArgsConstructor
public class Consumable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @TenantId
    @Column(name = "user_id", updatable = false)
    private Long userId;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 16)
    private String emoji;

    @Column(length = 300)
    private String note;

    /** Your own guess of how long one lasts; used until real history exists. */
    @Column(name = "expected_days")
    private Integer expectedDays;

    /** Warn this many days before the estimated run-out date. */
    @Column(name = "lead_days", nullable = false)
    private int leadDays = 3;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @OneToMany(mappedBy = "consumable", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    @BatchSize(size = 100)
    private List<ConsumableCycle> cycles = new ArrayList<>();
}
