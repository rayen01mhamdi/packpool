package com.packpool.api.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.packpool.api.common.api.ApiException;
import com.packpool.api.user.PlatformRole;
import com.packpool.api.user.User;
import com.packpool.api.user.UserRepository;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository users;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtEncoder jwtEncoder;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(users, passwordEncoder, jwtEncoder, 120);
    }

    @Test
    void registrationNormalizesEmailHashesPasswordAndIssuesToken() {
        UUID userId = UUID.randomUUID();
        when(users.findByEmail("member@example.test")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("local-password-123")).thenReturn("bcrypt-hash");
        when(users.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", userId);
            return saved;
        });
        when(jwtEncoder.encode(any(JwtEncoderParameters.class))).thenReturn(
                Jwt.withTokenValue("signed-token")
                        .header("alg", "HS256")
                        .subject(userId.toString())
                        .issuedAt(Instant.now())
                        .expiresAt(Instant.now().plusSeconds(7200))
                        .build());

        GraphqlViews.AuthPayload result = authService.register(new AuthInputs.RegisterInput(
                " Member@Example.Test ", "local-password-123", "Local Member", RegistrationType.BUSINESS_USER));

        ArgumentCaptor<User> savedUser = ArgumentCaptor.forClass(User.class);
        verify(users).save(savedUser.capture());
        assertThat(savedUser.getValue().getEmail()).isEqualTo("member@example.test");
        assertThat(savedUser.getValue().getPasswordHash()).isEqualTo("bcrypt-hash");
        assertThat(savedUser.getValue().getPasswordHash()).isNotEqualTo("local-password-123");
        assertThat(result.token()).isEqualTo("signed-token");
        assertThat(result.account().platformRole()).isEqualTo(PlatformRole.BUSINESS_USER);
    }

    @Test
    void registrationRejectsPasswordsShorterThanTenCharacters() {
        assertThatThrownBy(() -> authService.register(new AuthInputs.RegisterInput(
                "member@example.test", "short", "Local Member", RegistrationType.BUSINESS_USER)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("10 and 128");
    }

    @Test
    void registrationDoesNotAllowUnrecognizedOrPrivilegedAccountTypes() {
        assertThatThrownBy(() -> authService.register(new AuthInputs.RegisterInput(
                "admin@example.test", "local-password-123", "Local Admin", null)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Account type");
    }
}
