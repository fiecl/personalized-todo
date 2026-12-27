package com.personalizedtodo.health;

import org.hibernate.annotations.TenantId;
import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** One row per day with the manually entered numbers (steps, water, sleep, weight, mood). */
@Entity
@Table(name = "health_log")
@Getter
@Setter
@NoArgsConstructor
public class HealthLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @TenantId
    @Column(name = "user_id", updatable = false)
    private Long userId;

    @Column(name = "log_date", nullable = false, unique = true)
    private LocalDate logDate;

    private Integer steps;

    @Column(name = "water_ml")
    private Integer waterMl;

    @Column(name = "sleep_hours", precision = 4, scale = 1)
    private BigDecimal sleepHours;

    @Column(name = "weight_kg", precision = 5, scale = 1)
    private BigDecimal weightKg;

    /** 1 (awful) .. 5 (great) */
    private Integer mood;

    @Column(length = 2000)
    private String notes;
}
