package com.helpaldeia.api.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class ProviderDtos {
    private ProviderDtos() {}

    public record ProviderSummaryResponse(
            UUID profileId,
            String displayName,
            String specialty,
            String primaryCategory,
            String primaryCategorySlug,
            String city,
            String region,
            String avatarUrl,
            String coverUrl,
            String shortDescription,
            double averageRating,
            long reviewCount,
            BigDecimal startingPrice,
            String priceUnit,
            Double distanceKm
    ) {}

    public record ServiceItemDto(
            UUID id,
            UUID categoryId,
            String categoryName,
            String title,
            String description,
            BigDecimal averagePrice,
            String priceUnit,
            String estimatedDuration,
            String status
    ) {}

    public record PortfolioItemDto(
            UUID id,
            String fileUrl,
            String mediaType,
            String caption,
            boolean beforeAfter,
            Instant createdAt
    ) {}

    public record ReviewDto(
            UUID id,
            String clientName,
            int rating,
            String comment,
            String providerReply,
            Instant repliedAt,
            Instant createdAt
    ) {}

    public record ProviderDetailResponse(
            UUID profileId,
            String displayName,
            String specialty,
            String primaryCategory,
            String avatarUrl,
            String coverUrl,
            String description,
            String city,
            String region,
            String serviceArea,
            String workingHours,
            boolean published,
            double averageRating,
            long reviewCount,
            Map<Integer, Long> ratingDistribution,
            List<ServiceItemDto> services,
            List<PortfolioItemDto> portfolio,
            List<ReviewDto> reviews
    ) {}

    public record UpdateProfileRequest(
            String displayName,
            String specialty,
            String description,
            String city,
            String region,
            String serviceArea,
            String workingHours,
            String avatarUrl,
            String coverUrl,
            Boolean published,
            Double latitude,
            Double longitude
    ) {}
}
