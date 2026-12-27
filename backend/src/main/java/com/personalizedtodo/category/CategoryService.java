package com.personalizedtodo.category;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalizedtodo.category.CategoryDtos.CategoryRequest;
import com.personalizedtodo.category.CategoryDtos.CategoryResponse;
import com.personalizedtodo.common.HttpException;
import com.personalizedtodo.common.NotFoundException;
import com.personalizedtodo.todo.TodoRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private record Seed(String name, String color, String emoji) {
    }

    private static final List<Seed> DEFAULTS = List.of(
            new Seed("Work", "#6366f1", "💼"),
            new Seed("Personal", "#ec4899", "🏠"),
            new Seed("Health", "#10b981", "💪"),
            new Seed("Study", "#f59e0b", "📚"),
            new Seed("Errands", "#06b6d4", "🛒"));

    private final CategoryRepository repo;
    private final TodoRepository todos;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<CategoryResponse> list() {
        Map<Long, Long> counts = new HashMap<>();
        for (TodoRepository.CategoryCount c : todos.countByCategory()) {
            counts.put(c.getCategoryId(), c.getTotal());
        }
        return repo.findAll().stream()
                .sorted(Comparator.comparing(c -> c.getName().toLowerCase()))
                .map(c -> toResponse(c, counts.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    @Transactional
    public CategoryResponse create(CategoryRequest r) {
        String name = r.name().trim();
        ensureNameFree(name, null);
        Category c = new Category();
        c.setCreatedAt(LocalDateTime.now(clock));
        apply(c, r, name);
        return toResponse(repo.save(c), 0);
    }

    @Transactional
    public CategoryResponse update(Long id, CategoryRequest r) {
        Category c = find(id);
        String name = r.name().trim();
        ensureNameFree(name, id);
        apply(c, r, name);
        long count = todos.countByCategory().stream()
                .filter(x -> id.equals(x.getCategoryId()))
                .mapToLong(TodoRepository.CategoryCount::getTotal)
                .sum();
        return toResponse(c, count);
    }

    /** Todos in the category are kept; they just become uncategorised (ON DELETE SET NULL). */
    @Transactional
    public void delete(Long id) {
        repo.delete(find(id));
    }

    /** Gives a brand-new account a starter set to rename, recolour or delete. */
    @Transactional
    public void seedDefaultsIfEmpty() {
        if (repo.count() > 0) {
            return;
        }
        LocalDateTime now = LocalDateTime.now(clock);
        for (Seed s : DEFAULTS) {
            Category c = new Category();
            c.setName(s.name());
            c.setColor(s.color());
            c.setEmoji(s.emoji());
            c.setCreatedAt(now);
            repo.save(c);
        }
    }

    // ---- internals ---------------------------------------------------------

    private Category find(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Category", id));
    }

    private void ensureNameFree(String name, Long selfId) {
        repo.findByNameIgnoreCase(name).ifPresent(existing -> {
            if (!existing.getId().equals(selfId)) {
                throw new HttpException(HttpStatus.CONFLICT, "You already have a category called \"" + existing.getName() + "\"");
            }
        });
    }

    private static void apply(Category c, CategoryRequest r, String name) {
        c.setName(name);
        c.setColor(r.color().toLowerCase());
        c.setEmoji(r.emoji() == null || r.emoji().isBlank() ? null : r.emoji().trim());
    }

    private static CategoryResponse toResponse(Category c, long todoCount) {
        return new CategoryResponse(c.getId(), c.getName(), c.getColor(), c.getEmoji(), todoCount);
    }
}
