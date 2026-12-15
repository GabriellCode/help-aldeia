package com.helpaldeia.api.controller;

import com.helpaldeia.api.common.ApiResponse;
import com.helpaldeia.api.common.BusinessRuleException;
import com.helpaldeia.api.common.ResourceNotFoundException;
import com.helpaldeia.api.domain.entity.Review;
import com.helpaldeia.api.domain.entity.ServiceRecord;
import com.helpaldeia.api.dto.WorkflowDtos;
import com.helpaldeia.api.repository.ReviewRepository;
import com.helpaldeia.api.repository.ServiceRecordRepository;
import com.helpaldeia.api.security.UserPrincipal;
import com.helpaldeia.api.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reviews")
public class ReviewController {

    private final ReviewService reviewService;
    private final ServiceRecordRepository serviceRecordRepository;
    private final ReviewRepository reviewRepository;

    public ReviewController(
            ReviewService reviewService,
            ServiceRecordRepository serviceRecordRepository,
            ReviewRepository reviewRepository
    ) {
        this.reviewService = reviewService;
        this.serviceRecordRepository = serviceRecordRepository;
        this.reviewRepository = reviewRepository;
    }

    @GetMapping("/record/{serviceRecordId}")
    @Transactional(readOnly = true)
    public ApiResponse<Map<String, Object>> getRecordForReview(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID serviceRecordId
    ) {
        ServiceRecord record = serviceRecordRepository.findById(serviceRecordId)
                .orElseThrow(() -> new ResourceNotFoundException("Registro de atendimento não encontrado."));

        if (!record.getClient().getId().equals(principal.id())) {
            throw new AccessDeniedException("Apenas o cliente deste atendimento pode acessá-lo.");
        }

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("serviceRecordId", record.getId());
        data.put("providerId", record.getProvider().getId());
        data.put("providerName", record.getProvider().getDisplayName());
        data.put("providerAvatarUrl", record.getProvider().getAvatarUrl());
        data.put("serviceTitle", record.getServiceTitle());
        data.put("status", record.getStatus().name());
        data.put("completedAt", record.getCompletedAt());
        data.put("alreadyReviewed", reviewRepository.existsByServiceRecordId(record.getId()));
        return ApiResponse.ok(data);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Map<String, Object>> submitReview(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody WorkflowDtos.CreateReviewRequest request
    ) {
        Review review = reviewService.submitReview(principal.id(), request);
        return ApiResponse.ok("Avaliação registrada com sucesso.", Map.of(
                "reviewId", review.getId(),
                "providerId", review.getProvider().getId(),
                "rating", review.getRating(),
                "createdAt", review.getCreatedAt()
        ));
    }

    @PostMapping("/{reviewId}/reply")
    @Transactional
    public ApiResponse<Map<String, Object>> replyToReview(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID reviewId,
            @Valid @RequestBody WorkflowDtos.ProviderReplyRequest request
    ) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Avaliação não encontrada."));
        if (!review.getProvider().getUser().getId().equals(principal.id())) {
            throw new BusinessRuleException("Apenas o prestador avaliado pode responder a esta avaliação.");
        }
        review.setProviderReply(request.reply().trim());
        review.setRepliedAt(Instant.now());
        reviewRepository.save(review);
        return ApiResponse.ok("Resposta publicada.", Map.of(
                "reviewId", review.getId(),
                "providerReply", review.getProviderReply(),
                "repliedAt", review.getRepliedAt()
        ));
    }
}
