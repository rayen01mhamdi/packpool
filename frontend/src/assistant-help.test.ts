import { describe, expect, it } from "vitest";
import { getLocalAssistantReply } from "./assistant-help";

describe("local assistant help", () => {
  it("answers price questions in the selected language and offers a valid destination", () => {
    const reply = getLocalAssistantReply("Comment fonctionne la tarification ?", "LANDING", "fr", false);

    expect(reply.answer).toContain("paliers tarifaires");
    expect(reply.notice).toContain("serveur actuel");
    expect(reply.actions).toEqual([
      { target: "SIGNUP_BUSINESS", label: "Créer un compte d’entreprise" },
    ]);
  });

  it("clearly identifies unavailable workflows instead of claiming they work", () => {
    const reply = getLocalAssistantReply("Are payments and artwork uploads available?", "OVERVIEW", "en", true);

    expect(reply.answer).toContain("are not available");
    expect(reply.actions).toEqual([]);
  });

  it("does not offer administration navigation outside the admin page", () => {
    const reply = getLocalAssistantReply("شنوّة ينجم يعمل قسم الإدارة؟", "LANDING", "ar-TN", false);

    expect(reply.answer).toContain("ADMIN");
    expect(reply.actions).toEqual([]);
  });
});
