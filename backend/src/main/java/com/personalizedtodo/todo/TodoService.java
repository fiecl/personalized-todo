package com.personalizedtodo.todo;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalizedtodo.achievement.AchievementService;
import com.personalizedtodo.category.Category;
import com.personalizedtodo.category.CategoryDtos.CategoryRef;
import com.personalizedtodo.category.CategoryRepository;
import com.personalizedtodo.common.NotFoundException;
import com.personalizedtodo.todo.TodoDtos.SubtaskRequest;
import com.personalizedtodo.todo.TodoDtos.SubtaskResponse;
import com.personalizedtodo.todo.TodoDtos.TodoRequest;
import com.personalizedtodo.todo.TodoDtos.TodoResponse;
import com.personalizedtodo.todo.TodoDtos.TodoSummary;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TodoService {

    private final TodoRepository repo;
    private final CategoryRepository categories;
    private final AchievementService achievements;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<TodoResponse> list() {
        LocalDate today = LocalDate.now(clock);
        return repo.findAllByOrderByCreatedAtDesc().stream().map(t -> toResponse(t, today)).toList();
    }

    @Transactional(readOnly = true)
    public TodoResponse get(Long id) {
        return toResponse(find(id), LocalDate.now(clock));
    }

    @Transactional
    public TodoResponse create(TodoRequest request) {
        Todo todo = new Todo();
        todo.setCreatedAt(LocalDateTime.now(clock));
        apply(todo, request);
        repo.save(todo);
        achievements.evaluate();
        return toResponse(todo, LocalDate.now(clock));
    }

    @Transactional
    public TodoResponse update(Long id, TodoRequest request) {
        Todo todo = find(id);
        apply(todo, request);
        achievements.evaluate();
        return toResponse(todo, LocalDate.now(clock));
    }

    /** Flips between DONE and OPEN. */
    @Transactional
    public TodoResponse toggle(Long id) {
        Todo todo = find(id);
        setStatus(todo, todo.getStatus() == TodoStatus.DONE ? TodoStatus.OPEN : TodoStatus.DONE);
        achievements.evaluate();
        return toResponse(todo, LocalDate.now(clock));
    }

    @Transactional
    public TodoResponse toggleSubtask(Long todoId, Long subtaskId) {
        Todo todo = find(todoId);
        TodoSubtask subtask = todo.getSubtasks().stream()
                .filter(s -> s.getId().equals(subtaskId))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Subtask", subtaskId));
        subtask.setDone(!subtask.isDone());
        return toResponse(todo, LocalDate.now(clock));
    }

    @Transactional
    public void delete(Long id) {
        repo.delete(find(id));
    }

    // ---- dashboard helpers -------------------------------------------------

    @Transactional(readOnly = true)
    public TodoSummary summary() {
        LocalDate today = LocalDate.now(clock);
        List<Todo> all = repo.findAll();
        long open = 0;
        long overdue = 0;
        long dueToday = 0;
        long completedToday = 0;
        long completedTotal = 0;
        for (Todo t : all) {
            if (t.getStatus() == TodoStatus.DONE) {
                completedTotal++;
                if (t.getCompletedAt() != null && t.getCompletedAt().toLocalDate().equals(today)) {
                    completedToday++;
                }
            } else {
                open++;
                if (t.getDueDate() != null) {
                    if (t.getDueDate().isBefore(today)) {
                        overdue++;
                    } else if (t.getDueDate().equals(today)) {
                        dueToday++;
                    }
                }
            }
        }
        return new TodoSummary(open, overdue, dueToday, completedToday, completedTotal);
    }

    /** Open todos ordered by due date (undated last), then priority (highest first), then age. */
    @Transactional(readOnly = true)
    public List<TodoResponse> upcoming(int limit) {
        LocalDate today = LocalDate.now(clock);
        Comparator<Todo> order = Comparator
                .comparing(Todo::getDueDate, Comparator.nullsLast(Comparator.<LocalDate>naturalOrder()))
                .thenComparing(Comparator.comparingInt((Todo t) -> t.getPriority().ordinal()).reversed())
                .thenComparing(Todo::getCreatedAt);
        return repo.findAll().stream()
                .filter(t -> t.getStatus() != TodoStatus.DONE)
                .sorted(order)
                .limit(limit)
                .map(t -> toResponse(t, today))
                .toList();
    }

    // ---- internals ---------------------------------------------------------

    private Todo find(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Todo", id));
    }

    private void apply(Todo todo, TodoRequest r) {
        todo.setTitle(r.title().trim());
        todo.setDescription(blankToNull(r.description()));
        todo.setPriority(r.priority());
        todo.setCategory(r.categoryId() == null ? null : categories.findById(r.categoryId())
                .orElseThrow(() -> new NotFoundException("Category", r.categoryId())));
        todo.setDueDate(r.dueDate());
        setStatus(todo, r.status() != null ? r.status() : todo.getStatus());

        todo.getSubtasks().clear();
        if (r.subtasks() != null) {
            int order = 0;
            for (SubtaskRequest s : r.subtasks()) {
                TodoSubtask subtask = new TodoSubtask();
                subtask.setTodo(todo);
                subtask.setTitle(s.title().trim());
                subtask.setDone(s.done());
                subtask.setSortOrder(order++);
                todo.getSubtasks().add(subtask);
            }
        }
    }

    private void setStatus(Todo todo, TodoStatus status) {
        if (status == TodoStatus.DONE) {
            if (todo.getCompletedAt() == null) {
                todo.setCompletedAt(LocalDateTime.now(clock));
            }
        } else {
            todo.setCompletedAt(null);
        }
        todo.setStatus(status);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static CategoryRef toRef(Category c) {
        return c == null ? null : new CategoryRef(c.getId(), c.getName(), c.getColor(), c.getEmoji());
    }

    private static TodoResponse toResponse(Todo t, LocalDate today) {
        boolean overdue = t.getStatus() != TodoStatus.DONE && t.getDueDate() != null && t.getDueDate().isBefore(today);
        List<SubtaskResponse> subtasks = t.getSubtasks().stream()
                .map(s -> new SubtaskResponse(s.getId(), s.getTitle(), s.isDone()))
                .toList();
        return new TodoResponse(t.getId(), t.getTitle(), t.getDescription(), t.getPriority(), t.getStatus(),
                toRef(t.getCategory()), t.getDueDate(), t.getCreatedAt(), t.getCompletedAt(), overdue, subtasks);
    }
}
