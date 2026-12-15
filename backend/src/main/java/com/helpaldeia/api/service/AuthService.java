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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            ProfileRepository profileRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest request) {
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

        return buildAuthResponse(user, profile);
    }

    @Transactional(readOnly = true)
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request) {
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

        return buildAuthResponse(user, profile);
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

        return buildAuthResponse(user, profile);
    }

    private AuthDtos.AuthResponse buildAuthResponse(User user, Profile profile) {
        String subject = user.getEmail() != null ? user.getEmail() : user.getPhone();
        String token = jwtService.generateToken(user.getId(), subject, user.getRole());
        return new AuthDtos.AuthResponse(token, toUserInfo(user, profile));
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
