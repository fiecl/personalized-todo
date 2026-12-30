package com.personalizedtodo.goal;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import org.hibernate.annotations.TenantId;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Progress from a start value to an end value in fixed steps, e.g. chapter 0 to 40 by 1. */
@Entity
@Table(name = "goal")
@Getter
@Setter
@NoArgsConstructor
public class Goal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @TenantId
    @Column(name = "user_id", updatable = false)
    private Long userId;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(length = 16)
    private String emoji;

    @Column(length = 30)
    private String unit;

    @Column(name = "start_value", nullable = false, precision = 14, scale = 2)
    private BigDecimal startValue;

    @Column(name = "step_value", nullable = false, precision = 14, scale = 2)
    private BigDecimal stepValue;

    @Column(name = "end_value", nullable = false, precision = 14, scale = 2)
    private BigDecimal endValue;

    @Column(name = "current_value", nullable = false, precision = 14, scale = 2)
    private BigDecimal currentValue;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;
}
