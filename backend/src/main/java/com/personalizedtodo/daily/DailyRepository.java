package com.personalizedtodo.daily;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DailyRepository extends JpaRepository<Daily, Long> {

    List<Daily> findAllByOrderByCreatedAtAsc();

    List<Daily> findByActiveTrue();
}
