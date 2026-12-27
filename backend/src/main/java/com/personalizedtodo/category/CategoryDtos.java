package com.personalizedtodo.category;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class CategoryDtos {

    private CategoryDtos() {
    }

    public record CategoryRequest(
            @NotBlank @Size(max = 60) String name,
            @NotBlank @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "must be a hex colour like #6366f1") String color,
            @Size(max = 16) String emoji) {
    }

    public record CategoryResponse(Long id, String name, String color, String emoji, long todoCount) {
    }

    /** The slim form embedded in a todo. */
    public record CategoryRef(Long id, String name, String color, String emoji) {
    }
}
