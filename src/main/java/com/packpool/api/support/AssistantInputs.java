package com.packpool.api.support;

public final class AssistantInputs {

    private AssistantInputs() {
    }

    public record ChatInput(String message, AssistantPage currentPage, String clientSessionId) {
    }
}
