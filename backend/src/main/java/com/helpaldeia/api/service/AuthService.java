package com.helpaldeia.api.service;

import com.helpaldeia.api.common.BusinessRuleException;
import com.helpaldeia.api.common.ResourceNotFoundException;
import com.helpaldeia.api.domain.entity.Profile;
import com.helpaldeia.api.domain.entity.User;
import com.helpaldeia.api.domain.enums.AccountStatus;
import com.helpaldeia.api.domain.enums.ProfileType;
import com.helpaldeia.api.domain.enums.UserRole;
import com.helpaldeia.api.dto.AuthDtos;
import com.helpaldeia.api.repository.ProfileRepository;
import com.helpaldeia.api.repository.UserRepository;
import com.helpaldeia.api.security.JwtService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final SocialTokenVerifierService socialTokenVerifierService;
    private final AccessTrackingService accessTrackingService;

    public AuthService(
            UserRepository userRepository,
            ProfileRepository profileRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            SocialTokenVerifierService socialTokenVerifierService,
            AccessTrackingService accessTrackingService
    ) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.socialTokenVerifierService = socialTokenVerifierService;
        this.accessTrackingService = accessTrackingService;
    }

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest request, HttpServletRequest httpRequest) {
        String email = request.email() != null && !request.email().isBlank() ? request.email().trim().toLowerCase() : null;
        String phone = request.phone() != null && !request.phone().isBlank() ? request.phone().trim() : null;

        if (email == null && phone == null) {
            throw new BusinessRuleException("Informe e-mail ou telefone para criar a conta.");
        }
        if (email != null && userRepository.existsByEmail(email)) {
            throw new BusinessRuleException("Já existe uma conta cadastrada com este e-mail.");
        }
        if (phone != null && userRepository.existsByPhone(phone)) {
            throw new BusinessRuleException("Já existe uma conta cadastrada com este telefone.");
        }

        UserRole role = request.role() == UserRole.PROVIDER ? UserRole.PROVIDER : UserRole.CLIENT;

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPhone(phone);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(role);
        user = userRepository.save(user);

        Profile profile = new Profile();
        profile.setUser(user);
        profile.setDisplayName(user.getName());
        profile.setProfileType(role == UserRole.PROVIDER ? ProfileType.PROVIDER : ProfileType.CLIENT);
        profile.setCity("Camaragibe, PE");
        profile.setRegion("Aldeia dos Camarás");
        profile.setLatitude(-7.9735);
        profile.setLongitude(-34.9965);
        profile = profileRepository.save(profile);

        accessTrackingService.recordAuthEvent(user, profile, "REGISTER", httpRequest, "Novo cadastro (" + role.name() + ")");

        return buildAuthResponse(user, profile, true);
    }

    @Transactional
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request, HttpServletRequest httpRequest) {
        String id = request.identifier().trim();
        User user = userRepository.findByEmail(id.toLowerCase())
                .or(() -> userRepository.findByPhone(id))
                .orElseThrow(() -> new BusinessRuleException("E-mail/telefone ou senha inválidos."));

        if (user.getStatus() != AccountStatus.ACTIVE) {
            throw new BusinessRuleException("Esta conta está suspensa ou desativada.");
        }
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BusinessRuleException("E-mail/telefone ou senha inválidos.");
        }

        Profile profile = profileRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Perfil não encontrado."));

        accessTrackingService.recordAuthEvent(user, profile, "LOGIN", httpRequest, "Login por e-mail/telefone");

        return buildAuthResponse(user, profile, false);
    }

    public AuthDtos.SocialProvidersConfig getSocialProvidersConfig() {
        return socialTokenVerifierService.getProvidersConfig();
    }

    @Transactional
    public AuthDtos.AuthResponse socialLogin(AuthDtos.SocialAuthRequest request, HttpServletRequest httpRequest) {
        SocialTokenVerifierService.VerifiedSocialIdentity identity =
                socialTokenVerifierService.verify(request.provider(), request.idToken(), request.name());

        User existing = userRepository
                .findByAuthProviderAndProviderSubject(identity.provider(), identity.subject())
                .or(() -> identity.email() != null ? userRepository.findByEmail(identity.email()) : Optional.empty())
                .orElse(null);

        if (existing != null) {
            if (existing.getStatus() != AccountStatus.ACTIVE) {
                throw new BusinessRuleException("Esta conta está suspensa ou desativada.");
            }
            if (existing.getProviderSubject() == null) {
                existing.setAuthProvider(identity.provider());
                existing.setProviderSubject(identity.subject());
                existing.setContactVerified(true);
                existing.setUpdatedAt(Instant.now());
                userRepository.save(existing);
            }
            Profile profile = profileRepository.findByUserId(existing.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Perfil não encontrado."));
            if (profile.getAvatarUrl() == null && identity.avatarUrl() != null && !identity.avatarUrl().isBlank()) {
                profile.setAvatarUrl(identity.avatarUrl());
                profile.setUpdatedAt(Instant.now());
                profileRepository.save(profile);
            }
            accessTrackingService.recordAuthEvent(existing, profile, "SOCIAL_LOGIN", httpRequest, "Login social via " + identity.provider());
            return buildAuthResponse(existing, profile, false);
        }

        String email = identity.email();
        if (email == null || email.isBlank()) {
            throw new BusinessRuleException(
                    "Não foi possível obter o e-mail da conta social para concluir o primeiro cadastro."
            );
        }

        UserRole role = request.role() == UserRole.PROVIDER ? UserRole.PROVIDER : UserRole.CLIENT;

        User user = new User();
        user.setName(identity.name());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString() + UUID.randomUUID()));
        user.setRole(role);
        user.setContactVerified(true);
        user.setAuthProvider(identity.provider());
        user.setProviderSubject(identity.subject());
        user = userRepository.save(user);

        Profile profile = new Profile();
        profile.setUser(user);
        profile.setDisplayName(user.getName());
        profile.setProfileType(role == UserRole.PROVIDER ? ProfileType.PROVIDER : ProfileType.CLIENT);
        profile.setAvatarUrl(identity.avatarUrl());
        profile.setCity("Camaragibe, PE");
        profile.setRegion("Aldeia dos Camarás");
        profile.setLatitude(-7.9735);
        profile.setLongitude(-34.9965);
        profile = profileRepository.save(profile);

        accessTrackingService.recordAuthEvent(user, profile, "REGISTER", httpRequest, "Cadastro social via " + identity.provider());

        return buildAuthResponse(user, profile, true);
    }

    @Transactional(readOnly = true)
    public AuthDtos.UserInfo getCurrentUser(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado."));
        Profile profile = profileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Perfil não encontrado."));
        return toUserInfo(user, profile);
    }

    @Transactional
    public AuthDtos.AuthResponse chooseRole(UUID userId, UserRole targetRole) {
        if (targetRole == UserRole.ADMIN) {
            throw new BusinessRuleException("Não é possível alterar para administrador por este fluxo.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado."));
        Profile profile = profileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Perfil não encontrado."));

        if (user.getRole() != UserRole.ADMIN) {
            user.setRole(targetRole);
            user.setUpdatedAt(Instant.now());
            userRepository.save(user);
        }

        profile.setProfileType(targetRole == UserRole.PROVIDER ? ProfileType.BOTH : ProfileType.CLIENT);
        profile.setUpdatedAt(Instant.now());
        profileRepository.save(profile);

        return buildAuthResponse(user, profile, false);
    }

    private AuthDtos.AuthResponse buildAuthResponse(User user, Profile profile, boolean newUser) {
        String subject = user.getEmail() != null ? user.getEmail() : user.getPhone();
        String token = jwtService.generateToken(user.getId(), subject, user.getRole());
        return new AuthDtos.AuthResponse(token, toUserInfo(user, profile), newUser);
    }

    private AuthDtos.UserInfo toUserInfo(User user, Profile profile) {
        return new AuthDtos.UserInfo(
                user.getId(),
                profile.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                profile.getCity(),
                profile.getAvatarUrl()
        );
    }
}
