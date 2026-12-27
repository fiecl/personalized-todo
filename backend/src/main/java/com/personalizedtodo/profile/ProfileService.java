package com.personalizedtodo.profile;

import java.math.BigDecimal;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalizedtodo.auth.CurrentUser;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final ProfileRepository repo;

    /** One profile per account; its id is the account's id. Created at registration, or lazily if missing. */
    @Transactional
    public UserProfile entity() {
        long id = CurrentUser.id();
        return repo.findById(id).orElseGet(() -> repo.save(defaults(id, "Friend")));
    }

    /**
     * Called once at registration. The first account inherits the row the original single-user
     * install was seeded with (id 1), keeping its goals but taking the new account's name.
     */
    @Transactional
    public void createFor(long userId, String displayName) {
        UserProfile p = repo.findById(userId).orElseGet(() -> defaults(userId, displayName));
        p.setDisplayName(displayName);
        repo.save(p);
    }

    @Transactional
    public ProfileDto get() {
        return toDto(entity());
    }

    @Transactional
    public ProfileDto update(ProfileDto dto) {
        UserProfile p = entity();
        p.setDisplayName(dto.displayName().trim());
        p.setStepGoal(dto.stepGoal());
        p.setWaterGoalMl(dto.waterGoalMl());
        p.setSleepGoalHours(dto.sleepGoalHours());
        p.setCalorieGoal(dto.calorieGoal());
        p.setProteinGoalG(dto.proteinGoalG());
        p.setTargetWeightKg(dto.targetWeightKg());
        return toDto(repo.save(p));
    }

    private static UserProfile defaults(long id, String name) {
        UserProfile p = new UserProfile();
        p.setId(id);
        p.setDisplayName(name);
        p.setStepGoal(10000);
        p.setWaterGoalMl(2500);
        p.setSleepGoalHours(new BigDecimal("8.0"));
        p.setCalorieGoal(2000);
        p.setProteinGoalG(100);
        return p;
    }

    private static ProfileDto toDto(UserProfile p) {
        return new ProfileDto(p.getDisplayName(), p.getStepGoal(), p.getWaterGoalMl(), p.getSleepGoalHours(),
                p.getCalorieGoal(), p.getProteinGoalG(), p.getTargetWeightKg());
    }
}
