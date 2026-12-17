package com.helpaldeia.api.config;

import com.helpaldeia.api.domain.entity.Profile;
import com.helpaldeia.api.domain.entity.User;
import com.helpaldeia.api.domain.enums.AccountStatus;
import com.helpaldeia.api.domain.enums.ProfileType;
import com.helpaldeia.api.domain.enums.UserRole;
import com.helpaldeia.api.repository.ProfileRepository;
import com.helpaldeia.api.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;

@Configuration
public class AdminBootstrapConfig {

    private static final String LEGACY_SEED_ADMIN_EMAIL = "admin@helpaldeia.com.br";

    @Bean
    public ApplicationRunner seedAdminAccount(
            UserRepository userRepository,
            ProfileRepository profileRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.email:helpaldeiaadmin@gmail.com}") String adminEmail,
            @Value("${app.admin.password:aldeiahelp2@26}") String adminPassword
    ) {
        return args -> {
            String normalized = adminEmail.trim().toLowerCase();
            User existing = userRepository.findByEmail(normalized).orElse(null);
            User adminUser;

            if (existing != null) {
                boolean changed = false;
                if (existing.getRole() != UserRole.ADMIN) {
                    existing.setRole(UserRole.ADMIN);
                    changed = true;
                }
                if (existing.getStatus() != AccountStatus.ACTIVE) {
                    existing.setStatus(AccountStatus.ACTIVE);
                    changed = true;
                }
                if (!existing.isContactVerified()) {
                    existing.setContactVerified(true);
                    changed = true;
                }
                if (adminPassword != null && !adminPassword.isBlank()
                        && !passwordEncoder.matches(adminPassword, existing.getPasswordHash())) {
                    existing.setPasswordHash(passwordEncoder.encode(adminPassword));
                    changed = true;
                }
                if (changed) {
                    existing.setUpdatedAt(Instant.now());
                    existing = userRepository.save(existing);
                }
                adminUser = existing;
            } else {
                User admin = new User();
                admin.setName("Administrador Help Aldeia");
                admin.setEmail(normalized);
                admin.setPasswordHash(passwordEncoder.encode(adminPassword));
                admin.setRole(UserRole.ADMIN);
                admin.setStatus(AccountStatus.ACTIVE);
                admin.setContactVerified(true);
                adminUser = userRepository.save(admin);
            }

            if (profileRepository.findByUserId(adminUser.getId()).isEmpty()) {
                Profile profile = new Profile();
                profile.setUser(adminUser);
                profile.setDisplayName(adminUser.getName());
                profile.setProfileType(ProfileType.BOTH);
                profile.setCity("Camaragibe, PE");
                profile.setRegion("Aldeia dos Camarás");
                profile.setLatitude(-7.9735);
                profile.setLongitude(-34.9965);
                profileRepository.save(profile);
            }

            // Revoga privilégios da conta seed antiga caso um novo e-mail admin tenha sido definido
            if (!LEGACY_SEED_ADMIN_EMAIL.equals(normalized)) {
                userRepository.findByEmail(LEGACY_SEED_ADMIN_EMAIL).ifPresent(legacy -> {
                    if (legacy.getRole() == UserRole.ADMIN) {
                        userRepository.delete(legacy);
                    }
                });
            }
        };
    }
}
