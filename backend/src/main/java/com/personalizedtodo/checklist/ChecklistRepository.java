package com.personalizedtodo.checklist;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChecklistRepository extends JpaRepository<Checklist, Long> {

    @EntityGraph(attributePaths = "category")
    List<Checklist> findAllByOrderByCreatedAtAsc();
}
