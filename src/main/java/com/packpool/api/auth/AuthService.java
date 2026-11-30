package com.packpool.api.auth;

import com.packpool.api.common.api.ApiException;
import com.packpool.api.user.PlatformRole;
import com.packpool.api.user.User;
import com.packpool.api.user.UserRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@.]+(\\.[^\\s@.]+)+$");

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final long tokenTtlMinutes;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, JwtEncoder jwtEncoder,
                       @Value("${packpool.security.token-ttl-minutes:120}") long tokenTtlMinutes) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        if (tokenTtlMinutes < 1) {
            throw new IllegalStateException("packpool.security.token-ttl-minutes must be positive");
        }
        this.tokenTtlMinutes = tokenTtlMinutes;
    }

    @Transactional
    public GraphqlViews.AuthPayload register(AuthInputs.RegisterInput input) {
        if (input == null || input.accountType() == null) {
            throw ApiException.badRequest("Account type is required");
        }
        String email = normalizeEmail(input.email());
        String name = requiredText(input.fullName(), "Full name");
        String password = input.password();
        if (password == null || password.length() < 10 || password.length() > 128) {
            throw ApiException.badRequest("Password must contain between 10 and 128 characters");
        }
        if (users.findByEmail(email).isPresent()) {
            throw ApiException.badRequest("An account with this email already exists");
        }
        PlatformRole role = switch (input.accountType()) {
            case BUSINESS_USER -> PlatformRole.BUSINESS_USER;
            case FACTORY_MANAGER -> PlatformRole.FACTORY_MANAGER;
        };
        User user = users.save(new User(email, passwordEncoder.encode(password), name, role));
        return issueToken(user);
    }

    @Transactional(readOnly = true)
    public GraphqlViews.AuthPayload login(AuthInputs.LoginInput input) {
        if (input == null || input.email() == null || input.password() == null) {
            throw ApiException.badRequest("Email and password are required");
        }
        String email = normalizeEmail(input.email());
        User user = users.findByEmail(email)
                .filter(User::isEnabled)
                .filter(candidate -> passwordEncoder.matches(input.password(), candidate.getPasswordHash()))
                .orElseThrow(() -> new ApiException("UNAUTHENTICATED", "Invalid email or password"));
        return issueToken(user);
    }

    public GraphqlViews.AccountView accountView(User user) {
        return new GraphqlViews.AccountView(user.getId().toString(), user.getEmail(), user.getFullName(),
                user.getPhone(), user.getPlatformRole(), user.isEnabled());
    }

    private GraphqlViews.AuthPayload issueToken(User user) {
        Instant issuedAt = Instant.now();
        Instant expiresAt = issuedAt.plus(tokenTtlMinutes, ChronoUnit.MINUTES);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("packpool-api")
                .issuedAt(issuedAt)
                .expiresAt(expiresAt)
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .claim("role", user.getPlatformRole().name())
                .build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new GraphqlViews.AuthPayload(token, expiresAt.toString(), accountView(user));
    }

    private static String normalizeEmail(String email) {
        if (email == null || email.length() > 255) {
            throw ApiException.badRequest("A valid email address is required");
        }
        String normalized = email.trim().toLowerCase(Locale.ROOT);
        if (!EMAIL_PATTERN.matcher(normalized).matches()) {
            throw ApiException.badRequest("A valid email address is required");
        }
        return normalized;
    }

    private static String requiredText(String value, String field) {
        if (value == null || value.isBlank()) {
            throw ApiException.badRequest(field + " is required");
        }
        return value.trim();
    }
}
