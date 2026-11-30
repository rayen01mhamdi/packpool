import type { Locale } from "./locales/ar-TN";

type Intent = "UNAVAILABLE" | "ADMIN" | "PRICE" | "SPECIFICATION" | "FACTORY" | "BUSINESS" | "POOL" | "PAGE" | "GENERAL";
type HelpTarget = "PRODUCTION_POOLS" | "SPECIFICATIONS" | "FACTORIES" | "BRANDS" | "SIGNUP_BUSINESS" | "SIGNUP_FACTORY";

export type LocalAssistantReply = {
  answer: string;
  notice: string;
  actions: { label: string; target: HelpTarget }[];
};

const replies: Record<Locale, Record<Intent, string>> = {
  en: {
    UNAVAILABLE: "Individual orders, payments, artwork uploads, and delivery are not available in the current service. PackPool currently manages production pools and their specifications.",
    ADMIN: "Administration is restricted to ADMIN accounts. It covers users, brands, factory verification, and production-pool status.",
    PRICE: "Each production pool displays the factory's price tiers by quantity. These are not a final guarantee; confirm commercial terms with the factory before production.",
    SPECIFICATION: "The Specifications section lets you create reusable product specifications covering material, dimensions, printing, and finish.",
    FACTORY: "Factory managers can describe production capabilities and review pool approval requests. A factory must be verified before use in a pool.",
    BUSINESS: "Create a business account, then use the Brands section to create and manage your business profile.",
    POOL: "Production pools show shared specifications, current and target quantities, factory approval, and price tiers. Joining a pool and placing orders are not available yet.",
    PAGE: "I can guide you through the features available on this PackPool page. Ask about production pools, pricing, specifications, factories, or business accounts.",
    GENERAL: "I can help with production pools, pricing, specifications, factories, and business accounts. What would you like to know?",
  },
  fr: {
    UNAVAILABLE: "Les commandes individuelles, paiements, envois de visuels et livraisons ne sont pas disponibles actuellement. PackPool gère pour l’instant les groupes de production et leurs spécifications.",
    ADMIN: "L’administration est réservée aux comptes ADMIN. Elle permet de gérer les utilisateurs, les marques, la vérification des usines et le statut des groupes de production.",
    PRICE: "Chaque groupe de production affiche les paliers tarifaires de l’usine selon la quantité. Ils ne constituent pas une garantie définitive ; confirmez les conditions commerciales avec l’usine avant la production.",
    SPECIFICATION: "La section Spécifications permet de créer des fiches produit réutilisables avec le matériau, les dimensions, l’impression et la finition.",
    FACTORY: "Les responsables d’usine peuvent présenter les capacités de production et examiner les demandes d’approbation des groupes. L’usine doit être vérifiée pour participer à un groupe.",
    BUSINESS: "Créez un compte d’entreprise, puis utilisez la section Marques pour créer et gérer votre profil.",
    POOL: "Les groupes de production affichent les spécifications communes, les quantités actuelles et cibles, l’approbation de l’usine et les tarifs. La participation aux groupes et les commandes ne sont pas encore disponibles.",
    PAGE: "Je peux vous guider dans les fonctionnalités disponibles sur cette page PackPool. Posez une question sur les groupes, les tarifs, les spécifications, les usines ou les comptes.",
    GENERAL: "Je peux vous renseigner sur les groupes de production, les tarifs, les spécifications, les usines et les comptes. Que souhaitez-vous savoir ?",
  },
  "ar-TN": {
    UNAVAILABLE: "الطلبات الفردية والدفع وتحميل التصاميم والتوصيل موش متاحين توا. PackPool تسيّر حاليا مجموعات الإنتاج ومواصفاتها.",
    ADMIN: "قسم الإدارة خاصّ بحسابات ADMIN، وفيه إدارة المستخدمين والعلامات التجارية وتثبّت المصانع وحالة مجموعات الإنتاج.",
    PRICE: "كل مجموعة إنتاج تعرض شرائح الأسعار اللي قدّمها المصنع حسب الكمية. الأسعار موش ضمان نهائي؛ ثبّت الشروط التجارية مع المصنع قبل الإنتاج.",
    SPECIFICATION: "من قسم المواصفات تنجم تنشئ مواصفات منتوج تتعاود تستعملها، وتشمل المادة والأبعاد والطباعة والتشطيب.",
    FACTORY: "مسؤول المصنع ينجم يعرّف بإمكانيات الإنتاج ويراجع طلبات الموافقة على المجموعات. يلزم المصنع يكون متثبّت منه باش يتستعمل في مجموعة.",
    BUSINESS: "سجّل حساب كمؤسسة، وبعد استعمل قسم العلامات التجارية باش تنشئ وتسيّر ملف المؤسسة.",
    POOL: "مجموعات الإنتاج توريك المواصفات المشتركة والكميات الحالية والمستهدفة وموافقة المصنع وشرائح الأسعار. الانضمام للمجموعة وإنشاء الطلبات موش متاحين توا.",
    PAGE: "نفسّرلك الخدمات الموجودة في صفحة PackPool هاذي. اسألني على مجموعات الإنتاج ولا الأسعار ولا المواصفات ولا المصانع ولا حساب المؤسسة.",
    GENERAL: "نعاونك في مجموعات الإنتاج والأسعار والمواصفات والمصانع وحسابات المؤسسات. شنوّة تحب تعرف؟",
  },
};

