package com.personalizedtodo.goal;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.personalizedtodo.goal.GoalDtos.GoalRequest;
import com.personalizedtodo.goal.GoalDtos.GoalResponse;
import com.personalizedtodo.goal.GoalDtos.ValueRequest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@Tag(name = "Goals", description = "Progress bars from a start value to an end value in steps (chapters, km, kg ...)")
@RestController
@RequestMapping("/api/goals")
@RequiredArgsConstructor
public class GoalController {

    private final GoalService service;

    @Operation(summary = "List goals", description = "Each with percent done, what is remaining and how many steps are left.")
    @GetMapping
    public List<GoalResponse> list() {
        return service.list();
    }

    @Operation(summary = "Create a goal", description = "Example: start 0, step 1, end 40 for a 40-chapter book.")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GoalResponse create(@Valid @RequestBody GoalRequest request) {
        return service.create(request);
    }

    @Operation(summary = "Edit a goal")
    @PutMapping("/{id}")
    public GoalResponse update(@PathVariable Long id, @Valid @RequestBody GoalRequest request) {
        return service.update(id, request);
    }

    @Operation(summary = "Delete a goal")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @Operation(summary = "Move progress by whole steps",
            description = "steps=1 moves one step toward the end, steps=-1 one step back. Progress never leaves the start..end range.")
    @PostMapping("/{id}/advance")
    public GoalResponse advance(@PathVariable Long id, @RequestParam(defaultValue = "1") int steps) {
        return service.advance(id, steps);
    }

    @Operation(summary = "Set progress to an exact value")
    @PostMapping("/{id}/value")
    public GoalResponse setValue(@PathVariable Long id, @Valid @RequestBody ValueRequest request) {
        return service.setValue(id, request.value());
    }
}
