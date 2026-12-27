package com.personalizedtodo.achievement;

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

@Entity
@Table(name = "unlocked_achievement")
@Getter
@Setter
@NoArgsConstructor
public class UnlockedAchievement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @TenantId
    @Column(name = "user_id", updatable = false)
    private Long userId;

    @Column(nullable = false, unique = true, length = 60)
    private String code;

    @Column(name = "unlocked_at", nullable = false)
    private LocalDateTime unlockedAt;

    /** False until the UI has shown the "achievement unlocked" toast. */
    @Column(nullable = false)
    private boolean seen;
}
