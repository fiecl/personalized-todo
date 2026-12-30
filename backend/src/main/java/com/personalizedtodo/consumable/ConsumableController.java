package com.personalizedtodo.consumable;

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

import com.personalizedtodo.consumable.ConsumableDtos.ConsumableRequest;
import com.personalizedtodo.consumable.ConsumableDtos.ConsumableResponse;
import com.personalizedtodo.consumable.ConsumableDtos.CycleRequest;
import com.personalizedtodo.consumable.ConsumableDtos.DateRequest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@Tag(name = "Consumables", description = "Track things you use up and rebuy: when bought, started, finished, and when to buy next")
@RestController
@RequestMapping("/api/consumables")
@RequiredArgsConstructor
public class ConsumableController {

    private final ConsumableService service;

    @Operation(summary = "List consumables",
            description = "Each with its status, estimated run-out date and buy-by date. needsBuy marks the ones to restock.")
    @GetMapping
    public List<ConsumableResponse> list() {
        return service.list();
    }

    @Operation(summary = "Create a consumable")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ConsumableResponse create(@Valid @RequestBody ConsumableRequest request) {
        return service.create(request);
    }

    @Operation(summary = "Edit a consumable")
    @PutMapping("/{id}")
    public ConsumableResponse update(@PathVariable Long id, @Valid @RequestBody ConsumableRequest request) {
        return service.update(id, request);
    }

    @Operation(summary = "Delete a consumable and its history")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @Operation(summary = "Record a purchase", description = "Adds a spare. Body {\"date\": \"YYYY-MM-DD\"} is optional (default today).")
    @PostMapping("/{id}/bought")
    public ConsumableResponse bought(@PathVariable Long id, @RequestBody(required = false) DateRequest body) {
        return service.bought(id, body == null ? null : body.date());
    }

    @Operation(summary = "Start using one", description = "Uses the oldest spare, or a new unit if none. 409 if one is already in use.")
    @PostMapping("/{id}/start")
    public ConsumableResponse start(@PathVariable Long id, @RequestBody(required = false) DateRequest body) {
        return service.start(id, body == null ? null : body.date());
    }

    @Operation(summary = "Mark the current one as used up", description = "409 if nothing is in use.")
    @PostMapping("/{id}/finish")
    public ConsumableResponse finish(@PathVariable Long id, @RequestBody(required = false) DateRequest body) {
        return service.finish(id, body == null ? null : body.date());
    }

    @Operation(summary = "Correct the dates of one unit")
    @PutMapping("/{id}/cycles/{cycleId}")
    public ConsumableResponse updateCycle(@PathVariable Long id, @PathVariable Long cycleId,
                                          @RequestBody CycleRequest request) {
        return service.updateCycle(id, cycleId, request);
    }

    @Operation(summary = "Remove one unit from the history")
    @DeleteMapping("/{id}/cycles/{cycleId}")
    public ConsumableResponse deleteCycle(@PathVariable Long id, @PathVariable Long cycleId) {
        return service.deleteCycle(id, cycleId);
    }
}
