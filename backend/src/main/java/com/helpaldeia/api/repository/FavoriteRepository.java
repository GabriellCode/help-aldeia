package com.helpaldeia.api.repository;

import com.helpaldeia.api.domain.entity.Favorite;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FavoriteRepository extends JpaRepository<Favorite, UUID> {
    List<Favorite> findByClientIdOrderByCreatedAtDesc(UUID clientId);
    Optional<Favorite> findByClientIdAndProviderId(UUID clientId, UUID providerId);
    boolean existsByClientIdAndProviderId(UUID clientId, UUID providerId);
}
