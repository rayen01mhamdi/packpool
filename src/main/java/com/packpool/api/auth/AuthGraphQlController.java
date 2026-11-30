package com.packpool.api.auth;

import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.stereotype.Controller;

@Controller
public class AuthGraphQlController {

    private final AuthService authService;

    public AuthGraphQlController(AuthService authService) {
        this.authService = authService;
    }

    @MutationMapping
    public GraphqlViews.AuthPayload register(@Argument AuthInputs.RegisterInput input) {
        return authService.register(input);
    }

    @MutationMapping
    public GraphqlViews.AuthPayload login(@Argument AuthInputs.LoginInput input) {
        return authService.login(input);
    }
}
