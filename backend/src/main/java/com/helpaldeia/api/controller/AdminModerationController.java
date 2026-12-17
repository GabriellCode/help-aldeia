package com.helpaldeia.api.controller;

import com.helpaldeia.api.common.ApiResponse;
import com.helpaldeia.api.common.BusinessRuleException;
import com.helpaldeia.api.common.ResourceNotFoundException;
import com.helpaldeia.api.domain.entity.Category;
import com.helpaldeia.api.domain.entity.Report;
import com.helpaldeia.api.domain.entity.User;
import com.helpaldeia.api.domain.enums.AccountStatus;
import com.helpaldeia.api.domain.enums.ReportStatus;
import com.helpaldeia.api.dto.WorkflowDtos;
import com.helpaldeia.api.repository.CategoryRepository;
import com.helpaldeia.api.repository.ReportRepository;
import com.helpaldeia.api.repository.UserRepository;
import com.helpaldeia.api.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.text.Normalizer;
import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminModerationController {

    private final ReportRepository reportRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final String masterAdminEmail;

    public AdminModerationController(
            ReportRepository reportRepository,
            CategoryRepository categoryRepository,
            UserRepository userRepository,
            @Value("${app.admin.email:helpaldeiaadmin@gmail.com}") String masterAdminEmail
    ) {
        this.reportRepository = reportRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.masterAdminEmail = masterAdminEmail != null ? masterAdminEmail.trim().toLowerCase(Locale.ROOT) : "";
    }

    @GetMapping("/moderation/summary")
    @Transactional(readOnly = true)
    public ApiResponse<Map<String, Object>> moderationSummary() {
        List<Map<String, Object>> reportList = reportRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(r -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", r.getId());
                    m.put("targetType", r.getTargetType().name());
                    m.put("targetId", r.getTargetId());
                    m.put("reporterName", r.getReporter().getName());
                    m.put("reason", r.getReason());
                    m.put("details", r.getDetails());
                    m.put("status", r.getStatus().name());
                    m.put("resolutionNotes", r.getResolutionNotes());
                    m.put("createdAt", r.getCreatedAt());
                    m.put("resolvedAt", r.getResolvedAt());
                    return m;
                })
                .toList();

        return ApiResponse.ok(Map.of(
                "openCount", reportRepository.countByStatus(ReportStatus.OPEN),
                "inReviewCount", reportRepository.countByStatus(ReportStatus.IN_REVIEW),
                "resolvedCount", reportRepository.countByStatus(ReportStatus.RESOLVED),
                "reports", reportList
        ));
    }

    @PatchMapping("/reports/{reportId}")
    @Transactional
    public ApiResponse<Map<String, Object>> updateReport(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID reportId,
            @Valid @RequestBody WorkflowDtos.UpdateReportRequest request
    ) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Denúncia não encontrada."));
        report.setStatus(request.status());
        report.setResolutionNotes(request.resolutionNotes());
        report.setModerator(userRepository.getReferenceById(principal.id()));
        if (request.status() == ReportStatus.RESOLVED || request.status() == ReportStatus.DISMISSED) {
            report.setResolvedAt(Instant.now());
        }
        reportRepository.save(report);
        return ApiResponse.ok("Denúncia atualizada.", Map.of("id", report.getId(), "status", report.getStatus().name()));
    }

    @GetMapping("/users")
    @Transactional(readOnly = true)
    public ApiResponse<List<Map<String, Object>>> listUsers() {
        var users = userRepository.findAll().stream()
                .sorted(Comparator.comparing(User::getCreatedAt).reversed())
                .map(u -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", u.getId());
                    m.put("name", u.getName());
                    m.put("email", u.getEmail());
                    m.put("phone", u.getPhone());
                    m.put("role", u.getRole().name());
                    m.put("status", u.getStatus().name());
                    m.put("createdAt", u.getCreatedAt());
                    return m;
                })
                .toList();
        return ApiResponse.ok(users);
    }

    @PatchMapping("/users/{userId}/status")
    @Transactional
    public ApiResponse<Map<String, Object>> updateUserStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID userId,
            @Valid @RequestBody WorkflowDtos.UpdateUserStatusRequest request
    ) {
        if (principal.id().equals(userId) && request.status() != AccountStatus.ACTIVE) {
            throw new BusinessRuleException("Você não pode suspender sua própria conta.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado."));
        if (user.getEmail() != null && masterAdminEmail.equalsIgnoreCase(user.getEmail().trim())
                && request.status() != AccountStatus.ACTIVE) {
            throw new BusinessRuleException("O administrador principal não pode ser suspenso.");
        }
        user.setStatus(request.status());
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
        return ApiResponse.ok("Status da conta atualizado.", Map.of("id", user.getId(), "status", user.getStatus().name()));
    }

    @GetMapping("/categories")
    @Transactional(readOnly = true)
    public ApiResponse<List<Map<String, Object>>> listAllCategories() {
        var list = categoryRepository.findAll().stream()
                .sorted(Comparator.comparingInt(Category::getDisplayOrder).thenComparing(Category::getName))
                .map(c -> Map.<String, Object>of(
                        "id", c.getId(),
                        "name", c.getName(),
                        "slug", c.getSlug(),
                        "subtitle", c.getSubtitle() == null ? "" : c.getSubtitle(),
                        "active", c.isActive()
                ))
                .toList();
        return ApiResponse.ok(list);
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ApiResponse<Map<String, Object>> createCategory(@Valid @RequestBody WorkflowDtos.CreateCategoryRequest request) {
        String slug = Normalizer.normalize(request.name().trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");

        Category category = new Category();
        category.setName(request.name().trim());
        category.setSlug(slug);
        category.setSubtitle(request.subtitle() == null || request.subtitle().isBlank() ? "Serviços locais" : request.subtitle().trim());
        category.setActive(true);
        category = categoryRepository.save(category);

        return ApiResponse.ok("Categoria criada.", Map.of(
                "id", category.getId(),
                "name", category.getName(),
                "slug", category.getSlug(),
                "subtitle", category.getSubtitle(),
                "active", category.isActive()
        ));
    }

    @PatchMapping("/categories/{categoryId}/toggle")
    @Transactional
    public ApiResponse<Map<String, Object>> toggleCategory(@PathVariable UUID categoryId) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria não encontrada."));
        category.setActive(!category.isActive());
        categoryRepository.save(category);
        return ApiResponse.ok("Categoria atualizada.", Map.of("id", category.getId(), "active", category.isActive()));
    }
}
