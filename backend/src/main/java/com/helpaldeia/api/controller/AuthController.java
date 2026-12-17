package com.helpaldeia.api.controller;

import com.helpaldeia.api.common.ApiResponse;
import com.helpaldeia.api.dto.AuthDtos;
import com.helpaldeia.api.security.UserPrincipal;
import com.helpaldeia.api.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AuthDtos.AuthResponse> register(
            @Valid @RequestBody AuthDtos.RegisterRequest request,
            HttpServletRequest httpRequest
    ) {
        return ApiResponse.ok("Conta criada com sucesso.", authService.register(request, httpRequest));
    }

    @PostMapping("/login")
    public ApiResponse<AuthDtos.AuthResponse> login(
            @Valid @RequestBody AuthDtos.LoginRequest request,
            HttpServletRequest httpRequest
    ) {
        return ApiResponse.ok("Autenticação realizada.", authService.login(request, httpRequest));
    }

    @GetMapping("/social/providers")
    public ApiResponse<AuthDtos.SocialProvidersConfig> socialProviders() {
        return ApiResponse.ok(authService.getSocialProvidersConfig());
    }

    @PostMapping("/social")
    public ApiResponse<AuthDtos.AuthResponse> socialLogin(
            @Valid @RequestBody AuthDtos.SocialAuthRequest request,
            HttpServletRequest httpRequest
    ) {
        return ApiResponse.ok("Autenticação social realizada.", authService.socialLogin(request, httpRequest));
    }

    @GetMapping("/me")
    public ApiResponse<AuthDtos.UserInfo> me(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(authService.getCurrentUser(principal.id()));
    }

    @PatchMapping("/role")
    public ApiResponse<AuthDtos.AuthResponse> chooseRole(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AuthDtos.ChooseRoleRequest request
    ) {
        return ApiResponse.ok("Perfil atualizado com sucesso.", authService.chooseRole(principal.id(), request.role()));
    }
}
