package com.helpaldeia.api.config;

import com.helpaldeia.api.domain.entity.Profile;
import com.helpaldeia.api.domain.entity.User;
import com.helpaldeia.api.domain.enums.ProfileType;
import com.helpaldeia.api.domain.enums.UserRole;
import com.helpaldeia.api.repository.ProfileRepository;
import com.helpaldeia.api.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class AdminBootstrapConfig {

    @Bean
    public ApplicationRunner seedAdminAccount(
            UserRepository userRepository,
            ProfileRepository profileRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.email:admin@helpaldeia.com.br}") String adminEmail,
            @Value("${app.admin.password:HelpAldeia@2026}") String adminPassword
    ) {
        return args -> {
            String normalized = adminEmail.trim().toLowerCase();
            if (userRepository.existsByEmail(normalized)) {
                return;
            }
            User admin = new User();
            admin.setName("Equipe Help");
            admin.setEmail(normalized);
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.setRole(UserRole.ADMIN);
            admin.setContactVerified(true);
            admin = userRepository.save(admin);

            Profile profile = new Profile();
            profile.setUser(admin);
            profile.setDisplayName("Equipe Help");
            profile.setProfileType(ProfileType.CLIENT);
            profile.setCity("Camaragibe, PE");
            profile.setRegion("Aldeia dos Camarás");
            profileRepository.save(profile);
        };
    }
}
