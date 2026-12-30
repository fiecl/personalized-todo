package com.personalizedtodo.goal;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.personalizedtodo.common.HttpException;
import com.personalizedtodo.common.NotFoundException;
import com.personalizedtodo.goal.GoalDtos.GoalRequest;
import com.personalizedtodo.goal.GoalDtos.GoalResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class GoalService {

    private final GoalRepository repo;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<GoalResponse> list() {
        return repo.findAllByOrderByCreatedAtAsc().stream().map(GoalService::toResponse).toList();
    }

    @Transactional
    public GoalResponse create(GoalRequest r) {
        Goal g = new Goal();
        g.setCreatedAt(LocalDateTime.now(clock));
        apply(g, r);
        return toResponse(repo.save(g));
    }

    @Transactional
    public GoalResponse update(Long id, GoalRequest r) {
        Goal g = find(id);
        apply(g, r);
        return toResponse(g);
    }

    @Transactional
    public void delete(Long id) {
        repo.delete(find(id));
    }

    /** Moves progress by whole steps: +1 is one step toward the end, -1 one step back. */
    @Transactional
    public GoalResponse advance(Long id, int steps) {
        Goal g = find(id);
        setCurrent(g, g.getCurrentValue().add(g.getStepValue().multiply(BigDecimal.valueOf(steps))));
        return toResponse(g);
    }

    /** Jumps straight to a value, e.g. "I'm on chapter 17". */
    @Transactional
    public GoalResponse setValue(Long id, BigDecimal value) {
        Goal g = find(id);
        setCurrent(g, value);
        return toResponse(g);
    }

    // ---- internals ---------------------------------------------------------

    private Goal find(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Goal", id));
    }

    private void apply(Goal g, GoalRequest r) {
        if (r.startValue().compareTo(r.endValue()) == 0) {
            throw new HttpException(HttpStatus.BAD_REQUEST, "The end value must be different from the start value");
        }
        g.setTitle(r.title().trim());
        g.setEmoji(blankToNull(r.emoji()));
        g.setUnit(blankToNull(r.unit()));
        g.setStartValue(r.startValue());
        g.setStepValue(r.stepValue());
        g.setEndValue(r.endValue());
        setCurrent(g, r.currentValue() != null ? r.currentValue()
                : g.getCurrentValue() != null ? g.getCurrentValue() : r.startValue());
    }

    /** Keeps progress between start and end (either way round) and tracks completion. */
    private void setCurrent(Goal g, BigDecimal value) {
        BigDecimal lo = g.getStartValue().min(g.getEndValue());
        BigDecimal hi = g.getStartValue().max(g.getEndValue());
        BigDecimal clamped = value.max(lo).min(hi).setScale(2, RoundingMode.HALF_UP);
        g.setCurrentValue(clamped);
        boolean done = clamped.compareTo(g.getEndValue()) == 0;
        if (done && g.getCompletedAt() == null) {
            g.setCompletedAt(LocalDateTime.now(clock));
        } else if (!done) {
            g.setCompletedAt(null);
        }
    }

    private static GoalResponse toResponse(Goal g) {
        BigDecimal total = g.getEndValue().subtract(g.getStartValue());
        BigDecimal done = g.getCurrentValue().subtract(g.getStartValue());
        BigDecimal percent = done.multiply(BigDecimal.valueOf(100)).divide(total, 1, RoundingMode.HALF_UP);
        BigDecimal remaining = g.getEndValue().subtract(g.getCurrentValue()).abs();
        int stepsLeft = remaining.divide(g.getStepValue(), 0, RoundingMode.CEILING).intValue();
        return new GoalResponse(g.getId(), g.getTitle(), g.getEmoji(), g.getUnit(),
                g.getStartValue(), g.getStepValue(), g.getEndValue(), g.getCurrentValue(),
                percent, remaining, stepsLeft,
                total.signum() > 0 ? "UP" : "DOWN",
                g.getCompletedAt() != null, g.getCreatedAt(), g.getCompletedAt());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
