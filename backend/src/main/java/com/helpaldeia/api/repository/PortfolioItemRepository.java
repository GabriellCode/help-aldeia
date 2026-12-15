package com.helpaldeia.api.repository;

import com.helpaldeia.api.domain.entity.PortfolioItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PortfolioItemRepository extends JpaRepository<PortfolioItem, UUID> {
    List<PortfolioItem> findByProviderIdOrderByDisplayOrderAscCreatedAtDesc(UUID providerId);
}
