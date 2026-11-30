package com.packpool.api.auth;

import com.packpool.api.common.api.ApiException;
import com.packpool.api.user.PlatformRole;
import com.packpool.api.user.User;
import com.packpool.api.user.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class AdminBootstrap implements ApplicationRunner {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;

    public AdminBootstrap(UserRepository users, PasswordEncoder passwordEncoder,
                          @Value("${packpool.admin.bootstrap-email:}") String email,
                          @Value("${packpool.admin.bootstrap-password:}") String password) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.email = email;
        this.password = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (email.isBlank() && password.isBlank()) {
            return;
        }
        if (email.isBlank() || password.length() < 10) {
            throw new IllegalStateException("Set both PACKPOOL_ADMIN_EMAIL and a PACKPOOL_ADMIN_PASSWORD of at least 10 characters");
        }
        users.findByEmail(email.trim().toLowerCase(java.util.Locale.ROOT)).ifPresentOrElse(existing -> {
            if (existing.getPlatformRole() != PlatformRole.ADMIN) {
                throw new IllegalStateException("Bootstrap email already exists but is not an ADMIN account");
            }
        }, () -> users.save(new User(email, passwordEncoder.encode(password), "PackPool Administrator", PlatformRole.ADMIN)));
    }
}
