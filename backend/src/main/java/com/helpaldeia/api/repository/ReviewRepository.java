package com.helpaldeia.api.repository;

import com.helpaldeia.api.domain.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface ReviewRepository extends JpaRepository<Review, UUID> {
    List<Review> findByProviderIdOrderByCreatedAtDesc(UUID providerId);
    boolean existsByServiceRecordId(UUID serviceRecordId);

    @Query("SELECT COALESCE(AVG(r.rating), 0) FROM Review r WHERE r.provider.id = :providerId")
    Double calculateAverageRating(@Param("providerId") UUID providerId);
}
