package com.helpaldeia.api.controller;

import com.helpaldeia.api.common.ApiResponse;
import com.helpaldeia.api.domain.entity.Report;
import com.helpaldeia.api.dto.WorkflowDtos;
import com.helpaldeia.api.repository.ReportRepository;
import com.helpaldeia.api.repository.UserRepository;
import com.helpaldeia.api.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {

    private final ReportRepository reportRepository;
    private final UserRepository userRepository;

    public ReportController(ReportRepository reportRepository, UserRepository userRepository) {
        this.reportRepository = reportRepository;
        this.userRepository = userRepository;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ApiResponse<Map<String, Object>> createReport(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody WorkflowDtos.CreateReportRequest request
    ) {
        Report report = new Report();
        report.setReporter(userRepository.getReferenceById(principal.id()));
        report.setTargetType(request.targetType());
        report.setTargetId(request.targetId());
        report.setReason(request.reason().trim());
        report.setDetails(request.details());
        report = reportRepository.save(report);

        return ApiResponse.ok("Denúncia registrada para análise da Equipe Help.", Map.of(
                "reportId", report.getId(),
                "status", report.getStatus().name()
        ));
    }
}
