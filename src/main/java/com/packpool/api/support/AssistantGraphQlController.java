package com.packpool.api.support;

import com.packpool.api.support.AssistantInputs.ChatInput;
import com.packpool.api.support.AssistantViews.Reply;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Controller;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;

@Controller
public class AssistantGraphQlController {

    private final PackPoolAssistantService assistant;

    public AssistantGraphQlController(PackPoolAssistantService assistant) {
        this.assistant = assistant;
    }

    @MutationMapping
    public Reply askPackPoolAssistant(
            @Argument ChatInput input,
            @AuthenticationPrincipal Jwt jwt) {
        return assistant.answer(input, jwt);
    }
}
