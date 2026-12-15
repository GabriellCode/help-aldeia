package com.helpaldeia.api.repository;

import com.helpaldeia.api.domain.entity.ServiceOffering;
import com.helpaldeia.api.domain.enums.ServiceStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ServiceOfferingRepository extends JpaRepository<ServiceOffering, UUID> {
    List<ServiceOffering> findByProviderIdAndStatusNot(UUID providerId, ServiceStatus excludedStatus);
    List<ServiceOffering> findByCategoryIdAndStatus(UUID categoryId, ServiceStatus status);
}
