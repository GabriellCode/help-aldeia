package com.helpaldeia.api.controller;

import com.helpaldeia.api.common.ApiResponse;
import com.helpaldeia.api.common.ResourceNotFoundException;
import com.helpaldeia.api.domain.entity.Favorite;
import com.helpaldeia.api.dto.ProviderDtos;
import com.helpaldeia.api.repository.FavoriteRepository;
import com.helpaldeia.api.repository.ProfileRepository;
import com.helpaldeia.api.repository.UserRepository;
import com.helpaldeia.api.security.UserPrincipal;
import com.helpaldeia.api.service.ProviderDirectoryService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/favorites")
public class FavoriteController {

    private final FavoriteRepository favoriteRepository;
    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;
    private final ProviderDirectoryService providerDirectoryService;

    public FavoriteController(
            FavoriteRepository favoriteRepository,
            UserRepository userRepository,
            ProfileRepository profileRepository,
            ProviderDirectoryService providerDirectoryService
    ) {
        this.favoriteRepository = favoriteRepository;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.providerDirectoryService = providerDirectoryService;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ApiResponse<List<ProviderDtos.ProviderSummaryResponse>> listMine(@AuthenticationPrincipal UserPrincipal principal) {
        List<ProviderDtos.ProviderSummaryResponse> items = favoriteRepository
                .findByClientIdOrderByCreatedAtDesc(principal.id())
                .stream()
                .map(fav -> providerDirectoryService.toSummary(fav.getProvider(), null, null))
                .toList();
        return ApiResponse.ok(items);
    }

    @PostMapping("/{providerId}")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ApiResponse<Map<String, UUID>> addFavorite(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID providerId
    ) {
        if (!favoriteRepository.existsByClientIdAndProviderId(principal.id(), providerId)) {
            Favorite fav = new Favorite();
            fav.setClient(userRepository.getReferenceById(principal.id()));
            fav.setProvider(profileRepository.findById(providerId)
                    .orElseThrow(() -> new ResourceNotFoundException("Prestador não encontrado.")));
            favoriteRepository.save(fav);
        }
        return ApiResponse.ok("Profissional salvo nos favoritos.", Map.of("providerId", providerId));
    }

    @DeleteMapping("/{providerId}")
    @Transactional
    public ApiResponse<Void> removeFavorite(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID providerId
    ) {
        favoriteRepository.findByClientIdAndProviderId(principal.id(), providerId)
                .ifPresent(favoriteRepository::delete);
        return ApiResponse.ok("Profissional removido dos favoritos.", null);
    }
}
