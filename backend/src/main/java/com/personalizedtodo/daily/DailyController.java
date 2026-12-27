package com.personalizedtodo.daily;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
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

import com.personalizedtodo.daily.DailyDtos.DailyRequest;
import com.personalizedtodo.daily.DailyDtos.DailyView;

import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@Tag(name = "Dailies", description = "Tasks that reset every day")
@RestController
@RequestMapping("/api/dailies")
@RequiredArgsConstructor
public class DailyController {

    private final DailyService service;

    @GetMapping
    public List<DailyView> list(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.list(date);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DailyView create(@Valid @RequestBody DailyRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public DailyView update(@PathVariable Long id, @Valid @RequestBody DailyRequest request) {
        return service.update(id, request);
    }

    @PostMapping("/{id}/toggle")
    public DailyView toggle(
            @PathVariable Long id,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.toggle(id, date);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
