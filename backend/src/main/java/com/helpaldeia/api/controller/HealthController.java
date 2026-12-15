package com.helpaldeia.api.controller;

import com.helpaldeia.api.common.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/health")
public class HealthController {

    @GetMapping
    public ApiResponse<Map<String, String>> health() {
        return ApiResponse.ok(Map.of(
                "service", "help-aldeia-api",
                "status", "UP",
                "region", "Aldeia dos Camarás / Camaragibe - PE"
        ));
    }
}
