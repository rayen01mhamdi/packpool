import { describe, expect, it } from "vitest";
import { translateText } from "./ar-TN";

describe("PackPool localization", () => {
  it("keeps English source text in English and translates common interface copy to French", () => {
    expect(translateText("Start pooling", "en")).toBe("Start pooling");
    expect(translateText("Start pooling", "fr")).toBe("Créer un groupe");
    expect(translateText("How do prices work?", "fr")).toBe("Comment fonctionne la tarification ?");
  });

  it("translates known Arabic assistant answers without changing unknown user text", () => {
    expect(translateText(
      "إنت توا في الصفحة الرئيسية. منها تنجم تفهم طريقة الإنتاج الجماعي وتبدأ تسجيل حساب جديد.",
      "en",
    )).toBe("You are on the home page. Explore collective production or start creating an account.");
    expect(translateText(
      "إنت توا في الصفحة الرئيسية. منها تنجم تفهم طريقة الإنتاج الجماعي وتبدأ تسجيل حساب جديد.",
      "fr",
    )).toBe("Vous êtes sur la page d’accueil. Découvrez la production collective ou commencez à créer un compte.");
    expect(translateText("Nom saisi par un utilisateur", "fr")).toBe("Nom saisi par un utilisateur");
  });

  it("formats dynamic labels in French and preserves Tunisian Arabic localization", () => {
    expect(translateText("2 factories", "fr")).toBe("2 usines");
    expect(translateText("Showing 1–5 of 12", "fr")).toBe("Affichage de 1 à 5 sur 12");
    expect(translateText("Sign in")).toBe("الدخول للحساب");
  });
});
