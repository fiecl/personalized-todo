package com.personalizedtodo.checklist;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.personalizedtodo.checklist.ChecklistDtos.ChecklistRequest;
import com.personalizedtodo.checklist.ChecklistDtos.ChecklistResponse;
import com.personalizedtodo.checklist.ChecklistDtos.ItemRequest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@Tag(name = "Checklists", description = "Custom checklist cards with your own items, filed under categories")
@RestController
@RequestMapping("/api/checklists")
@RequiredArgsConstructor
public class ChecklistController {

    private final ChecklistService service;

    @Operation(summary = "List checklists", description = "Oldest first, each with its items and progress.")
    @GetMapping
    public List<ChecklistResponse> list() {
        return service.list();
    }

    @Operation(summary = "Create a checklist")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ChecklistResponse create(@Valid @RequestBody ChecklistRequest request) {
        return service.create(request);
    }

    @Operation(summary = "Edit a checklist's title, emoji or category")
    @PutMapping("/{id}")
    public ChecklistResponse update(@PathVariable Long id, @Valid @RequestBody ChecklistRequest request) {
        return service.update(id, request);
    }

    @Operation(summary = "Delete a checklist and all its items")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @Operation(summary = "Add an item")
    @PostMapping("/{id}/items")
    @ResponseStatus(HttpStatus.CREATED)
    public ChecklistResponse addItem(@PathVariable Long id, @Valid @RequestBody ItemRequest request) {
        return service.addItem(id, request);
    }

    @Operation(summary = "Rename an item")
    @PutMapping("/{id}/items/{itemId}")
    public ChecklistResponse renameItem(@PathVariable Long id, @PathVariable Long itemId,
                                        @Valid @RequestBody ItemRequest request) {
        return service.renameItem(id, itemId, request);
    }

    @Operation(summary = "Tick or untick an item")
    @PostMapping("/{id}/items/{itemId}/toggle")
    public ChecklistResponse toggleItem(@PathVariable Long id, @PathVariable Long itemId) {
        return service.toggleItem(id, itemId);
    }

    @Operation(summary = "Delete an item")
    @DeleteMapping("/{id}/items/{itemId}")
    public ChecklistResponse deleteItem(@PathVariable Long id, @PathVariable Long itemId) {
        return service.deleteItem(id, itemId);
    }

    @Operation(summary = "Remove all ticked items")
    @PostMapping("/{id}/clear-completed")
    public ChecklistResponse clearCompleted(@PathVariable Long id) {
        return service.clearCompleted(id);
    }

    @Operation(summary = "Untick every item", description = "Handy for reusable lists such as packing or groceries.")
    @PostMapping("/{id}/uncheck-all")
    public ChecklistResponse uncheckAll(@PathVariable Long id) {
        return service.uncheckAll(id);
    }
}
