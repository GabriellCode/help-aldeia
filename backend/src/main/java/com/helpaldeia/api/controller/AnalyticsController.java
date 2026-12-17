package com.helpaldeia.api.controller;

import com.helpaldeia.api.common.ApiResponse;
import com.helpaldeia.api.dto.AdminDtos;
import com.helpaldeia.api.security.UserPrincipal;
import com.helpaldeia.api.service.AccessTrackingService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/analytics")
public class AnalyticsController {

    private final AccessTrackingService accessTrackingService;

    public AnalyticsController(AccessTrackingService accessTrackingService) {
        this.accessTrackingService = accessTrackingService;
    }

    @PostMapping("/pageview")
    public ApiResponse<Map<String, Object>> trackPageView(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AdminDtos.TrackPageViewRequest request,
            HttpServletRequest httpRequest
    ) {
        accessTrackingService.recordPageView(
                principal != null ? principal.id() : null,
                request.path(),
                httpRequest
        );
        return ApiResponse.ok(Map.of("tracked", true));
    }
}