const notices: Record<Locale, string> = {
  en: "The running API does not expose the assistant yet; this reply uses verified local PackPool help.",
  fr: "Le serveur actuel n’expose pas encore l’API de l’assistant ; cette réponse utilise l’aide PackPool vérifiée.",
  "ar-TN": "الخادم الحالي ما فيهش واجهة المساعد؛ الإجابة هاذي مبنية على معلومات PackPool المتثبّت منها.",
};

const actionLabels: Record<Locale, Record<HelpTarget, string>> = {
  en: {
    PRODUCTION_POOLS: "Open production pools",
    SPECIFICATIONS: "Open specifications",
    FACTORIES: "Open factories",
    BRANDS: "Open brands",
    SIGNUP_BUSINESS: "Create a business account",
    SIGNUP_FACTORY: "Create a factory account",
  },
  fr: {
    PRODUCTION_POOLS: "Voir les groupes de production",
    SPECIFICATIONS: "Voir les spécifications",
    FACTORIES: "Voir les usines",
    BRANDS: "Voir les marques",
    SIGNUP_BUSINESS: "Créer un compte d’entreprise",
    SIGNUP_FACTORY: "Créer un compte d’usine",
  },
  "ar-TN": {
    PRODUCTION_POOLS: "امشي لمجموعات الإنتاج",
    SPECIFICATIONS: "امشي للمواصفات",
    FACTORIES: "امشي للمصانع",
    BRANDS: "امشي للعلامات التجارية",
    SIGNUP_BUSINESS: "أنشئ حساب مؤسسة",
    SIGNUP_FACTORY: "أنشئ حساب مصنع",
  },
};

function classify(question: string): Intent {
  const text = question.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064b-\u065f]/g, "");
  const has = (...terms: string[]) => terms.some((term) => text.includes(term));

  if (has("payment", "pay", "delivery", "order", "artwork", "upload artwork", "commande", "paiement", "livraison", "visuel", "دفع", "فلوس", "توصيل", "شحن", "طلب", "تصميم")) return "UNAVAILABLE";
  if (has("admin", "administration", "الادارة")) return "ADMIN";
  if (has("price", "pricing", "cost", "cout", "prix", "tarif", "tarification", "سعر", "اسعار", "الاسعار", "التسعيرة", "كلفة")) return "PRICE";
  if (has("specification", "specifications", "specs", "spécification", "specification", "مواصفات", "مواصفة")) return "SPECIFICATION";
  if (has("factory", "factories", "usine", "usines", "مصنع", "مصانع")) return "FACTORY";
  if (has("business", "brand", "account", "entreprise", "marque", "compte", "مؤسسة", "مؤسستي", "علامة تجارية", "حساب")) return "BUSINESS";
  if (has("pool", "pools", "groupe", "groupes", "مجموعة", "مجموعات", "انضم")) return "POOL";
  if (has("this page", "on this page", "here", "cette page", "ici", "هوني", "هنا", "الصفحة")) return "PAGE";
  return "GENERAL";
}

export function getLocalAssistantReply(
  question: string,
  currentPage: string,
  locale: Locale,
  hasAccount: boolean,
): LocalAssistantReply {
  const intent = classify(question);
  let target: HelpTarget | undefined;

  if (intent === "POOL" || intent === "PRICE") {
    target = hasAccount ? "PRODUCTION_POOLS" : "SIGNUP_BUSINESS";
  } else if (intent === "SPECIFICATION") {
    target = hasAccount ? "SPECIFICATIONS" : "SIGNUP_BUSINESS";
  } else if (intent === "FACTORY") {
    target = hasAccount ? "FACTORIES" : "SIGNUP_FACTORY";
  } else if (intent === "BUSINESS") {
    target = hasAccount ? "BRANDS" : "SIGNUP_BUSINESS";
  }

  if (intent === "ADMIN" && currentPage !== "ADMIN") {
    target = undefined;
  }

  return {
    answer: replies[locale][intent],
    notice: notices[locale],
    actions: target ? [{ target, label: actionLabels[locale][target] }] : [],
  };
}
