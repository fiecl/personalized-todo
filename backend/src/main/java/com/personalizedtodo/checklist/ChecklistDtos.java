package com.personalizedtodo.checklist;

import java.time.LocalDateTime;
import java.util.List;

import com.personalizedtodo.category.CategoryDtos.CategoryRef;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class ChecklistDtos {

    private ChecklistDtos() {
    }

    public record ChecklistRequest(
            @NotBlank @Size(max = 120) String title,
            @Size(max = 16) String emoji,
            Long categoryId) {
    }

    public record ItemRequest(@NotBlank @Size(max = 200) String label) {
    }

    public record ItemResponse(Long id, String label, boolean done) {
    }

    public record ChecklistResponse(
            Long id,
            String title,
            String emoji,
            CategoryRef category,
            LocalDateTime createdAt,
            int itemCount,
            int doneCount,
            List<ItemResponse> items) {
    }
}
