package com.personalizedtodo.achievement;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface UnlockedAchievementRepository extends JpaRepository<UnlockedAchievement, Long> {

    List<UnlockedAchievement> findByCodeIn(Collection<String> codes);
}
