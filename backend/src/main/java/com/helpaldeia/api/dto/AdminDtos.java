package com.helpaldeia.api.dto;

import com.helpaldeia.api.domain.enums.BillingCycle;
import com.helpaldeia.api.domain.enums.PaymentMethod;
import com.helpaldeia.api.domain.enums.SubscriptionStatus;
import com.helpaldeia.api.domain.enums.UserRole;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class AdminDtos {
    private AdminDtos() {}

    public record UpdateSubscriptionRequest(
            @NotNull SubscriptionStatus status,
            String planCode,
            String planName,
            @DecimalMin("0.00") BigDecimal monthlyPrice,
            BillingCycle billingCycle,
            PaymentMethod paymentMethod,
            String billingLocation,
            String providerCity,
            String providerRegion,
            String providerServiceArea,
            Instant startedAt,
            Instant nextBillingAt,
            Instant lastPaymentAt,
            String notes
    ) {}

    public record CreateAdminAccountRequest(
            @NotBlank @Size(min = 2, max = 150) String name,
            @NotBlank String email,
            String phone,
            @NotBlank @Size(min = 6, max = 100) String password,
            @NotNull UserRole role,
            String city,
            String region,
            String serviceArea,
            String specialty,
            SubscriptionStatus subscriptionStatus,
            String planCode,
            String planName,
            @DecimalMin("0.00") BigDecimal monthlyPrice,
            BillingCycle billingCycle,
            PaymentMethod paymentMethod,
            String billingLocation
    ) {}

    public record UpdateUserRoleRequest(
            @NotNull UserRole role
    ) {}

    public record UpdateAdminAccountRequest(
            @NotBlank @Size(min = 2, max = 150) String name,
            String email,
            String phone,
            @Size(min = 6, max = 100) String newPassword,
            @NotNull UserRole role,
            @NotNull com.helpaldeia.api.domain.enums.AccountStatus accountStatus,
            String city,
            String region,
            String serviceArea,
            String specialty,
            Boolean published
    ) {}

    public record TrackPageViewRequest(
            @NotBlank String path
    ) {}

    public record SubscriptionRowResponse(
            UUID userId,
            UUID profileId,
            UUID subscriptionId,
            String name,
            String displayName,
            String email,
            String phone,
            String role,
            String accountStatus,
            String authProvider,
            String specialty,
            boolean published,
            int profileViews,
            int contactClicks,
            String city,
            String region,
            String serviceArea,
            Double latitude,
            Double longitude,
            String subscriptionStatus,
            String planCode,
            String planName,
            BigDecimal monthlyPrice,
            String billingCycle,
            String paymentMethod,
            String billingLocation,
            Instant startedAt,
            Instant nextBillingAt,
            Instant lastPaymentAt,
            Instant canceledAt,
            String notes,
            Instant lastLoginAt,
            Instant lastAccessAt,
            int loginCount,
            String lastIp,
            Instant createdAt,
            Instant subscriptionUpdatedAt,
            boolean masterAdmin
    ) {}

    public record AccessLogItemResponse(
            UUID id,
            UUID userId,
            String userName,
            String userEmail,
            String userRole,
            String eventType,
            String path,
            String ipAddress,
            String userAgent,
            String deviceType,
            String locationHint,
            String details,
            Instant createdAt
    ) {}
}
