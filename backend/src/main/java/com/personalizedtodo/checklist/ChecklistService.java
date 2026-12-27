package com.personalizedtodo.checklist;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalizedtodo.category.Category;
import com.personalizedtodo.category.CategoryDtos.CategoryRef;
import com.personalizedtodo.category.CategoryRepository;
import com.personalizedtodo.checklist.ChecklistDtos.ChecklistRequest;
import com.personalizedtodo.checklist.ChecklistDtos.ChecklistResponse;
import com.personalizedtodo.checklist.ChecklistDtos.ItemRequest;
import com.personalizedtodo.checklist.ChecklistDtos.ItemResponse;
import com.personalizedtodo.common.NotFoundException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ChecklistService {

    private final ChecklistRepository repo;
    private final CategoryRepository categories;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<ChecklistResponse> list() {
        return repo.findAllByOrderByCreatedAtAsc().stream().map(ChecklistService::toResponse).toList();
    }

    @Transactional
    public ChecklistResponse create(ChecklistRequest r) {
        Checklist c = new Checklist();
        c.setCreatedAt(LocalDateTime.now(clock));
        apply(c, r);
        return toResponse(repo.save(c));
    }

    @Transactional
    public ChecklistResponse update(Long id, ChecklistRequest r) {
        Checklist c = find(id);
        apply(c, r);
        return toResponse(c);
    }

    @Transactional
    public void delete(Long id) {
        repo.delete(find(id));
    }

    // ---- items -------------------------------------------------------------

    @Transactional
    public ChecklistResponse addItem(Long id, ItemRequest r) {
        Checklist c = find(id);
        ChecklistItem item = new ChecklistItem();
        item.setChecklist(c);
        item.setLabel(r.label().trim());
        item.setSortOrder(c.getItems().stream().mapToInt(ChecklistItem::getSortOrder).max().orElse(-1) + 1);
        c.getItems().add(item);
        repo.flush(); // assigns the new item's id before we build the response
        return toResponse(c);
    }

    @Transactional
    public ChecklistResponse renameItem(Long id, Long itemId, ItemRequest r) {
        Checklist c = find(id);
        item(c, itemId).setLabel(r.label().trim());
        return toResponse(c);
    }

    @Transactional
    public ChecklistResponse toggleItem(Long id, Long itemId) {
        Checklist c = find(id);
        ChecklistItem item = item(c, itemId);
        item.setDone(!item.isDone());
        return toResponse(c);
    }

    @Transactional
    public ChecklistResponse deleteItem(Long id, Long itemId) {
        Checklist c = find(id);
        c.getItems().remove(item(c, itemId));
        return toResponse(c);
    }

    /** Removes the ticked items, keeping the open ones. */
    @Transactional
    public ChecklistResponse clearCompleted(Long id) {
        Checklist c = find(id);
        c.getItems().removeIf(ChecklistItem::isDone);
        return toResponse(c);
    }

    /** Unticks everything so a reusable list (packing, groceries) can be used again. */
    @Transactional
    public ChecklistResponse uncheckAll(Long id) {
        Checklist c = find(id);
        c.getItems().forEach(i -> i.setDone(false));
        return toResponse(c);
    }

    // ---- internals ---------------------------------------------------------

    private Checklist find(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Checklist", id));
    }

    private static ChecklistItem item(Checklist c, Long itemId) {
        return c.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Checklist item", itemId));
    }

    private void apply(Checklist c, ChecklistRequest r) {
        c.setTitle(r.title().trim());
        c.setEmoji(r.emoji() == null || r.emoji().isBlank() ? null : r.emoji().trim());
        Category category = r.categoryId() == null ? null
                : categories.findById(r.categoryId()).orElseThrow(() -> new NotFoundException("Category", r.categoryId()));
        c.setCategory(category);
    }

    private static ChecklistResponse toResponse(Checklist c) {
        List<ItemResponse> items = c.getItems().stream()
                .map(i -> new ItemResponse(i.getId(), i.getLabel(), i.isDone()))
                .toList();
        Category cat = c.getCategory();
        CategoryRef ref = cat == null ? null : new CategoryRef(cat.getId(), cat.getName(), cat.getColor(), cat.getEmoji());
        int done = (int) items.stream().filter(ItemResponse::done).count();
        return new ChecklistResponse(c.getId(), c.getTitle(), c.getEmoji(), ref, c.getCreatedAt(),
                items.size(), done, items);
    }
}
