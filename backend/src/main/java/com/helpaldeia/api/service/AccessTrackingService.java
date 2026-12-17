package com.helpaldeia.api.service;

import com.helpaldeia.api.domain.entity.AccessLog;
import com.helpaldeia.api.domain.entity.Profile;
import com.helpaldeia.api.domain.entity.User;
import com.helpaldeia.api.repository.AccessLogRepository;
import com.helpaldeia.api.repository.ProfileRepository;
import com.helpaldeia.api.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

@Service
public class AccessTrackingService {

    private final AccessLogRepository accessLogRepository;
    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;

    public AccessTrackingService(
            AccessLogRepository accessLogRepository,
            UserRepository userRepository,
            ProfileRepository profileRepository
    ) {
        this.accessLogRepository = accessLogRepository;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
    }

    @Transactional
    public void recordAuthEvent(User user, Profile profile, String eventType, HttpServletRequest request, String details) {
        Instant now = Instant.now();
        String ip = extractClientIp(request);
        String ua = extractUserAgent(request);

        user.setLastAccessAt(now);
        if ("LOGIN".equals(eventType) || "SOCIAL_LOGIN".equals(eventType) || "REGISTER".equals(eventType)) {
            user.setLastLoginAt(now);
            user.setLoginCount(user.getLoginCount() + 1);
        }
        if (ip != null && !ip.isBlank()) {
            user.setLastIp(ip);
        }
        userRepository.save(user);

        AccessLog log = new AccessLog();
        log.setUserId(user.getId());
        log.setUserName(user.getName());
        log.setUserEmail(user.getEmail() != null ? user.getEmail() : user.getPhone());
        log.setUserRole(user.getRole().name());
        log.setEventType(eventType);
        log.setPath(request != null ? truncate(request.getRequestURI(), 255) : null);
        log.setIpAddress(ip);
        log.setUserAgent(ua);
        log.setDeviceType(detectDeviceType(ua));
        log.setLocationHint(formatLocation(profile));
        log.setDetails(details);
        log.setCreatedAt(now);
        accessLogRepository.save(log);
    }

    @Transactional
    public void recordPageView(UUID userId, String path, HttpServletRequest request) {
        Instant now = Instant.now();
        String ip = extractClientIp(request);
        String ua = extractUserAgent(request);

        AccessLog log = new AccessLog();
        log.setEventType("PAGE_VIEW");
        log.setPath(truncate(path, 255));
        log.setIpAddress(ip);
        log.setUserAgent(ua);
        log.setDeviceType(detectDeviceType(ua));
        log.setCreatedAt(now);

        if (userId != null) {
            userRepository.findById(userId).ifPresent(user -> {
                user.setLastAccessAt(now);
                if (ip != null && !ip.isBlank()) {
                    user.setLastIp(ip);
                }
                userRepository.save(user);

                log.setUserId(user.getId());
                log.setUserName(user.getName());
                log.setUserEmail(user.getEmail() != null ? user.getEmail() : user.getPhone());
                log.setUserRole(user.getRole().name());

                profileRepository.findByUserId(user.getId())
                        .ifPresent(profile -> log.setLocationHint(formatLocation(profile)));
            });
        }

        accessLogRepository.save(log);
    }

    @Transactional
    public void recordAdminAction(UUID actorUserId, String eventType, String path, HttpServletRequest request, String details) {
        Instant now = Instant.now();
        String ip = extractClientIp(request);
        String ua = extractUserAgent(request);

        AccessLog log = new AccessLog();
        log.setEventType(eventType);
        log.setPath(truncate(path, 255));
        log.setIpAddress(ip);
        log.setUserAgent(ua);
        log.setDeviceType(detectDeviceType(ua));
        log.setDetails(details);
        log.setCreatedAt(now);

        if (actorUserId != null) {
            userRepository.findById(actorUserId).ifPresent(actor -> {
                actor.setLastAccessAt(now);
                userRepository.save(actor);
                log.setUserId(actor.getId());
                log.setUserName(actor.getName());
                log.setUserEmail(actor.getEmail() != null ? actor.getEmail() : actor.getPhone());
                log.setUserRole(actor.getRole().name());
                profileRepository.findByUserId(actor.getId())
                        .ifPresent(profile -> log.setLocationHint(formatLocation(profile)));
            });
        }

        accessLogRepository.save(log);
    }

    private String formatLocation(Profile profile) {
        if (profile == null) return null;
        String region = profile.getRegion();
        String city = profile.getCity();
        if (region != null && !region.isBlank() && city != null && !city.isBlank()) {
            return truncate(region.trim() + " - " + city.trim(), 150);
        }
        if (city != null && !city.isBlank()) return truncate(city.trim(), 150);
        if (region != null && !region.isBlank()) return truncate(region.trim(), 150);
        return null;
    }

    public static String extractClientIp(HttpServletRequest request) {
        if (request == null) return null;
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            String first = forwarded.split(",")[0].trim();
            return truncate(first, 64);
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return truncate(realIp.trim(), 64);
        }
        return truncate(request.getRemoteAddr(), 64);
    }

    public static String extractUserAgent(HttpServletRequest request) {
        if (request == null) return null;
        return truncate(request.getHeader("User-Agent"), 300);
    }

    public static String detectDeviceType(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) return "UNKNOWN";
        String ua = userAgent.toLowerCase(Locale.ROOT);
        if (ua.contains("bot") || ua.contains("crawl") || ua.contains("spider") || ua.contains("curl")) {
            return "BOT";
        }
        if (ua.contains("ipad") || ua.contains("tablet")) {
            return "TABLET";
        }
        if (ua.contains("mobile") || ua.contains("android") || ua.contains("iphone") || ua.contains("ipod")) {
            return "MOBILE";
        }
        return "DESKTOP";
    }

    private static String truncate(String value, int max) {
        if (value == null) return null;
        return value.length() <= max ? value : value.substring(0, max);
    }
}
