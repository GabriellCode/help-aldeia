package com.helpaldeia.api.service;

import com.helpaldeia.api.common.ResourceNotFoundException;
import com.helpaldeia.api.domain.entity.Profile;
import com.helpaldeia.api.domain.entity.Review;
import com.helpaldeia.api.domain.entity.ServiceOffering;
import com.helpaldeia.api.domain.enums.AccountStatus;
import com.helpaldeia.api.domain.enums.ServiceStatus;
import com.helpaldeia.api.dto.ProviderDtos;
import com.helpaldeia.api.repository.PortfolioItemRepository;
import com.helpaldeia.api.repository.ProfileRepository;
import com.helpaldeia.api.repository.ReviewRepository;
import com.helpaldeia.api.repository.ServiceOfferingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Service
public class ProviderDirectoryService {

    private final ProfileRepository profileRepository;
    private final ServiceOfferingRepository serviceRepository;
    private final PortfolioItemRepository portfolioRepository;
    private final ReviewRepository reviewRepository;

    public ProviderDirectoryService(
            ProfileRepository profileRepository,
            ServiceOfferingRepository serviceRepository,
            PortfolioItemRepository portfolioRepository,
            ReviewRepository reviewRepository
    ) {
        this.profileRepository = profileRepository;
        this.serviceRepository = serviceRepository;
        this.portfolioRepository = portfolioRepository;
        this.reviewRepository = reviewRepository;
    }

    @Transactional(readOnly = true)
    public List<ProviderDtos.ProviderSummaryResponse> search(
            String query,
            String categorySlug,
            String city,
            Double minRating,
            BigDecimal maxPrice,
            Double lat,
            Double lng,
            Double radiusKm,
            String sortBy
    ) {
        List<Profile> candidates;
        if (lat != null && lng != null && radiusKm != null) {
            candidates = profileRepository.findPublishedWithinRadius(lat, lng, radiusKm * 1000.0);
        } else if (city != null && !city.isBlank()) {
            candidates = profileRepository.findByPublishedTrueAndCityContainingIgnoreCase(city.trim());
        } else {
            candidates = profileRepository.findByPublishedTrue();
        }

        String qLower = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        String catSlugLower = categorySlug == null ? "" : categorySlug.trim().toLowerCase(Locale.ROOT);

        List<ProviderDtos.ProviderSummaryResponse> results = new ArrayList<>();
        for (Profile profile : candidates) {
            if (profile.getUser().getStatus() != AccountStatus.ACTIVE) continue;

            List<ServiceOffering> activeServices = serviceRepository
                    .findByProviderIdAndStatusNot(profile.getId(), ServiceStatus.DELETED)
                    .stream()
                    .filter(s -> s.getStatus() == ServiceStatus.ACTIVE)
                    .toList();

            if (!catSlugLower.isBlank()) {
                boolean matchesCat = activeServices.stream()
                        .anyMatch(s -> s.getCategory().getSlug().equalsIgnoreCase(catSlugLower));
                if (!matchesCat) continue;
            }

            if (!qLower.isBlank()) {
                boolean inProfile = containsIgnoreCase(profile.getDisplayName(), qLower)
                        || containsIgnoreCase(profile.getSpecialty(), qLower)
                        || containsIgnoreCase(profile.getDescription(), qLower);
                boolean inServices = activeServices.stream().anyMatch(s ->
                        containsIgnoreCase(s.getTitle(), qLower)
                                || containsIgnoreCase(s.getDescription(), qLower)
                                || containsIgnoreCase(s.getCategory().getName(), qLower));
                if (!inProfile && !inServices) continue;
            }

            ProviderDtos.ProviderSummaryResponse summary = toSummary(profile, activeServices, lat, lng);

            if (minRating != null && minRating > 0 && summary.averageRating() < minRating) {
                continue;
            }
            if (maxPrice != null && summary.startingPrice() != null && summary.startingPrice().compareTo(maxPrice) > 0) {
                continue;
            }
            results.add(summary);
        }

        switch (sortBy == null ? "relevance" : sortBy.toLowerCase(Locale.ROOT)) {
            case "rating" -> results.sort(Comparator.comparingDouble(ProviderDtos.ProviderSummaryResponse::averageRating).reversed()
                    .thenComparingLong(ProviderDtos.ProviderSummaryResponse::reviewCount).reversed());
            case "price" -> results.sort(Comparator.comparing(
                    p -> p.startingPrice() == null ? BigDecimal.valueOf(Double.MAX_VALUE) : p.startingPrice()));
            case "distance" -> results.sort(Comparator.comparingDouble(
                    p -> p.distanceKm() == null ? Double.MAX_VALUE : p.distanceKm()));
            default -> results.sort(Comparator.comparingDouble(ProviderDtos.ProviderSummaryResponse::averageRating).reversed());
        }

        return results;
    }

    @Transactional(readOnly = true)
    public ProviderDtos.ProviderSummaryResponse toSummary(Profile profile, Double refLat, Double refLng) {
        List<ServiceOffering> activeServices = serviceRepository
                .findByProviderIdAndStatusNot(profile.getId(), ServiceStatus.DELETED)
                .stream()
                .filter(s -> s.getStatus() == ServiceStatus.ACTIVE)
                .toList();
        return toSummary(profile, activeServices, refLat, refLng);
    }

