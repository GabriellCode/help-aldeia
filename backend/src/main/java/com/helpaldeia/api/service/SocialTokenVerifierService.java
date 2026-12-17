package com.helpaldeia.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.helpaldeia.api.common.BusinessRuleException;
import com.helpaldeia.api.domain.enums.AuthProvider;
import com.helpaldeia.api.dto.AuthDtos;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigInteger;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.spec.RSAPublicKeySpec;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class SocialTokenVerifierService {

    private static final String GOOGLE_JWKS_URI = "https://www.googleapis.com/oauth2/v3/certs";
    private static final String APPLE_JWKS_URI = "https://appleid.apple.com/auth/keys";
    private static final Duration JWKS_CACHE_TTL = Duration.ofHours(1);

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String googleClientId;
    private final String appleClientId;
    private final Map<String, CachedJwks> jwksCache = new ConcurrentHashMap<>();

    public SocialTokenVerifierService(
            ObjectMapper objectMapper,
            @Value("${app.oauth.google-client-id:}") String googleClientId,
            @Value("${app.oauth.apple-client-id:}") String appleClientId
    ) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
        this.googleClientId = googleClientId != null ? googleClientId.trim() : "";
        this.appleClientId = appleClientId != null ? appleClientId.trim() : "";
    }

    public AuthDtos.SocialProvidersConfig getProvidersConfig() {
        boolean googleEnabled = !googleClientId.isBlank();
        boolean appleEnabled = !appleClientId.isBlank();
        return new AuthDtos.SocialProvidersConfig(
                googleEnabled,
                googleEnabled ? googleClientId : null,
                appleEnabled,
                appleEnabled ? appleClientId : null
        );
    }

    public VerifiedSocialIdentity verify(AuthProvider provider, String idToken, String fallbackName) {
        if (provider == null || provider == AuthProvider.LOCAL) {
            throw new BusinessRuleException("Provedor de autenticação social inválido.");
        }
        if (idToken == null || idToken.isBlank()) {
            throw new BusinessRuleException("Token de autenticação social ausente.");
        }

        return switch (provider) {
            case GOOGLE -> verifyGoogle(idToken.trim(), fallbackName);
            case APPLE -> verifyApple(idToken.trim(), fallbackName);
            case LOCAL -> throw new BusinessRuleException("Provedor inválido.");
        };
    }

    private VerifiedSocialIdentity verifyGoogle(String idToken, String fallbackName) {
        if (googleClientId.isBlank()) {
            throw new BusinessRuleException(
                    "O login com Google ainda não foi configurado neste servidor. Defina a variável GOOGLE_CLIENT_ID."
            );
        }

        Claims claims = verifySignedJwt(idToken, GOOGLE_JWKS_URI);

        String issuer = claims.getIssuer();
        if (!"https://accounts.google.com".equals(issuer) && !"accounts.google.com".equals(issuer)) {
            throw new BusinessRuleException("Token do Google com emissor inválido.");
        }

        Set<String> audience = claims.getAudience();
        if (audience == null || !audience.contains(googleClientId)) {
            throw new BusinessRuleException("Token do Google não corresponde ao Client ID configurado.");
        }

        Object emailVerifiedClaim = claims.get("email_verified");
        if (Boolean.FALSE.equals(emailVerifiedClaim) || "false".equalsIgnoreCase(String.valueOf(emailVerifiedClaim))) {
            throw new BusinessRuleException("O e-mail da sua conta Google precisa estar verificado.");
        }

        String subject = requireNonBlank(claims.getSubject(), "Identificador da conta Google ausente.");
        String email = requireNonBlank(claims.get("email", String.class), "Não foi possível obter o e-mail da conta Google.")
                .trim().toLowerCase();
        String name = firstNonBlank(claims.get("name", String.class), fallbackName, email.split("@")[0]);
        String avatarUrl = claims.get("picture", String.class);

        return new VerifiedSocialIdentity(AuthProvider.GOOGLE, subject, email, name, avatarUrl);
    }

    private VerifiedSocialIdentity verifyApple(String idToken, String fallbackName) {
        if (appleClientId.isBlank()) {
            throw new BusinessRuleException(
                    "O login com Apple ainda não foi configurado neste servidor. Defina a variável APPLE_CLIENT_ID."
            );
        }

        Claims claims = verifySignedJwt(idToken, APPLE_JWKS_URI);

        if (!"https://appleid.apple.com".equals(claims.getIssuer())) {
            throw new BusinessRuleException("Token da Apple com emissor inválido.");
        }

        Set<String> audience = claims.getAudience();
        if (audience == null || !audience.contains(appleClientId)) {
            throw new BusinessRuleException("Token da Apple não corresponde ao Service ID configurado.");
        }

        String subject = requireNonBlank(claims.getSubject(), "Identificador da conta Apple ausente.");
        String rawEmail = claims.get("email", String.class);
        String email = (rawEmail != null && !rawEmail.isBlank()) ? rawEmail.trim().toLowerCase() : null;
        String defaultName = email != null ? email.split("@")[0] : "Usuário Apple";
        String name = firstNonBlank(fallbackName, defaultName);

        return new VerifiedSocialIdentity(AuthProvider.APPLE, subject, email, name, null);
    }

    private Claims verifySignedJwt(String idToken, String jwksUri) {
        String kid = extractKid(idToken);
        PublicKey publicKey = resolvePublicKey(jwksUri, kid);

        try {
            return Jwts.parser()
                    .verifyWith(publicKey)
                    .build()
                    .parseSignedClaims(idToken)
                    .getPayload();
        } catch (JwtException ex) {
            throw new BusinessRuleException("Token social inválido ou expirado. Tente autenticar novamente.");
        }
    }

    private String extractKid(String jwt) {
        String[] parts = jwt.split("\\.");
        if (parts.length < 2) {
            throw new BusinessRuleException("Formato de token social inválido.");
        }
        try {
            byte[] headerBytes = Base64.getUrlDecoder().decode(parts[0]);
            JsonNode header = objectMapper.readTree(new String(headerBytes, StandardCharsets.UTF_8));
            String kid = header.path("kid").asText("");
            if (kid.isBlank()) {
                throw new BusinessRuleException("Cabeçalho do token social não possui identificador de chave (kid).");
            }
            return kid;
        } catch (BusinessRuleException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BusinessRuleException("Não foi possível ler o cabeçalho do token social.");
        }
    }

    private PublicKey resolvePublicKey(String jwksUri, String kid) {
        CachedJwks cached = jwksCache.get(jwksUri);
        if (cached != null && !cached.isExpired() && cached.keys().containsKey(kid)) {
            return cached.keys().get(kid);
        }

        Map<String, PublicKey> freshKeys = fetchJwks(jwksUri);
        jwksCache.put(jwksUri, new CachedJwks(freshKeys, Instant.now().plus(JWKS_CACHE_TTL)));

        PublicKey key = freshKeys.get(kid);
        if (key == null) {
            throw new BusinessRuleException("Chave pública de assinatura não encontrada para o token informado.");
        }
        return key;
    }

    private Map<String, PublicKey> fetchJwks(String jwksUri) {
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(jwksUri))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new BusinessRuleException("Não foi possível consultar as chaves públicas do provedor de login.");
            }

            JsonNode root = objectMapper.readTree(response.body());
            JsonNode keysNode = root.path("keys");
            Map<String, PublicKey> keys = new HashMap<>();
            KeyFactory keyFactory = KeyFactory.getInstance("RSA");

            for (JsonNode keyNode : keysNode) {
                if (!"RSA".equalsIgnoreCase(keyNode.path("kty").asText())) {
                    continue;
                }
                String kid = keyNode.path("kid").asText("");
                String n = keyNode.path("n").asText("");
                String e = keyNode.path("e").asText("");
                if (kid.isBlank() || n.isBlank() || e.isBlank()) {
                    continue;
                }
                BigInteger modulus = new BigInteger(1, Base64.getUrlDecoder().decode(n));
                BigInteger exponent = new BigInteger(1, Base64.getUrlDecoder().decode(e));
                RSAPublicKeySpec spec = new RSAPublicKeySpec(modulus, exponent);
                keys.put(kid, keyFactory.generatePublic(spec));
            }
            return keys;
        } catch (BusinessRuleException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BusinessRuleException("Erro ao validar assinatura do provedor social: " + ex.getMessage());
        }
    }

    private static String requireNonBlank(String value, String errorMessage) {
        if (value == null || value.isBlank()) {
            throw new BusinessRuleException(errorMessage);
        }
        return value;
    }

    private static String firstNonBlank(String... candidates) {
        for (String candidate : candidates) {
            if (candidate != null && !candidate.isBlank()) {
                return candidate.trim();
            }
        }
        return "Usuário Help Aldeia";
    }

    private record CachedJwks(Map<String, PublicKey> keys, Instant expiresAt) {
        boolean isExpired() {
            return Instant.now().isAfter(expiresAt);
        }
    }

    public record VerifiedSocialIdentity(
            AuthProvider provider,
            String subject,
            String email,
            String name,
            String avatarUrl
    ) {}
}
