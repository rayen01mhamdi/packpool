package com.packpool.api.auth;

public final class AuthInputs {

    private AuthInputs() {
    }

    public record RegisterInput(String email, String password, String fullName,
                                RegistrationType accountType) {
    }

    public record LoginInput(String email, String password) {
    }
}
