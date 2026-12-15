package com.helpaldeia.api.controller;

import com.helpaldeia.api.common.ApiResponse;
import com.helpaldeia.api.common.BusinessRuleException;
import com.helpaldeia.api.common.ResourceNotFoundException;
import com.helpaldeia.api.domain.entity.Conversation;
import com.helpaldeia.api.domain.entity.Message;
import com.helpaldeia.api.domain.entity.PortfolioItem;
import com.helpaldeia.api.domain.entity.Profile;
import com.helpaldeia.api.domain.entity.ServiceOffering;
import com.helpaldeia.api.domain.enums.MediaType;
import com.helpaldeia.api.domain.enums.ServiceStatus;
import com.helpaldeia.api.dto.ProviderDtos;
import com.helpaldeia.api.dto.WorkflowDtos;
import com.helpaldeia.api.repository.*;
import com.helpaldeia.api.security.UserPrincipal;
import com.helpaldeia.api.service.ProviderDirectoryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/v1/provider")
public class ProviderDashboardController {

    private final ProfileRepository profileRepository;
    private final ServiceOfferingRepository serviceRepository;
    private final CategoryRepository categoryRepository;
    private final PortfolioItemRepository portfolioRepository;
    private final ReviewRepository reviewRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final ProviderDirectoryService providerDirectoryService;

    public ProviderDashboardController(
            ProfileRepository profileRepository,
            ServiceOfferingRepository serviceRepository,
            CategoryRepository categoryRepository,
            PortfolioItemRepository portfolioRepository,
            ReviewRepository reviewRepository,
            ConversationRepository conversationRepository,
            MessageRepository messageRepository,
            ProviderDirectoryService providerDirectoryService
    ) {
        this.profileRepository = profileRepository;
        this.serviceRepository = serviceRepository;
        this.categoryRepository = categoryRepository;
        this.portfolioRepository = portfolioRepository;
        this.reviewRepository = reviewRepository;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.providerDirectoryService = providerDirectoryService;
    }

    @GetMapping("/overview")
    @Transactional(readOnly = true)
    public ApiResponse<Map<String, Object>> overview(@AuthenticationPrincipal UserPrincipal principal) {
        Profile profile = requireMyProfile(principal.id());

        var services = serviceRepository.findByProviderIdAndStatusNot(profile.getId(), ServiceStatus.DELETED);
        var portfolio = portfolioRepository.findByProviderIdOrderByDisplayOrderAscCreatedAtDesc(profile.getId());
        var reviews = reviewRepository.findByProviderIdOrderByCreatedAtDesc(profile.getId());
        var conversations = conversationRepository.findByProviderIdOrderByUpdatedAtDesc(profile.getId());

        boolean hasMedia = profile.getAvatarUrl() != null && !profile.getAvatarUrl().isBlank();
        boolean hasDescription = profile.getDescription() != null && !profile.getDescription().isBlank();
        boolean hasServices = !services.isEmpty();
        boolean hasHoursAndArea = (profile.getWorkingHours() != null && !profile.getWorkingHours().isBlank())
                && (profile.getServiceArea() != null && !profile.getServiceArea().isBlank());
        boolean hasPortfolio = !portfolio.isEmpty();

        int completedSteps = (hasMedia ? 1 : 0) + (hasDescription ? 1 : 0) + (hasServices ? 1 : 0)
                + (hasHoursAndArea ? 1 : 0) + (hasPortfolio ? 1 : 0);
        int completionPercent = completedSteps * 20;

        List<Map<String, Object>> recentMessages = new ArrayList<>();
        for (Conversation c : conversations.stream().limit(5).toList()) {
            List<Message> msgs = messageRepository.findByConversationIdOrderBySentAtAsc(c.getId());
            Message last = msgs.isEmpty() ? null : msgs.get(msgs.size() - 1);
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("conversationId", c.getId());
            m.put("clientName", c.getClient().getName());
            m.put("lastMessage", last != null ? last.getContent() : "Conversa iniciada");
            m.put("lastMessageAt", last != null ? last.getSentAt() : c.getUpdatedAt());
            recentMessages.add(m);
        }

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("profileId", profile.getId());
        data.put("displayName", profile.getDisplayName());
        data.put("published", profile.isPublished());
        data.put("profileViews", profile.getProfileViews());
        data.put("contactClicks", profile.getContactClicks());
        data.put("reviewCount", reviews.size());
        data.put("completionPercent", completionPercent);
        data.put("checklist", Map.of(
                "hasMedia", hasMedia,
                "hasDescription", hasDescription,
                "hasServices", hasServices,
                "hasHoursAndArea", hasHoursAndArea,
                "hasPortfolio", hasPortfolio
        ));
        data.put("recentMessages", recentMessages);
        return ApiResponse.ok(data);
    }

