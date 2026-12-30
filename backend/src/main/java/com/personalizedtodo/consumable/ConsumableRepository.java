package com.personalizedtodo.consumable;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ConsumableRepository extends JpaRepository<Consumable, Long> {

    List<Consumable> findAllByOrderByNameAsc();
}
