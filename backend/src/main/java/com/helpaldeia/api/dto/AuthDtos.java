package com.helpaldeia.api.dto;

import com.helpaldeia.api.domain.enums.AuthProvider;
import com.helpaldeia.api.domain.enums.UserRole;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank String name,
            String email,
            String phone,
            @NotBlank @Size(min = 6, message = "A senha deve ter pelo menos 6 caracteres") String password,
            UserRole role
    ) {}

    public record LoginRequest(
            @NotBlank String identifier, // e-mail ou telefone
            @NotBlank String password
    ) {}

    public record SocialAuthRequest(
            @NotNull AuthProvider provider,
            @NotBlank String idToken,
            String name,
            UserRole role
    ) {}

    public record SocialProvidersConfig(
            boolean googleEnabled,
            String googleClientId,
            boolean appleEnabled,
            String appleClientId
    ) {}

    public record ChooseRoleRequest(
            @NotNull UserRole role
    ) {}

    public record UserInfo(
            UUID id,
            UUID profileId,
            String name,
            String email,
            String phone,
            UserRole role,
            String city,
            String avatarUrl
    ) {}

    public record AuthResponse(
            String accessToken,
            UserInfo user,
            boolean newUser
    ) {
        public AuthResponse(String accessToken, UserInfo user) {
            this(accessToken, user, false);
        }
    }
}