    @GetMapping("/profile")
    @Transactional(readOnly = true)
    public ApiResponse<Map<String, Object>> getMyProfile(@AuthenticationPrincipal UserPrincipal principal) {
        Profile p = requireMyProfile(principal.id());
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("profileId", p.getId());
        data.put("displayName", p.getDisplayName());
        data.put("specialty", p.getSpecialty());
        data.put("description", p.getDescription());
        data.put("city", p.getCity());
        data.put("region", p.getRegion());
        data.put("serviceArea", p.getServiceArea());
        data.put("workingHours", p.getWorkingHours());
        data.put("avatarUrl", p.getAvatarUrl());
        data.put("coverUrl", p.getCoverUrl());
        data.put("published", p.isPublished());
        data.put("latitude", p.getLatitude());
        data.put("longitude", p.getLongitude());
        return ApiResponse.ok(data);
    }

    @PutMapping("/profile")
    @Transactional
    public ApiResponse<Map<String, Object>> updateMyProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody ProviderDtos.UpdateProfileRequest req
    ) {
        Profile p = requireMyProfile(principal.id());
        if (req.displayName() != null && !req.displayName().isBlank()) p.setDisplayName(req.displayName().trim());
        if (req.specialty() != null) p.setSpecialty(req.specialty().trim());
        if (req.description() != null) p.setDescription(req.description().trim());
        if (req.city() != null && !req.city().isBlank()) p.setCity(req.city().trim());
        if (req.region() != null) p.setRegion(req.region().trim());
        if (req.serviceArea() != null) p.setServiceArea(req.serviceArea().trim());
        if (req.workingHours() != null) p.setWorkingHours(req.workingHours().trim());
        if (req.avatarUrl() != null) p.setAvatarUrl(req.avatarUrl().trim().isBlank() ? null : req.avatarUrl().trim());
        if (req.coverUrl() != null) p.setCoverUrl(req.coverUrl().trim().isBlank() ? null : req.coverUrl().trim());
        if (req.published() != null) p.setPublished(req.published());
        if (req.latitude() != null) p.setLatitude(req.latitude());
        if (req.longitude() != null) p.setLongitude(req.longitude());
        p.setUpdatedAt(Instant.now());
        profileRepository.save(p);

        return ApiResponse.ok("Perfil atualizado com sucesso.", Map.of("profileId", p.getId(), "published", p.isPublished()));
    }

    @GetMapping("/services")
    @Transactional(readOnly = true)
    public ApiResponse<List<ProviderDtos.ServiceItemDto>> listMyServices(@AuthenticationPrincipal UserPrincipal principal) {
        Profile profile = requireMyProfile(principal.id());
        var items = serviceRepository.findByProviderIdAndStatusNot(profile.getId(), ServiceStatus.DELETED)
                .stream()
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
        return ApiResponse.ok(items);
    }

    @PostMapping("/services")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ApiResponse<ProviderDtos.ServiceItemDto> createService(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody WorkflowDtos.CreateServiceRequest request
    ) {
        Profile profile = requireMyProfile(principal.id());
        var category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Categoria não encontrada."));

        ServiceOffering service = new ServiceOffering();
        service.setProvider(profile);
        service.setCategory(category);
        service.setTitle(request.title().trim());
        service.setDescription(request.description());
        service.setAveragePrice(request.averagePrice());
        service.setPriceUnit(request.priceUnit() == null || request.priceUnit().isBlank() ? "serviço" : request.priceUnit().trim());
        service.setEstimatedDuration(request.estimatedDuration());
        service.setStatus(ServiceStatus.ACTIVE);
        service = serviceRepository.save(service);

        return ApiResponse.ok("Serviço cadastrado com sucesso.", toServiceDto(service));
    }

    @PutMapping("/services/{serviceId}")
    @Transactional
    public ApiResponse<ProviderDtos.ServiceItemDto> updateService(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID serviceId,
            @Valid @RequestBody WorkflowDtos.CreateServiceRequest request
    ) {
        Profile profile = requireMyProfile(principal.id());
        ServiceOffering service = requireMyService(serviceId, profile.getId());
        var category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Categoria não encontrada."));

        service.setCategory(category);
        service.setTitle(request.title().trim());
        service.setDescription(request.description());
        service.setAveragePrice(request.averagePrice());
        service.setPriceUnit(request.priceUnit() == null || request.priceUnit().isBlank() ? "serviço" : request.priceUnit().trim());
        service.setEstimatedDuration(request.estimatedDuration());
        service.setUpdatedAt(Instant.now());
        service = serviceRepository.save(service);

        return ApiResponse.ok("Serviço atualizado.", toServiceDto(service));
    }

    @PatchMapping("/services/{serviceId}/status")
    @Transactional
    public ApiResponse<ProviderDtos.ServiceItemDto> updateServiceStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID serviceId,
            @Valid @RequestBody WorkflowDtos.UpdateServiceStatusRequest request
    ) {
        Profile profile = requireMyProfile(principal.id());
        ServiceOffering service = requireMyService(serviceId, profile.getId());
        service.setStatus(request.status());
        service.setUpdatedAt(Instant.now());
        service = serviceRepository.save(service);
        return ApiResponse.ok("Status atualizado.", toServiceDto(service));
    }

    @DeleteMapping("/services/{serviceId}")
    @Transactional
    public ApiResponse<Void> deleteService(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID serviceId
    ) {
        Profile profile = requireMyProfile(principal.id());
        ServiceOffering service = requireMyService(serviceId, profile.getId());
        service.setStatus(ServiceStatus.DELETED);
        service.setUpdatedAt(Instant.now());
        serviceRepository.save(service);
        return ApiResponse.ok("Serviço removido.", null);
    }

    @GetMapping("/portfolio")
    @Transactional(readOnly = true)
    public ApiResponse<List<ProviderDtos.PortfolioItemDto>> listMyPortfolio(@AuthenticationPrincipal UserPrincipal principal) {
        Profile profile = requireMyProfile(principal.id());
        var items = portfolioRepository.findByProviderIdOrderByDisplayOrderAscCreatedAtDesc(profile.getId())
                .stream()
                .map(i -> new ProviderDtos.PortfolioItemDto(
                        i.getId(), i.getFileUrl(), i.getMediaType().name(), i.getCaption(), i.isBeforeAfter(), i.getCreatedAt()
                ))
                .toList();
        return ApiResponse.ok(items);
    }

    @PostMapping("/portfolio")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ApiResponse<ProviderDtos.PortfolioItemDto> addPortfolioItem(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody WorkflowDtos.CreatePortfolioItemRequest request
    ) {
        if (!request.authorizedByClient()) {
            throw new BusinessRuleException("Confirme que você possui autorização para publicar esta imagem.");
        }
        Profile profile = requireMyProfile(principal.id());
        PortfolioItem item = new PortfolioItem();
        item.setProvider(profile);
        item.setFileUrl(request.fileUrl().trim());
        item.setMediaType("VIDEO".equalsIgnoreCase(request.mediaType()) ? MediaType.VIDEO : MediaType.IMAGE);
        item.setCaption(request.caption() == null ? "" : request.caption().trim());
        item.setBeforeAfter(request.beforeAfter());
        item.setAuthorizedByClient(true);
        item = portfolioRepository.save(item);

        return ApiResponse.ok("Item adicionado ao portfólio.", new ProviderDtos.PortfolioItemDto(
                item.getId(), item.getFileUrl(), item.getMediaType().name(), item.getCaption(), item.isBeforeAfter(), item.getCreatedAt()
        ));
    }

    @PatchMapping("/portfolio/{itemId}")
    @Transactional
    public ApiResponse<ProviderDtos.PortfolioItemDto> updatePortfolioCaption(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID itemId,
            @Valid @RequestBody WorkflowDtos.UpdatePortfolioCaptionRequest request
    ) {
        Profile profile = requireMyProfile(principal.id());
        PortfolioItem item = portfolioRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Item de portfólio não encontrado."));
        if (!item.getProvider().getId().equals(profile.getId())) {
            throw new AccessDeniedException("Você não pode editar este item.");
        }
        item.setCaption(request.caption().trim());
        item = portfolioRepository.save(item);
        return ApiResponse.ok("Legenda atualizada.", new ProviderDtos.PortfolioItemDto(
                item.getId(), item.getFileUrl(), item.getMediaType().name(), item.getCaption(), item.isBeforeAfter(), item.getCreatedAt()
        ));
    }

    @DeleteMapping("/portfolio/{itemId}")
    @Transactional
    public ApiResponse<Void> deletePortfolioItem(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID itemId
    ) {
        Profile profile = requireMyProfile(principal.id());
        PortfolioItem item = portfolioRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Item de portfólio não encontrado."));
        if (!item.getProvider().getId().equals(profile.getId())) {
            throw new AccessDeniedException("Você não pode remover este item.");
        }
        portfolioRepository.delete(item);
        return ApiResponse.ok("Item removido do portfólio.", null);
    }

    @GetMapping("/reviews")
    @Transactional(readOnly = true)
    public ApiResponse<ProviderDtos.ProviderDetailResponse> myReviews(@AuthenticationPrincipal UserPrincipal principal) {
        Profile profile = requireMyProfile(principal.id());
        return ApiResponse.ok(providerDirectoryService.getPublicDetail(profile.getId(), false));
    }

    private Profile requireMyProfile(UUID userId) {
        return profileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Perfil do prestador não encontrado."));
    }

    private ServiceOffering requireMyService(UUID serviceId, UUID profileId) {
        ServiceOffering service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new ResourceNotFoundException("Serviço não encontrado."));
        if (!service.getProvider().getId().equals(profileId)) {
            throw new AccessDeniedException("Você não tem permissão para alterar este serviço.");
        }
        return service;
    }

    private ProviderDtos.ServiceItemDto toServiceDto(ServiceOffering s) {
        return new ProviderDtos.ServiceItemDto(
                s.getId(),
                s.getCategory().getId(),
                s.getCategory().getName(),
                s.getTitle(),
                s.getDescription(),
                s.getAveragePrice(),
                s.getPriceUnit(),
                s.getEstimatedDuration(),
                s.getStatus().name()
        );
    }
}