    private ProviderDtos.ProviderSummaryResponse toSummary(
            Profile profile,
            List<ServiceOffering> activeServices,
            Double refLat,
            Double refLng
    ) {
        List<Review> reviews = reviewRepository.findByProviderIdOrderByCreatedAtDesc(profile.getId());
        double avgRating = reviews.isEmpty() ? 0.0 : reviews.stream().mapToInt(Review::getRating).average().orElse(0.0);

        ServiceOffering cheapest = activeServices.stream()
                .min(Comparator.comparing(ServiceOffering::getAveragePrice))
                .orElse(null);

        String primaryCategory = cheapest != null
                ? cheapest.getCategory().getName()
                : (profile.getSpecialty() != null && !profile.getSpecialty().isBlank() ? profile.getSpecialty() : "Serviços locais");
        String primarySlug = cheapest != null ? cheapest.getCategory().getSlug() : "";

        Double distanceKm = null;
        if (refLat != null && refLng != null && profile.getLatitude() != null && profile.getLongitude() != null) {
            distanceKm = haversineKm(refLat, refLng, profile.getLatitude(), profile.getLongitude());
        }

        return new ProviderDtos.ProviderSummaryResponse(
                profile.getId(),
                profile.getDisplayName(),
                profile.getSpecialty(),
                primaryCategory,
                primarySlug,
                profile.getCity(),
                profile.getRegion(),
                profile.getAvatarUrl(),
                profile.getCoverUrl(),
                profile.getDescription(),
                Math.round(avgRating * 10.0) / 10.0,
                reviews.size(),
                cheapest != null ? cheapest.getAveragePrice() : null,
                cheapest != null ? cheapest.getPriceUnit() : null,
                distanceKm == null ? null : Math.round(distanceKm * 10.0) / 10.0
        );
    }

    @Transactional
    public ProviderDtos.ProviderDetailResponse getPublicDetail(UUID profileId, boolean incrementViews) {
        Profile profile = profileRepository.findById(profileId)
                .orElseThrow(() -> new ResourceNotFoundException("Perfil do prestador não encontrado."));

        if (incrementViews) {
            profile.setProfileViews(profile.getProfileViews() + 1);
            profileRepository.save(profile);
        }

        var services = serviceRepository.findByProviderIdAndStatusNot(profileId, ServiceStatus.DELETED)
                .stream()
                .filter(s -> s.getStatus() == ServiceStatus.ACTIVE)
                .map(s -> new ProviderDtos.ServiceItemDto(
                        s.getId(),
                        s.getCategory().getId(),
                        s.getCategory().getName(),
                        s.getTitle(),
                        s.getDescription(),
                        s.getAveragePrice(),
                        s.getPriceUnit(),
                        s.getEstimatedDuration(),
                        s.getStatus().name()
                ))
                .toList();

        var portfolio = portfolioRepository.findByProviderIdOrderByDisplayOrderAscCreatedAtDesc(profileId)
                .stream()
                .map(item -> new ProviderDtos.PortfolioItemDto(
                        item.getId(),
                        item.getFileUrl(),
                        item.getMediaType().name(),
                        item.getCaption(),
                        item.isBeforeAfter(),
                        item.getCreatedAt()
                ))
                .toList();

        var reviews = reviewRepository.findByProviderIdOrderByCreatedAtDesc(profileId);
        double avgRating = reviews.isEmpty() ? 0.0 : reviews.stream().mapToInt(Review::getRating).average().orElse(0.0);

        Map<Integer, Long> dist = new LinkedHashMap<>();
        for (int star = 5; star >= 1; star--) {
            final int s = star;
            dist.put(star, reviews.stream().filter(r -> r.getRating() == s).count());
        }

        List<ProviderDtos.ReviewDto> reviewDtos = reviews.stream()
                .map(r -> new ProviderDtos.ReviewDto(
                        r.getId(),
                        r.getClient().getName(),
                        r.getRating(),
                        r.getComment(),
                        r.getProviderReply(),
                        r.getRepliedAt(),
                        r.getCreatedAt()
                ))
                .toList();

        String primaryCategory = services.isEmpty()
                ? (profile.getSpecialty() != null ? profile.getSpecialty() : "Prestador de serviços")
                : services.get(0).categoryName();

        return new ProviderDtos.ProviderDetailResponse(
                profile.getId(),
                profile.getDisplayName(),
                profile.getSpecialty(),
                primaryCategory,
                profile.getAvatarUrl(),
                profile.getCoverUrl(),
                profile.getDescription(),
                profile.getCity(),
                profile.getRegion(),
                profile.getServiceArea(),
                profile.getWorkingHours(),
                profile.isPublished(),
                Math.round(avgRating * 10.0) / 10.0,
                reviews.size(),
                dist,
                services,
                portfolio,
                reviewDtos
        );
    }

    private boolean containsIgnoreCase(String field, String needle) {
        return field != null && field.toLowerCase(Locale.ROOT).contains(needle);
    }

    private double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        double r = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
