package com.personalizedtodo.todo;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface TodoRepository extends JpaRepository<Todo, Long> {

    interface CategoryCount {
        Long getCategoryId();

        Long getTotal();
    }

    @EntityGraph(attributePaths = "category")
    List<Todo> findAllByOrderByCreatedAtDesc();

    @Override
    @EntityGraph(attributePaths = "category")
    List<Todo> findAll();

    List<Todo> findByStatus(TodoStatus status);

    long countByStatus(TodoStatus status);

    @Query("select t.category.id as categoryId, count(t) as total from Todo t "
            + "where t.category is not null group by t.category.id")
    List<CategoryCount> countByCategory();
}
