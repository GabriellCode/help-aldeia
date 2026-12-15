package com.helpaldeia.api.dto;

import com.helpaldeia.api.domain.enums.AccountStatus;
import com.helpaldeia.api.domain.enums.ReportStatus;
import com.helpaldeia.api.domain.enums.ReportTargetType;
import com.helpaldeia.api.domain.enums.ServiceStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class WorkflowDtos {
    private WorkflowDtos() {}

    public record CreateServiceRequest(
            @NotNull UUID categoryId,
            @NotBlank String title,
            String description,
            @NotNull BigDecimal averagePrice,
            String priceUnit,
            String estimatedDuration
    ) {}

    public record UpdateServiceStatusRequest(
            @NotNull ServiceStatus status
    ) {}

    public record CreatePortfolioItemRequest(
            @NotBlank String fileUrl,
            String mediaType,
            String caption,
            boolean beforeAfter,
            boolean authorizedByClient
    ) {}

    public record UpdatePortfolioCaptionRequest(
            @NotBlank String caption
    ) {}

    public record StartConversationRequest(
            @NotNull UUID providerProfileId
    ) {}

    public record SendMessageRequest(
            @NotBlank String content
    ) {}

    public record CompleteServiceRequest(
            String serviceTitle
    ) {}

    public record MessageResponse(
            UUID id,
            UUID conversationId,
            UUID senderId,
            String senderName,
            String content,
            Instant sentAt
    ) {}

    public record CreateReviewRequest(
            @NotNull UUID serviceRecordId,
            @Min(1) @Max(5) short rating,
            String comment
    ) {}

    public record ProviderReplyRequest(
            @NotBlank String reply
    ) {}

    public record CreateReportRequest(
            @NotNull ReportTargetType targetType,
            @NotNull UUID targetId,
            @NotBlank String reason,
            String details
    ) {}

    public record UpdateReportRequest(
            @NotNull ReportStatus status,
            String resolutionNotes
    ) {}

    public record UpdateUserStatusRequest(
            @NotNull AccountStatus status
    ) {}

    public record CreateCategoryRequest(
            @NotBlank String name,
            String subtitle
    ) {}
}
