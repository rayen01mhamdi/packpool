package com.packpool.api.support;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.packpool.api.common.api.ApiException;
import com.packpool.api.support.AssistantInputs.ChatInput;
import com.packpool.api.support.AssistantViews.Mode;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.oauth2.jwt.Jwt;

@ExtendWith(MockitoExtension.class)
class PackPoolAssistantServiceTest {

    @Mock
    private AssistantProvider provider;

    private PackPoolAssistantService assistant;

    @BeforeEach
    void setUp() {
        assistant = new PackPoolAssistantService(provider, 2);
    }

    @Test
    void localHelpExplainsThatJoiningPoolsIsNotAvailableAndProvidesTheRealDestination() {
        var reply = assistant.answer(input("كيفاش ننضم لمجموعة إنتاج؟", AssistantPage.LANDING), null);

        assertThat(reply.mode()).isEqualTo(Mode.LOCAL_HELP);
        assertThat(reply.answer()).contains("الانضمام للمجموعة موش متاح");
        assertThat(reply.actions()).singleElement()
                .satisfies(action -> assertThat(action.target()).isEqualTo(AssistantTarget.PRODUCTION_POOLS));
        verify(provider, never()).answer(org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.anyString());
    }

    @Test
    void unavailableFeaturesAreNotPresentedAsWorking() {
        var reply = assistant.answer(input("كيفاش نحمّل التصميم ونتابع الطلب؟", AssistantPage.PRODUCTION_POOLS), null);

        assertThat(reply.answer()).contains("موش متاحة");
        assertThat(reply.actions()).isEmpty();
        verify(provider, never()).answer(org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.anyString());
    }

    @Test
    void adminNavigationIsOnlyReturnedForAnAdminToken() {
        var userReply = assistant.answer(input("شنوة يعمل المسؤول؟", AssistantPage.LANDING), jwt("BUSINESS_USER"));
        var adminReply = assistant.answer(input("شنوة يعمل المسؤول؟", AssistantPage.LANDING), jwt("ADMIN"));

        assertThat(userReply.answer()).contains("خاصّ بحسابات ADMIN");
        assertThat(userReply.actions()).isEmpty();
        assertThat(adminReply.actions()).singleElement()
                .satisfies(action -> assertThat(action.target()).isEqualTo(AssistantTarget.ADMIN));
    }

    @Test
    void authenticatedBusinessUsersAreDirectedToTheirBrandWorkspace() {
        var reply = assistant.answer(input("كيفاش نسجّل مؤسستي؟", AssistantPage.OVERVIEW), jwt("BUSINESS_USER"));

        assertThat(reply.answer()).contains("قسم «العلامات التجارية»");
        assertThat(reply.actions()).singleElement()
                .satisfies(action -> assertThat(action.target()).isEqualTo(AssistantTarget.BRANDS));
    }

    @Test
    void providerIsUsedForUnclassifiedQuestionsAndProviderFailureIsVisibleAsFallback() {
        when(provider.isConfigured()).thenReturn(true);
        when(provider.answer(eq("سؤال موش واضح"), eq(AssistantPage.LANDING), org.mockito.ArgumentMatchers.anyString()))
                .thenReturn("الإجابة المبنية على معلومات PackPool.");
        var aiReply = assistant.answer(input("سؤال موش واضح", AssistantPage.LANDING), null);

        assertThat(aiReply.mode()).isEqualTo(Mode.AI);
        assertThat(aiReply.answer()).contains("معلومات PackPool");

        when(provider.answer(eq("سؤال ثاني موش واضح"), eq(AssistantPage.LANDING), org.mockito.ArgumentMatchers.anyString()))
                .thenThrow(new IllegalStateException("provider offline"));
        var fallback = assistant.answer(input("سؤال ثاني موش واضح", AssistantPage.LANDING), null);

        assertThat(fallback.mode()).isEqualTo(Mode.LOCAL_HELP);
        assertThat(fallback.notice()).contains("موش متاح توا");
    }

    @Test
    void rejectsOversizedMessagesAndLimitsRequestsPerSession() {
        when(provider.isConfigured()).thenReturn(false);
        assertThatThrownBy(() -> assistant.answer(
                input("سؤال".repeat(301), AssistantPage.LANDING), null))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("1200");

        ChatInput sameSession = new ChatInput("مساعدة", AssistantPage.LANDING, UUID.randomUUID().toString());
        assistant.answer(sameSession, null);
        assistant.answer(sameSession, null);
        assertThatThrownBy(() -> assistant.answer(sameSession, null))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("طلبات المساعدة كثيرة");
    }

    @Test
    void redactsContactSecretsAndCardNumbersBeforeCallingAnExternalProvider() {
        String redacted = OpenAiCompatibleAssistantProvider.redactSensitiveText(
                "email person@example.com password: secret123 card 4111 1111 1111 1111");

        assertThat(redacted)
                .doesNotContain("person@example.com", "secret123", "4111 1111 1111 1111")
                .contains("[بريد إلكتروني محذوف]", "[محذوف]", "[رقم محذوف]");
    }

    private static ChatInput input(String message, AssistantPage page) {
        return new ChatInput(message, page, UUID.randomUUID().toString());
    }

    private static Jwt jwt(String role) {
        return Jwt.withTokenValue("test-token")
                .header("alg", "none")
                .claim("role", role)
                .build();
    }
}
