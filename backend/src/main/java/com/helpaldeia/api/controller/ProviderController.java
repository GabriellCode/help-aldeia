package com.helpaldeia.api.controller;

import com.helpaldeia.api.common.ApiResponse;
import com.helpaldeia.api.dto.ProviderDtos;
import com.helpaldeia.api.service.ProviderDirectoryService;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/providers")
public class ProviderController {

    private final ProviderDirectoryService providerDirectoryService;

    public ProviderController(ProviderDirectoryService providerDirectoryService) {
        this.providerDirectoryService = providerDirectoryService;
    }

    @GetMapping
    public ApiResponse<List<ProviderDtos.ProviderSummaryResponse>> searchProviders(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Double minRating,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(required = false) Double radiusKm,
            @RequestParam(defaultValue = "relevance") String sortBy
    ) {
        return ApiResponse.ok(providerDirectoryService.search(
                q, category, city, minRating, maxPrice, lat, lng, radiusKm, sortBy
        ));
    }

    @GetMapping("/{profileId}")
    public ApiResponse<ProviderDtos.ProviderDetailResponse> getPublicProfile(@PathVariable UUID profileId) {
        return ApiResponse.ok(providerDirectoryService.getPublicDetail(profileId, true));
    }
}
