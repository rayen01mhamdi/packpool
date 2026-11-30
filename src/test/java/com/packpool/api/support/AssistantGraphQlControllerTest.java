package com.packpool.api.support;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.packpool.api.support.AssistantInputs.ChatInput;
import com.packpool.api.support.AssistantViews.Action;
import com.packpool.api.support.AssistantViews.Mode;
import com.packpool.api.support.AssistantViews.Reply;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.graphql.GraphQlTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.graphql.test.tester.GraphQlTester;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;

@GraphQlTest(AssistantGraphQlController.class)
class AssistantGraphQlControllerTest {

    @Autowired
    private GraphQlTester graphQlTester;

    @MockBean
    private PackPoolAssistantService assistant;

    @BeforeEach
    void setAnonymousAuthentication() {
        SecurityContextHolder.getContext().setAuthentication(new AnonymousAuthenticationToken(
                "test-key", "anonymousUser", AuthorityUtils.createAuthorityList("ROLE_ANONYMOUS")));
    }

    @AfterEach
    void clearAuthentication() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void assistantMutationBindsInputAndReturnsVerifiedReplyFields() {
        ChatInput input = new ChatInput("كيفاش ننضم لمجموعة إنتاج؟", AssistantPage.LANDING,
                "de9d6f1c-40ea-4b5e-86a3-4f4cefb8d45c");
        when(assistant.answer(any(ChatInput.class), isNull())).thenReturn(new Reply(
                "الانضمام للمجموعة موش متاح توا.",
                Mode.LOCAL_HELP,
                null,
                List.of(new Action("امشي لمجموعات الإنتاج", AssistantTarget.PRODUCTION_POOLS))));

        graphQlTester.document("""
                mutation($input: AssistantChatInput!) {
                  askPackPoolAssistant(input: $input) {
                    answer
                    mode
                    notice
                    actions { label target }
                  }
                }
                """)
                .variable("input", Map.of(
                        "message", input.message(),
                        "currentPage", input.currentPage().name(),
                        "clientSessionId", input.clientSessionId()))
                .execute()
                .path("askPackPoolAssistant.answer").entity(String.class)
                .isEqualTo("الانضمام للمجموعة موش متاح توا.")
                .path("askPackPoolAssistant.mode").entity(String.class).isEqualTo("LOCAL_HELP")
                .path("askPackPoolAssistant.actions[0].target").entity(String.class)
                .isEqualTo("PRODUCTION_POOLS");

        verify(assistant).answer(input, null);
    }
}
