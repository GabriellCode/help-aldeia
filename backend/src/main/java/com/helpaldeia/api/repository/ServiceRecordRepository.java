package com.helpaldeia.api.repository;

import com.helpaldeia.api.domain.entity.ServiceRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ServiceRecordRepository extends JpaRepository<ServiceRecord, UUID> {
    List<ServiceRecord> findByConversationIdOrderByCreatedAtDesc(UUID conversationId);
    Optional<ServiceRecord> findFirstByConversationIdOrderByCreatedAtDesc(UUID conversationId);
}
