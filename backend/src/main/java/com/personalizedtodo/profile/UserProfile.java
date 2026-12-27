package com.personalizedtodo.profile;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** One row per account (id = the user's id) holding the display name and personal health goals. */
@Entity
@Table(name = "user_profile")
@Getter
@Setter
@NoArgsConstructor
public class UserProfile {

    @Id
    private Long id;

    @Column(name = "display_name", nullable = false, length = 80)
    private String displayName;

    @Column(name = "step_goal", nullable = false)
    private int stepGoal;

    @Column(name = "water_goal_ml", nullable = false)
    private int waterGoalMl;

    @Column(name = "sleep_goal_hours", nullable = false, precision = 4, scale = 1)
    private BigDecimal sleepGoalHours;

    @Column(name = "calorie_goal", nullable = false)
    private int calorieGoal;

    @Column(name = "protein_goal_g", nullable = false)
    private int proteinGoalG;

    @Column(name = "target_weight_kg", precision = 5, scale = 1)
    private BigDecimal targetWeightKg;
}
