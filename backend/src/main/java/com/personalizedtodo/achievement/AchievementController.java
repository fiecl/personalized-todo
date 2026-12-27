package com.personalizedtodo.achievement;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.personalizedtodo.achievement.AchievementDtos.AchievementView;
import com.personalizedtodo.achievement.AchievementDtos.LevelInfo;
import com.personalizedtodo.achievement.AchievementDtos.SeenRequest;

import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@Tag(name = "Achievements", description = "Milestones, XP and level")
@RestController
@RequestMapping("/api/achievements")
@RequiredArgsConstructor
public class AchievementController {

    private final AchievementService service;

    @GetMapping
    public List<AchievementView> list() {
        return service.list();
    }

    @GetMapping("/unseen")
    public List<AchievementView> unseen() {
        return service.unseen();
    }

    @GetMapping("/level")
    public LevelInfo level() {
        return service.level();
    }

    @PostMapping("/seen")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markSeen(@RequestBody SeenRequest request) {
        service.markSeen(request.codes());
    }
}
