package com.helpaldeia.api.repository;

import com.helpaldeia.api.domain.entity.User;
import com.helpaldeia.api.domain.enums.AuthProvider;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);
    Optional<User> findByPhone(String phone);
    Optional<User> findByAuthProviderAndProviderSubject(AuthProvider authProvider, String providerSubject);
    boolean existsByEmail(String email);
    boolean existsByPhone(String phone);
}
