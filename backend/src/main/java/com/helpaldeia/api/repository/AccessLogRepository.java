package com.helpaldeia.api.repository;

import com.helpaldeia.api.domain.entity.AccessLog;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface AccessLogRepository extends JpaRepository<AccessLog, UUID> {
    List<AccessLog> findAllByOrderByCreatedAtDesc(Pageable pageable);
    List<AccessLog> findByEventTypeOrderByCreatedAtDesc(String eventType, Pageable pageable);
    List<AccessLog> findByCreatedAtAfterOrderByCreatedAtDesc(Instant after);
    long countByCreatedAtAfter(Instant after);
    long countByEventTypeAndCreatedAtAfter(String eventType, Instant after);
}
