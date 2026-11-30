package com.packpool.api.support;

public interface AssistantProvider {

    boolean isConfigured();

    String answer(String message, AssistantPage currentPage, String verifiedKnowledge);
}
