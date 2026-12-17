package com.helpaldeia.api.controller;

import com.helpaldeia.api.common.ApiResponse;
import com.helpaldeia.api.common.BusinessRuleException;
import com.helpaldeia.api.common.ResourceNotFoundException;
import com.helpaldeia.api.domain.entity.AccessLog;
import com.helpaldeia.api.domain.entity.Profile;
import com.helpaldeia.api.domain.entity.Review;
import com.helpaldeia.api.domain.entity.Subscription;
import com.helpaldeia.api.domain.entity.User;
import com.helpaldeia.api.domain.enums.*;
import com.helpaldeia.api.dto.AdminDtos;
import com.helpaldeia.api.repository.*;
import com.helpaldeia.api.security.UserPrincipal;
import com.helpaldeia.api.service.AccessTrackingService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminDashboardController {

    private static final ZoneId RECIFE_ZONE = ZoneId.of("America/Recife");
    private static final DateTimeFormatter DAY_LABEL_FORMAT = DateTimeFormatter.ofPattern("dd/MM");

    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final AccessLogRepository accessLogRepository;
    private final ServiceOfferingRepository serviceOfferingRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final ReviewRepository reviewRepository;
    private final ReportRepository reportRepository;
    private final PasswordEncoder passwordEncoder;
    private final AccessTrackingService accessTrackingService;
    private final String masterAdminEmail;

    public AdminDashboardController(
            UserRepository userRepository,
            ProfileRepository profileRepository,
            SubscriptionRepository subscriptionRepository,
            AccessLogRepository accessLogRepository,
            ServiceOfferingRepository serviceOfferingRepository,
            ConversationRepository conversationRepository,
            MessageRepository messageRepository,
            ReviewRepository reviewRepository,
            ReportRepository reportRepository,
            PasswordEncoder passwordEncoder,
            AccessTrackingService accessTrackingService,
            @Value("${app.admin.email:helpaldeiaadmin@gmail.com}") String masterAdminEmail
    ) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.accessLogRepository = accessLogRepository;
        this.serviceOfferingRepository = serviceOfferingRepository;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.reviewRepository = reviewRepository;
        this.reportRepository = reportRepository;
        this.passwordEncoder = passwordEncoder;
        this.accessTrackingService = accessTrackingService;
        this.masterAdminEmail = masterAdminEmail != null ? masterAdminEmail.trim().toLowerCase(Locale.ROOT) : "";
    }

    @GetMapping("/overview")
    @Transactional(readOnly = true)
    public ApiResponse<Map<String, Object>> overview() {
        Instant now = Instant.now();
        Instant startOfToday = LocalDate.now(RECIFE_ZONE).atStartOfDay(RECIFE_ZONE).toInstant();
        Instant last24h = now.minus(24, ChronoUnit.HOURS);
        Instant last7d = now.minus(7, ChronoUnit.DAYS);
        Instant last30d = now.minus(30, ChronoUnit.DAYS);

        List<User> allUsers = userRepository.findAll();
        List<Profile> allProfiles = profileRepository.findAll();
        Map<UUID, Profile> profileByUserId = allProfiles.stream()
                .collect(Collectors.toMap(p -> p.getUser().getId(), Function.identity(), (a, b) -> a));

        List<Subscription> allSubscriptions = subscriptionRepository.findAll();
        Map<UUID, Subscription> subByUserId = allSubscriptions.stream()
                .collect(Collectors.toMap(s -> s.getUser().getId(), Function.identity(), (a, b) -> a));

        long totalUsers = allUsers.size();
        long totalProfiles = allProfiles.size();
        long totalClients = allUsers.stream().filter(u -> u.getRole() == UserRole.CLIENT).count();
        long totalProviders = allUsers.stream().filter(u -> u.getRole() == UserRole.PROVIDER).count();
        long totalAdmins = allUsers.stream().filter(u -> u.getRole() == UserRole.ADMIN).count();
        long activeAccounts = allUsers.stream().filter(u -> u.getStatus() == AccountStatus.ACTIVE).count();
        long suspendedAccounts = allUsers.stream().filter(u -> u.getStatus() == AccountStatus.SUSPENDED).count();
        long newUsersToday = allUsers.stream().filter(u -> !u.getCreatedAt().isBefore(startOfToday)).count();
        long newUsersLast7d = allUsers.stream().filter(u -> !u.getCreatedAt().isBefore(last7d)).count();
        long newUsersLast30d = allUsers.stream().filter(u -> !u.getCreatedAt().isBefore(last30d)).count();
        long publishedProviders = allProfiles.stream()
                .filter(p -> p.isPublished() && (p.getProfileType() == ProfileType.PROVIDER || p.getProfileType() == ProfileType.BOTH))
                .count();

        // Contagem por status de assinatura (considera todos os usuários não-admin por padrão e também conta geral)
        Map<String, Long> subscriptionStatusCounts = new LinkedHashMap<>();
        for (SubscriptionStatus st : SubscriptionStatus.values()) {
            subscriptionStatusCounts.put(st.name(), 0L);
        }

        Map<String, Long> planBreakdown = new LinkedHashMap<>();
        Map<String, Long> paymentMethodBreakdown = new LinkedHashMap<>();
        BigDecimal monthlyRecurringRevenue = BigDecimal.ZERO;
        BigDecimal overdueRevenue = BigDecimal.ZERO;

        for (User u : allUsers) {
            Subscription sub = subByUserId.get(u.getId());
            SubscriptionStatus status = sub != null ? sub.getStatus() : SubscriptionStatus.NONE;
            subscriptionStatusCounts.merge(status.name(), 1L, Long::sum);

            String planLabel = sub != null && sub.getPlanName() != null && !sub.getPlanName().isBlank()
                    ? sub.getPlanName()
                    : "Sem assinatura";
            planBreakdown.merge(planLabel, 1L, Long::sum);

            PaymentMethod pm = sub != null && sub.getPaymentMethod() != null ? sub.getPaymentMethod() : PaymentMethod.NONE;
            paymentMethodBreakdown.merge(pm.name(), 1L, Long::sum);

            if (sub != null && sub.getMonthlyPrice() != null) {
                if (status == SubscriptionStatus.ACTIVE) {
                    monthlyRecurringRevenue = monthlyRecurringRevenue.add(sub.getMonthlyPrice());
                } else if (status == SubscriptionStatus.OVERDUE) {
                    overdueRevenue = overdueRevenue.add(sub.getMonthlyPrice());
                }
            }
        }

        // Localização dos prestadores e usuários
        Map<String, Long> locationCounts = new HashMap<>();
        long totalProfileViews = 0;
        long totalContactClicks = 0;
        for (Profile p : allProfiles) {
            totalProfileViews += p.getProfileViews();
            totalContactClicks += p.getContactClicks();
            String loc = buildLocationLabel(p.getRegion(), p.getCity());
            locationCounts.merge(loc, 1L, Long::sum);
        }

        List<Map<String, Object>> topLocations = locationCounts.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed().thenComparing(Map.Entry.comparingByKey()))
                .limit(8)
                .map(e -> Map.<String, Object>of("location", e.getKey(), "count", e.getValue()))
                .toList();

        // Métricas da plataforma
        long totalServices = serviceOfferingRepository.count();
        long totalConversations = conversationRepository.count();
        long totalMessages = messageRepository.count();
        List<Review> allReviews = reviewRepository.findAll();
        long totalReviews = allReviews.size();
        double averageRating = allReviews.isEmpty()
                ? 0.0
                : BigDecimal.valueOf(allReviews.stream().mapToInt(Review::getRating).average().orElse(0.0))
                        .setScale(2, RoundingMode.HALF_UP)
                        .doubleValue();
        long openReports = reportRepository.countByStatus(ReportStatus.OPEN);

        // Métricas de acessos
        long totalAccesses = accessLogRepository.count();
        long accessesToday = accessLogRepository.countByCreatedAtAfter(startOfToday);
        long accessesLast7d = accessLogRepository.countByCreatedAtAfter(last7d);
        long accessesLast30d = accessLogRepository.countByCreatedAtAfter(last30d);
        long loginsToday = accessLogRepository.countByEventTypeAndCreatedAtAfter("LOGIN", startOfToday)
                + accessLogRepository.countByEventTypeAndCreatedAtAfter("SOCIAL_LOGIN", startOfToday);
        long activeUsersLast24h = allUsers.stream()
                .filter(u -> u.getLastAccessAt() != null && !u.getLastAccessAt().isBefore(last24h))
                .count();
        long activeUsersLast7d = allUsers.stream()
                .filter(u -> u.getLastAccessAt() != null && !u.getLastAccessAt().isBefore(last7d))
                .count();
        long totalLogins = allUsers.stream().mapToLong(User::getLoginCount).sum();

        List<AccessLog> recentLogs7d = accessLogRepository.findByCreatedAtAfterOrderByCreatedAtDesc(last7d);

        // Série diária dos últimos 7 dias
        LocalDate today = LocalDate.now(RECIFE_ZONE);
        Map<LocalDate, Long> dailyCounts = new LinkedHashMap<>();
        for (int i = 6; i >= 0; i--) {
            dailyCounts.put(today.minusDays(i), 0L);
        }
        Map<String, Long> deviceCounts = new LinkedHashMap<>();
        deviceCounts.put("DESKTOP", 0L);
        deviceCounts.put("MOBILE", 0L);
        deviceCounts.put("TABLET", 0L);
        deviceCounts.put("BOT", 0L);
        deviceCounts.put("UNKNOWN", 0L);

        Map<String, Long> pageCounts = new HashMap<>();

        for (AccessLog log : recentLogs7d) {
            LocalDate day = log.getCreatedAt().atZone(RECIFE_ZONE).toLocalDate();
            if (dailyCounts.containsKey(day)) {
                dailyCounts.merge(day, 1L, Long::sum);
            }
            String device = log.getDeviceType() != null ? log.getDeviceType() : "UNKNOWN";
            deviceCounts.merge(device, 1L, Long::sum);

            if ("PAGE_VIEW".equals(log.getEventType()) && log.getPath() != null && !log.getPath().isBlank()) {
                pageCounts.merge(log.getPath(), 1L, Long::sum);
            }
        }

        List<Map<String, Object>> dailyAccessSeries = dailyCounts.entrySet().stream()
                .map(e -> Map.<String, Object>of(
                        "date", e.getKey().toString(),
                        "label", e.getKey().format(DAY_LABEL_FORMAT),
                        "count", e.getValue()
                ))
                .toList();

        List<Map<String, Object>> topPages = pageCounts.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed().thenComparing(Map.Entry.comparingByKey()))
                .limit(8)
                .map(e -> Map.<String, Object>of("path", e.getKey(), "count", e.getValue()))
                .toList();

        Map<String, Object> usersSummary = new LinkedHashMap<>();
        usersSummary.put("totalUsers", totalUsers);
        usersSummary.put("totalProfiles", totalProfiles);
        usersSummary.put("clients", totalClients);
        usersSummary.put("providers", totalProviders);
        usersSummary.put("admins", totalAdmins);
        usersSummary.put("activeAccounts", activeAccounts);
        usersSummary.put("suspendedAccounts", suspendedAccounts);
        usersSummary.put("publishedProviders", publishedProviders);
        usersSummary.put("newToday", newUsersToday);
        usersSummary.put("newLast7d", newUsersLast7d);
        usersSummary.put("newLast30d", newUsersLast30d);

        Map<String, Object> subscriptionsSummary = new LinkedHashMap<>();
        subscriptionsSummary.put("active", subscriptionStatusCounts.get("ACTIVE"));
        subscriptionsSummary.put("inactive", subscriptionStatusCounts.get("INACTIVE"));
        subscriptionsSummary.put("canceled", subscriptionStatusCounts.get("CANCELED"));
        subscriptionsSummary.put("overdue", subscriptionStatusCounts.get("OVERDUE"));
        subscriptionsSummary.put("none", subscriptionStatusCounts.get("NONE"));
        subscriptionsSummary.put("monthlyRecurringRevenue", monthlyRecurringRevenue);
        subscriptionsSummary.put("overdueRevenue", overdueRevenue);
        subscriptionsSummary.put("byPlan", planBreakdown);
        subscriptionsSummary.put("byPaymentMethod", paymentMethodBreakdown);

        Map<String, Object> accessSummary = new LinkedHashMap<>();
        accessSummary.put("totalAccesses", totalAccesses);
        accessSummary.put("accessesToday", accessesToday);
        accessSummary.put("accessesLast7d", accessesLast7d);
        accessSummary.put("accessesLast30d", accessesLast30d);
        accessSummary.put("loginsToday", loginsToday);
        accessSummary.put("totalLogins", totalLogins);
        accessSummary.put("activeUsersLast24h", activeUsersLast24h);
        accessSummary.put("activeUsersLast7d", activeUsersLast7d);
        accessSummary.put("dailySeries", dailyAccessSeries);
        accessSummary.put("byDevice", deviceCounts);
        accessSummary.put("topPages", topPages);

        Map<String, Object> platformSummary = new LinkedHashMap<>();
        platformSummary.put("totalServices", totalServices);
        platformSummary.put("totalConversations", totalConversations);
        platformSummary.put("totalMessages", totalMessages);
        platformSummary.put("totalReviews", totalReviews);
        platformSummary.put("averageRating", averageRating);
        platformSummary.put("openReports", openReports);
        platformSummary.put("totalProfileViews", totalProfileViews);
        platformSummary.put("totalContactClicks", totalContactClicks);

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("users", usersSummary);
        payload.put("subscriptions", subscriptionsSummary);
        payload.put("access", accessSummary);
        payload.put("platform", platformSummary);
        payload.put("topLocations", topLocations);

        return ApiResponse.ok(payload);
    }

    @GetMapping("/subscriptions")
    @Transactional(readOnly = true)
    public ApiResponse<List<AdminDtos.SubscriptionRowResponse>> listSubscriptions(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String paymentMethod,
            @RequestParam(required = false) String planCode,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) String q
    ) {
        List<User> allUsers = userRepository.findAll();
        Map<UUID, Profile> profileByUserId = profileRepository.findAll().stream()
                .collect(Collectors.toMap(p -> p.getUser().getId(), Function.identity(), (a, b) -> a));
        Map<UUID, Subscription> subByUserId = subscriptionRepository.findAll().stream()
                .collect(Collectors.toMap(s -> s.getUser().getId(), Function.identity(), (a, b) -> a));

        String statusFilter = normalizeFilter(status);
        String roleFilter = normalizeFilter(role);
        String pmFilter = normalizeFilter(paymentMethod);
        String planFilter = normalizeFilter(planCode);
        String locFilter = normalizeFilter(location);
        String queryFilter = normalizeFilter(q);

        List<AdminDtos.SubscriptionRowResponse> rows = allUsers.stream()
                .sorted(Comparator.comparing(User::getCreatedAt).reversed())
                .map(u -> toSubscriptionRow(u, profileByUserId.get(u.getId()), subByUserId.get(u.getId())))
                .filter(row -> statusFilter == null || row.subscriptionStatus().equalsIgnoreCase(statusFilter))
                .filter(row -> roleFilter == null || row.role().equalsIgnoreCase(roleFilter))
                .filter(row -> pmFilter == null || row.paymentMethod().equalsIgnoreCase(pmFilter))
                .filter(row -> planFilter == null || row.planCode().equalsIgnoreCase(planFilter))
                .filter(row -> locFilter == null || containsIgnoreCase(
                        String.join(" ",
                                safe(row.city()),
                                safe(row.region()),
                                safe(row.serviceArea()),
                                safe(row.billingLocation())),
                        locFilter
                ))
                .filter(row -> queryFilter == null || containsIgnoreCase(
                        String.join(" ",
                                safe(row.name()),
                                safe(row.displayName()),
                                safe(row.email()),
                                safe(row.phone()),
                                safe(row.specialty()),
                                safe(row.planName()),
                                safe(row.city()),
                                safe(row.region()),
                                safe(row.billingLocation())),
                        queryFilter
                ))
                .toList();

        return ApiResponse.ok(rows);
    }

    @PutMapping("/subscriptions/{userId}")
    @Transactional
    public ApiResponse<AdminDtos.SubscriptionRowResponse> updateSubscription(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID userId,
            @Valid @RequestBody AdminDtos.UpdateSubscriptionRequest request,
            HttpServletRequest httpRequest
    ) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado."));
        Profile profile = profileRepository.findByUserId(userId).orElse(null);

        Subscription sub = subscriptionRepository.findByUserId(userId).orElseGet(() -> {
            Subscription created = new Subscription();
            created.setUser(user);
            return created;
        });

        SubscriptionStatus previousStatus = sub.getStatus();
        SubscriptionStatus newStatus = request.status();
        Instant now = Instant.now();

        sub.setStatus(newStatus);

        if (newStatus == SubscriptionStatus.NONE) {
            sub.setPlanCode("NONE");
            sub.setPlanName("Sem assinatura");
            sub.setMonthlyPrice(BigDecimal.ZERO);
            sub.setBillingCycle(BillingCycle.NONE);
            sub.setPaymentMethod(PaymentMethod.NONE);
            sub.setBillingLocation(trimToNull(request.billingLocation()));
            sub.setStartedAt(null);
            sub.setNextBillingAt(null);
            sub.setCanceledAt(null);
        } else {
            String planCode = request.planCode() != null && !request.planCode().isBlank()
                    ? request.planCode().trim().toUpperCase(Locale.ROOT)
                    : (sub.getPlanCode() == null || "NONE".equals(sub.getPlanCode()) ? "STARTER" : sub.getPlanCode());
            String planName = request.planName() != null && !request.planName().isBlank()
                    ? request.planName().trim()
                    : defaultPlanName(planCode);
            BigDecimal price = request.monthlyPrice() != null
                    ? request.monthlyPrice()
                    : defaultPlanPrice(planCode);
            BillingCycle cycle = request.billingCycle() != null && request.billingCycle() != BillingCycle.NONE
                    ? request.billingCycle()
                    : (sub.getBillingCycle() == BillingCycle.NONE ? BillingCycle.MONTHLY : sub.getBillingCycle());
            PaymentMethod pm = request.paymentMethod() != null ? request.paymentMethod() : PaymentMethod.NONE;

            sub.setPlanCode(planCode);
            sub.setPlanName(planName);
            sub.setMonthlyPrice(price);
            sub.setBillingCycle(cycle);
            sub.setPaymentMethod(pm);
            sub.setBillingLocation(trimToNull(request.billingLocation()));

            if (request.startedAt() != null) {
                sub.setStartedAt(request.startedAt());
            } else if (sub.getStartedAt() == null && newStatus == SubscriptionStatus.ACTIVE) {
                sub.setStartedAt(now);
            }

            if (request.nextBillingAt() != null) {
                sub.setNextBillingAt(request.nextBillingAt());
            } else if (sub.getNextBillingAt() == null && newStatus == SubscriptionStatus.ACTIVE) {
                sub.setNextBillingAt(now.plus(30, ChronoUnit.DAYS));
            }

            if (request.lastPaymentAt() != null) {
                sub.setLastPaymentAt(request.lastPaymentAt());
            } else if (newStatus == SubscriptionStatus.ACTIVE && previousStatus != SubscriptionStatus.ACTIVE && sub.getLastPaymentAt() == null) {
                sub.setLastPaymentAt(now);
            }

            if (newStatus == SubscriptionStatus.CANCELED) {
                if (sub.getCanceledAt() == null) {
                    sub.setCanceledAt(now);
                }
            } else {
                sub.setCanceledAt(null);
            }
        }

        sub.setNotes(trimToNull(request.notes()));
        sub.setUpdatedBy(principal.id());
        sub.setUpdatedAt(now);
        sub = subscriptionRepository.save(sub);

        // Permite atualizar também a localização do prestador/usuário diretamente pelo painel admin
        if (profile != null) {
            boolean profileChanged = false;
            if (request.providerCity() != null && !request.providerCity().isBlank()) {
                profile.setCity(request.providerCity().trim());
                profileChanged = true;
            }
            if (request.providerRegion() != null) {
                profile.setRegion(trimToNull(request.providerRegion()));
                profileChanged = true;
            }
            if (request.providerServiceArea() != null) {
                profile.setServiceArea(trimToNull(request.providerServiceArea()));
                profileChanged = true;
            }
            if (profileChanged) {
                profile.setUpdatedAt(now);
                profileRepository.save(profile);
            }
        }

        accessTrackingService.recordAdminAction(
                principal.id(),
                "SUBSCRIPTION_UPDATED",
                "/api/v1/admin/subscriptions/" + userId,
                httpRequest,
                "Assinatura de " + user.getName() + " alterada de " + previousStatus + " para " + newStatus + " (" + sub.getPlanName() + ")"
        );

        return ApiResponse.ok(
                "Assinatura atualizada com sucesso.",
                toSubscriptionRow(user, profile, sub)
        );
    }

    @GetMapping("/access-logs")
    @Transactional(readOnly = true)
    public ApiResponse<List<AdminDtos.AccessLogItemResponse>> listAccessLogs(
            @RequestParam(defaultValue = "100") int limit,
            @RequestParam(required = false) String eventType,
            @RequestParam(required = false) String q
    ) {
        int safeLimit = Math.max(1, Math.min(limit, 300));
        PageRequest page = PageRequest.of(0, safeLimit);

        String eventFilter = normalizeFilter(eventType);
        String queryFilter = normalizeFilter(q);

        List<AccessLog> logs = eventFilter != null
                ? accessLogRepository.findByEventTypeOrderByCreatedAtDesc(eventFilter.toUpperCase(Locale.ROOT), page)
                : accessLogRepository.findAllByOrderByCreatedAtDesc(page);

        List<AdminDtos.AccessLogItemResponse> items = logs.stream()
                .filter(l -> queryFilter == null || containsIgnoreCase(
                        String.join(" ",
                                safe(l.getUserName()),
                                safe(l.getUserEmail()),
                                safe(l.getPath()),
                                safe(l.getIpAddress()),
                                safe(l.getLocationHint()),
                                safe(l.getDetails()),
                                safe(l.getEventType())),
                        queryFilter
                ))
                .map(l -> new AdminDtos.AccessLogItemResponse(
                        l.getId(),
                        l.getUserId(),
                        l.getUserName(),
                        l.getUserEmail(),
                        l.getUserRole(),
                        l.getEventType(),
                        l.getPath(),
                        l.getIpAddress(),
                        l.getUserAgent(),
                        l.getDeviceType(),
                        l.getLocationHint(),
                        l.getDetails(),
                        l.getCreatedAt()
                ))
                .toList();

        return ApiResponse.ok(items);
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ApiResponse<AdminDtos.SubscriptionRowResponse> createUser(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AdminDtos.CreateAdminAccountRequest request,
            HttpServletRequest httpRequest
    ) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        String phone = trimToNull(request.phone());

        if (userRepository.existsByEmail(email)) {
            throw new BusinessRuleException("Já existe uma conta cadastrada com este e-mail.");
        }
        if (phone != null && userRepository.existsByPhone(phone)) {
            throw new BusinessRuleException("Já existe uma conta cadastrada com este telefone.");
        }

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPhone(phone);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(request.role());
        user.setContactVerified(true);
        user = userRepository.save(user);

        Profile profile = new Profile();
        profile.setUser(user);
        profile.setDisplayName(user.getName());
        profile.setProfileType(request.role() == UserRole.PROVIDER ? ProfileType.PROVIDER : ProfileType.CLIENT);
        profile.setCity(request.city() != null && !request.city().isBlank() ? request.city().trim() : "Camaragibe, PE");
        profile.setRegion(request.region() != null && !request.region().isBlank() ? request.region().trim() : "Aldeia dos Camarás");
        profile.setServiceArea(trimToNull(request.serviceArea()));
        profile.setSpecialty(trimToNull(request.specialty()));
        profile.setLatitude(-7.9735);
        profile.setLongitude(-34.9965);
        profile.setPublished(request.role() == UserRole.PROVIDER);
        profile = profileRepository.save(profile);

        Subscription sub = null;
        if (request.subscriptionStatus() != null && request.subscriptionStatus() != SubscriptionStatus.NONE) {
            Instant now = Instant.now();
            sub = new Subscription();
            sub.setUser(user);
            sub.setStatus(request.subscriptionStatus());
            String planCode = request.planCode() != null && !request.planCode().isBlank()
                    ? request.planCode().trim().toUpperCase(Locale.ROOT)
                    : "STARTER";
            sub.setPlanCode(planCode);
            sub.setPlanName(request.planName() != null && !request.planName().isBlank()
                    ? request.planName().trim()
                    : defaultPlanName(planCode));
            sub.setMonthlyPrice(request.monthlyPrice() != null ? request.monthlyPrice() : defaultPlanPrice(planCode));
            sub.setBillingCycle(request.billingCycle() != null && request.billingCycle() != BillingCycle.NONE
                    ? request.billingCycle()
                    : BillingCycle.MONTHLY);
            sub.setPaymentMethod(request.paymentMethod() != null ? request.paymentMethod() : PaymentMethod.PIX);
            sub.setBillingLocation(trimToNull(request.billingLocation()) != null
                    ? trimToNull(request.billingLocation())
                    : buildLocationLabel(profile.getRegion(), profile.getCity()));
            sub.setStartedAt(now);
            sub.setNextBillingAt(now.plus(30, ChronoUnit.DAYS));
            if (request.subscriptionStatus() == SubscriptionStatus.ACTIVE) {
                sub.setLastPaymentAt(now);
            }
            if (request.subscriptionStatus() == SubscriptionStatus.CANCELED) {
                sub.setCanceledAt(now);
            }
            sub.setUpdatedBy(principal.id());
            sub = subscriptionRepository.save(sub);
        }

        accessTrackingService.recordAdminAction(
                principal.id(),
                "ADMIN_ACTION",
                "/api/v1/admin/users",
                httpRequest,
                "Nova conta criada (" + user.getRole() + "): " + user.getName() + " <" + user.getEmail() + ">"
        );

        return ApiResponse.ok("Conta criada com sucesso.", toSubscriptionRow(user, profile, sub));
    }

    @PatchMapping("/users/{userId}/role")
    @Transactional
    public ApiResponse<Map<String, Object>> updateUserRole(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID userId,
            @Valid @RequestBody AdminDtos.UpdateUserRoleRequest request,
            HttpServletRequest httpRequest
    ) {
        if (principal.id().equals(userId) && request.role() != UserRole.ADMIN) {
            throw new BusinessRuleException("Você não pode remover seu próprio acesso de administrador.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado."));

        if (isMasterAdmin(user) && request.role() != UserRole.ADMIN) {
            throw new BusinessRuleException("O administrador principal não pode perder o papel de administrador.");
        }

        UserRole oldRole = user.getRole();
        user.setRole(request.role());
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);

        profileRepository.findByUserId(userId).ifPresent(profile -> {
            if (request.role() == UserRole.PROVIDER) {
                profile.setProfileType(ProfileType.PROVIDER);
            } else if (request.role() == UserRole.CLIENT) {
                profile.setProfileType(ProfileType.CLIENT);
            }
            profile.setUpdatedAt(Instant.now());
            profileRepository.save(profile);
        });

        accessTrackingService.recordAdminAction(
                principal.id(),
                "ADMIN_ACTION",
                "/api/v1/admin/users/" + userId + "/role",
                httpRequest,
                "Papel de " + user.getName() + " alterado de " + oldRole + " para " + request.role()
        );

        return ApiResponse.ok("Papel da conta atualizado.", Map.of("id", user.getId(), "role", user.getRole().name()));
    }

    @PutMapping("/users/{userId}")
    @Transactional
    public ApiResponse<AdminDtos.SubscriptionRowResponse> updateUser(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID userId,
            @Valid @RequestBody AdminDtos.UpdateAdminAccountRequest request,
            HttpServletRequest httpRequest
    ) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado."));

        boolean targetIsMaster = isMasterAdmin(user);
        boolean actorIsSelf = principal.id().equals(userId);

        if (targetIsMaster) {
            if (!actorIsSelf) {
                throw new BusinessRuleException("Apenas o administrador principal pode editar sua própria conta.");
            }
            if (request.role() != UserRole.ADMIN) {
                throw new BusinessRuleException("O administrador principal não pode perder o papel de administrador.");
            }
            if (request.accountStatus() != AccountStatus.ACTIVE) {
                throw new BusinessRuleException("O administrador principal não pode ser suspenso ou desativado.");
            }
        }
        if (actorIsSelf && request.role() != UserRole.ADMIN) {
            throw new BusinessRuleException("Você não pode remover seu próprio acesso de administrador.");
        }
        if (actorIsSelf && request.accountStatus() != AccountStatus.ACTIVE) {
            throw new BusinessRuleException("Você não pode suspender sua própria conta.");
        }

        String nextEmail = trimToNull(request.email());
        if (nextEmail != null) {
            nextEmail = nextEmail.toLowerCase(Locale.ROOT);
            if (!nextEmail.equalsIgnoreCase(safe(user.getEmail())) && userRepository.existsByEmail(nextEmail)) {
                throw new BusinessRuleException("Já existe outra conta cadastrada com este e-mail.");
            }
        }
        if (targetIsMaster && (nextEmail == null || !nextEmail.equalsIgnoreCase(masterAdminEmail))) {
            throw new BusinessRuleException("O e-mail do administrador principal é gerenciado pela configuração do servidor.");
        }

        String nextPhone = trimToNull(request.phone());
        if (nextPhone != null && !nextPhone.equals(user.getPhone()) && userRepository.existsByPhone(nextPhone)) {
            throw new BusinessRuleException("Já existe outra conta cadastrada com este telefone.");
        }

        if (nextEmail == null && nextPhone == null) {
            throw new BusinessRuleException("A conta precisa manter ao menos e-mail ou telefone.");
        }

        Instant now = Instant.now();
        user.setName(request.name().trim());
        user.setEmail(nextEmail);
        user.setPhone(nextPhone);
        user.setRole(request.role());
        user.setStatus(request.accountStatus());
        if (request.newPassword() != null && !request.newPassword().isBlank()) {
            user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        }
        user.setUpdatedAt(now);
        user = userRepository.save(user);

        Profile profile = profileRepository.findByUserId(userId).orElse(null);
        if (profile != null) {
            profile.setDisplayName(user.getName());
            if (request.role() == UserRole.PROVIDER) {
                profile.setProfileType(ProfileType.PROVIDER);
            } else if (request.role() == UserRole.CLIENT) {
                profile.setProfileType(ProfileType.CLIENT);
            } else {
                profile.setProfileType(ProfileType.BOTH);
            }
            if (request.city() != null && !request.city().isBlank()) {
                profile.setCity(request.city().trim());
            }
            if (request.region() != null) {
                profile.setRegion(trimToNull(request.region()));
            }
            if (request.serviceArea() != null) {
                profile.setServiceArea(trimToNull(request.serviceArea()));
            }
            if (request.specialty() != null) {
                profile.setSpecialty(trimToNull(request.specialty()));
            }
            if (request.published() != null) {
                profile.setPublished(request.published());
            }
            profile.setUpdatedAt(now);
            profile = profileRepository.save(profile);
        }

        Subscription sub = subscriptionRepository.findByUserId(userId).orElse(null);

        accessTrackingService.recordAdminAction(
                principal.id(),
                "ADMIN_ACTION",
                "/api/v1/admin/users/" + userId,
                httpRequest,
                "Conta atualizada: " + user.getName() + " (" + user.getRole() + ", " + user.getStatus() + ")"
                        + (request.newPassword() != null && !request.newPassword().isBlank() ? " [senha redefinida]" : "")
        );

        return ApiResponse.ok("Conta atualizada com sucesso.", toSubscriptionRow(user, profile, sub));
    }

    @DeleteMapping("/users/{userId}")
    @Transactional
    public ApiResponse<Map<String, Object>> deleteUser(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID userId,
            HttpServletRequest httpRequest
    ) {
        if (principal.id().equals(userId)) {
            throw new BusinessRuleException("Você não pode excluir sua própria conta.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado."));
        if (isMasterAdmin(user)) {
            throw new BusinessRuleException("O administrador principal não pode ser excluído.");
        }

        String summary = user.getName() + " <" + (user.getEmail() != null ? user.getEmail() : user.getPhone()) + ">";
        userRepository.delete(user);

        accessTrackingService.recordAdminAction(
                principal.id(),
                "ADMIN_ACTION",
                "/api/v1/admin/users/" + userId,
                httpRequest,
                "Conta excluída permanentemente: " + summary
        );

        return ApiResponse.ok("Conta excluída com sucesso.", Map.of("id", userId, "deleted", true));
    }

    private AdminDtos.SubscriptionRowResponse toSubscriptionRow(User u, Profile p, Subscription s) {
        SubscriptionStatus subStatus = s != null ? s.getStatus() : SubscriptionStatus.NONE;
        return new AdminDtos.SubscriptionRowResponse(
                u.getId(),
                p != null ? p.getId() : null,
                s != null ? s.getId() : null,
                u.getName(),
                p != null ? p.getDisplayName() : u.getName(),
                u.getEmail(),
                u.getPhone(),
                u.getRole().name(),
                u.getStatus().name(),
                u.getAuthProvider().name(),
                p != null ? p.getSpecialty() : null,
                p != null && p.isPublished(),
                p != null ? p.getProfileViews() : 0,
                p != null ? p.getContactClicks() : 0,
                p != null ? p.getCity() : null,
                p != null ? p.getRegion() : null,
                p != null ? p.getServiceArea() : null,
                p != null ? p.getLatitude() : null,
                p != null ? p.getLongitude() : null,
                subStatus.name(),
                s != null ? s.getPlanCode() : "NONE",
                s != null ? s.getPlanName() : "Sem assinatura",
                s != null ? s.getMonthlyPrice() : BigDecimal.ZERO,
                s != null ? s.getBillingCycle().name() : BillingCycle.NONE.name(),
                s != null ? s.getPaymentMethod().name() : PaymentMethod.NONE.name(),
                s != null ? s.getBillingLocation() : null,
                s != null ? s.getStartedAt() : null,
                s != null ? s.getNextBillingAt() : null,
                s != null ? s.getLastPaymentAt() : null,
                s != null ? s.getCanceledAt() : null,
                s != null ? s.getNotes() : null,
                u.getLastLoginAt(),
                u.getLastAccessAt(),
                u.getLoginCount(),
                u.getLastIp(),
                u.getCreatedAt(),
                s != null ? s.getUpdatedAt() : null,
                isMasterAdmin(u)
        );
    }

    private boolean isMasterAdmin(User user) {
        return user != null
                && user.getEmail() != null
                && !masterAdminEmail.isBlank()
                && masterAdminEmail.equalsIgnoreCase(user.getEmail().trim());
    }

    private static String defaultPlanName(String planCode) {
        return switch (planCode) {
            case "STARTER" -> "Plano Essencial";
            case "PRO" -> "Plano Profissional";
            case "PREMIUM" -> "Plano Destaque Aldeia";
            case "ENTERPRISE" -> "Plano Empresarial";
            default -> "Sem assinatura";
        };
    }

    private static BigDecimal defaultPlanPrice(String planCode) {
        return switch (planCode) {
            case "STARTER" -> new BigDecimal("29.90");
            case "PRO" -> new BigDecimal("59.90");
            case "PREMIUM" -> new BigDecimal("99.90");
            case "ENTERPRISE" -> new BigDecimal("199.90");
            default -> BigDecimal.ZERO;
        };
    }

    private static String buildLocationLabel(String region, String city) {
        String r = trimToNull(region);
        String c = trimToNull(city);
        if (r != null && c != null) return r + " • " + c;
        if (c != null) return c;
        if (r != null) return r;
        return "Local não informado";
    }

    private static String normalizeFilter(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() || "ALL".equalsIgnoreCase(trimmed) ? null : trimmed;
    }

    private static String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static String safe(String value) {
        return value == null ? "" : value;
    }

    private static boolean containsIgnoreCase(String haystack, String needle) {
        return haystack.toLowerCase(Locale.ROOT).contains(needle.toLowerCase(Locale.ROOT));
    }
}
