package com.personalizedtodo.habit;

import org.hibernate.annotations.TenantId;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A trackable habit. A day counts as "done" when the logged amount reaches {@code targetPerDay}. */
@Entity
@Table(name = "habit")
@Getter
@Setter
@NoArgsConstructor
public class Habit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @TenantId
    @Column(name = "user_id", updatable = false)
    private Long userId;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 1000)
    private String description;

    @Column(length = 16)
    private String emoji;

    @Column(length = 16)
    private String color;

    @Column(name = "target_per_day", nullable = false)
    private int targetPerDay = 1;

    @Column(length = 40)
    private String unit;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
