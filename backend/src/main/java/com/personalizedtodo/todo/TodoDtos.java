package com.personalizedtodo.todo;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.personalizedtodo.category.CategoryDtos.CategoryRef;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class TodoDtos {

    private TodoDtos() {
    }

    public record SubtaskRequest(
            Long id,
            @NotBlank @Size(max = 200) String title,
            boolean done) {
    }

    public record TodoRequest(
            @NotBlank @Size(max = 200) String title,
            @Size(max = 2000) String description,
            @NotNull TodoPriority priority,
            TodoStatus status,
            Long categoryId,
            LocalDate dueDate,
            @Valid List<SubtaskRequest> subtasks) {
    }

    public record SubtaskResponse(Long id, String title, boolean done) {
    }

    public record TodoResponse(
            Long id,
            String title,
            String description,
            TodoPriority priority,
            TodoStatus status,
            CategoryRef category,
            LocalDate dueDate,
            LocalDateTime createdAt,
            LocalDateTime completedAt,
            boolean overdue,
            List<SubtaskResponse> subtasks) {
    }

    public record TodoSummary(long open, long overdue, long dueToday, long completedToday, long completedTotal) {
    }
}
