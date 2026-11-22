package com.example.demo;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ScanHistoryRepository extends JpaRepository<ScanHistoryEntity, Long> {
  List<ScanHistoryEntity> findByUserIdOrderByCreatedAtDesc(Long userId);

  Optional<ScanHistoryEntity> findByIdAndUserId(Long id, Long userId);
}