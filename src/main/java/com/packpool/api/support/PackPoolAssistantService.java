package com.packpool.api.support;

import com.packpool.api.common.api.ApiException;
import com.packpool.api.support.AssistantInputs.ChatInput;
import com.packpool.api.support.AssistantViews.Action;
import com.packpool.api.support.AssistantViews.Mode;
import com.packpool.api.support.AssistantViews.Reply;
import java.text.Normalizer;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.logging.Level;
import java.util.logging.Logger;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;

@Service
public class PackPoolAssistantService {

    private static final Logger LOGGER = Logger.getLogger(PackPoolAssistantService.class.getName());
    private static final int MAX_MESSAGE_LENGTH = 1200;
    private static final int WINDOW_LIMIT = 12;
    private static final long WINDOW_SECONDS = 60;
    private static final int MAX_RATE_KEYS = 10_000;
    private static final String VERIFIED_KNOWLEDGE = """
            PackPool connects businesses and factories to coordinate packaging production.
            Existing authenticated screens are Overview, Brands, Factories, Specifications,
            Production pools, and Administration (ADMIN role only). Businesses create brand
            profiles, normalized specifications, and pools using a verified factory, target
            and maximum quantity, deadline, setup cost, and factory quote tiers. Factory
            managers create factory profiles/capabilities and review approval requests for
            pools they manage. Admins can manage users, brands, factory verification, and
            pool status/quantity. Pool details show one shared specification, current and
            target quantity, factory approval, and quoted price tiers. Displayed prices are
            not guaranteed final commercial terms. The current schema has no order placement,
            participant-level orders or quantities, artwork upload or approval, payments,
            delivery tracking, password reset, notifications, or account settings. Pool
            joining is not available. Never imply these unavailable features work.
            """;

    private final AssistantProvider provider;
    private final int requestLimit;
    private final Map<String, RateWindow> rateWindows = new HashMap<>();

    public PackPoolAssistantService(
            AssistantProvider provider,
            @Value("${packpool.assistant.requests-per-minute:12}") int requestLimit) {
        this.provider = provider;
        this.requestLimit = Math.max(1, Math.min(requestLimit, 60));
    }

    public Reply answer(ChatInput input, Jwt jwt) {
        String message = input.message() == null ? "" : input.message().trim();
        if (message.isBlank() || message.length() > MAX_MESSAGE_LENGTH) {
            throw ApiException.badRequest("اكتب سؤال بين حرف واحد و1200 حرف.");
        }
        if (input.currentPage() == null) {
            throw ApiException.badRequest("صفحة PackPool الحالية موش معروفة.");
        }
        String clientId = parseClientId(input.clientSessionId());
        String key = jwt != null && jwt.getSubject() != null
                ? "user:" + jwt.getSubject()
                : "session:" + clientId;
        enforceRequestLimit(key);

        Intent intent = classify(message);
        if (intent == Intent.UNAVAILABLE || intent != Intent.GENERAL || !provider.isConfigured()) {
            return localReply(intent, input.currentPage(), jwt);
        }

        try {
            String response = provider.answer(message, input.currentPage(), VERIFIED_KNOWLEDGE);
            return new Reply(response, Mode.AI, null, actions(intent, jwt));
        } catch (RuntimeException exception) {
            LOGGER.log(Level.WARNING, "PackPool AI provider failed; returning verified local help ({0})",
                    exception.getClass().getSimpleName());
            Reply fallback = localReply(intent, input.currentPage(), jwt);
            return new Reply(fallback.answer(), fallback.mode(),
                    "المساعد الذكي موش متاح توا؛ الإجابة هاذي مبنية على معلومات PackPool المتوفرة.",
                    fallback.actions());
        }
    }

    private synchronized void enforceRequestLimit(String key) {
        long now = Instant.now().getEpochSecond();
        RateWindow window = rateWindows.get(key);
        if (window == null || now - window.startedAt() >= WINDOW_SECONDS) {
            if (rateWindows.size() >= MAX_RATE_KEYS) {
                rateWindows.entrySet().removeIf(entry -> now - entry.getValue().startedAt() >= WINDOW_SECONDS);
            }
            if (rateWindows.size() >= MAX_RATE_KEYS && !rateWindows.containsKey(key)) {
                throw new ApiException("RATE_LIMITED", "طلبات المساعدة كثيرة توا. استنى شوية وحاول من جديد.");
            }
            rateWindows.put(key, new RateWindow(now, 1));
            return;
        }
        if (window.count() >= requestLimit) {
            throw new ApiException("RATE_LIMITED", "طلبات المساعدة كثيرة توا. استنى شوية وحاول من جديد.");
        }
        rateWindows.put(key, new RateWindow(window.startedAt(), window.count() + 1));
    }

    private static String parseClientId(String value) {
        if (value == null || value.length() > 36) {
            throw ApiException.badRequest("معرّف جلسة المساعدة موش صالح.");
        }
        try {
            return UUID.fromString(value).toString();
        } catch (IllegalArgumentException exception) {
            throw ApiException.badRequest("معرّف جلسة المساعدة موش صالح.");
        }
    }

    private Reply localReply(Intent intent, AssistantPage page, Jwt jwt) {
        String answer = switch (intent) {
            case POOL -> "تنجم تلقى مجموعات الإنتاج في مساحة العمل، وتراجع المواصفات والكمية الحالية والكمية المستهدفة وموافقة المصنع وشرائح الأسعار. الانضمام للمجموعة موش متاح توا.";
            case PRICE -> "كل مجموعة تعرض شرائح الأسعار اللي قدّمها المصنع حسب الكمية. السعر موش ضمان نهائي؛ ثبّت الشروط التجارية مع المصنع قبل الإنتاج.";
            case SPECIFICATION -> "من قسم «المواصفات» تنجم تنشئ مواصفات منتوج موحّدة وتتعاود تستعملها في مجموعات الإنتاج. المواصفات تشمل المادة والأبعاد والطباعة والتشطيب.";
            case FACTORY -> "مسؤول المصنع ينجم يعرّف بالمصنع وإمكانياته ويراجع طلبات الموافقة على المجموعات. يلزم المصنع يكون متثبّت منه باش يتستعمل في مجموعة إنتاج.";
            case BUSINESS -> jwt != null
                    ? "من قسم «العلامات التجارية» تنجم تنشئ ملف المؤسسة وتدير العلامات التجارية متاعك."
                    : "سجّل حساب كمؤسسة، وبعد ادخل لقسم «العلامات التجارية» باش تنشئ ملف المؤسسة. تسجيل حساب جديد متاح من زر «إنشاء حساب».";
            case ADMIN -> isAdmin(jwt)
                    ? "قسم «الإدارة» متاح لحسابات ADMIN، وفيه إدارة المستخدمين والعلامات التجارية وتثبّت المصانع وحالة مجموعات الإنتاج."
                    : "قسم «الإدارة» خاصّ بحسابات ADMIN. ما يظهرش في مساحة العمل للحسابات الأخرى.";
            case UNAVAILABLE -> "الخدمة هاذي موش متاحة في PackPool توا. ما فماش صفحات للطلبات الفردية ولا للتصاميم ولا للدفع ولا للتوصيل؛ المنصّة توا تسيّر مجموعات الإنتاج ومواصفاتها.";
            case PAGE -> pageAnswer(page);
            case GENERAL -> "نعاونك في مجموعات الإنتاج والمواصفات والمصانع والتسعيرة والحسابات. شنوّة تحب تعرف بالضبط؟";
        };
        return new Reply(answer, Mode.LOCAL_HELP, null, actions(intent, jwt));
    }

    private static String pageAnswer(AssistantPage page) {
        return switch (page) {
            case LANDING -> "إنت توا في الصفحة الرئيسية. منها تنجم تفهم طريقة الإنتاج الجماعي وتبدأ تسجيل حساب جديد.";
            case AUTH -> "في صفحة الحساب، تنجم تدخل لحسابك ولا تعمل حساب جديد كمؤسسة أو كمسؤول مصنع.";
            case OVERVIEW -> "لوحة التحكم تلخّص مجموعات الإنتاج وحالاتها والكميات والتحديثات. الطلبات الفردية موش متاحة في الخدمة الحالية.";
            case BRANDS -> "قسم العلامات التجارية يخلّيك تنشئ ملف مؤسسة وتزيد أعضاء إذا عندك الصلاحية.";
            case FACTORIES -> "قسم المصانع يعرّف بالمصانع وإمكانيات الإنتاج وحالة التثبّت.";
            case SPECIFICATIONS -> "قسم المواصفات فيه مواصفات المنتوجات المحفوظة اللي تنجم تتعاود تستعمل في مجموعات الإنتاج.";
            case PRODUCTION_POOLS -> "قسم مجموعات الإنتاج يوريك الكمية الحالية والمواصفات والمصنع وشرائح الأسعار وحالة الموافقة.";
            case ADMIN -> "قسم الإدارة يخلّي حساب ADMIN يراجع المستخدمين والعلامات التجارية والمصانع ومجموعات الإنتاج.";
        };
    }

    private static List<Action> actions(Intent intent, Jwt jwt) {
        AssistantTarget target = switch (intent) {
            case POOL, PRICE -> AssistantTarget.PRODUCTION_POOLS;
            case SPECIFICATION -> AssistantTarget.SPECIFICATIONS;
            case FACTORY -> AssistantTarget.FACTORIES;
            case BUSINESS -> jwt == null ? AssistantTarget.SIGNUP_BUSINESS : AssistantTarget.BRANDS;
            case ADMIN -> isAdmin(jwt) ? AssistantTarget.ADMIN : null;
            case UNAVAILABLE, PAGE, GENERAL -> null;
        };
        if (target == null) return List.of();
        String label = switch (target) {
            case PRODUCTION_POOLS -> "امشي لمجموعات الإنتاج";
            case SPECIFICATIONS -> "امشي للمواصفات";
            case FACTORIES -> "امشي للمصانع";
            case SIGNUP_BUSINESS -> "أنشئ حساب مؤسسة";
            case BRANDS -> "امشي للعلامات التجارية";
            case ADMIN -> "امشي للإدارة";
            default -> "";
        };
        return List.of(new Action(label, target));
    }

    private static Intent classify(String message) {
        String normalized = normalize(message);
        if (containsAny(normalized, "دفع", "فلوس", "payment", "pay", "delivery", "توصيل",
                "شحن", "artwork", "تصميم", "التصاميم", "تحميل التصميم", "upload artwork",
                "order", "orders", "طلباتي", "طلب فردي", "reset password", "نسيت كلمة السر",
                "notifications", "إشعارات", "settings", "الإعدادات", "my orders")) {
            return Intent.UNAVAILABLE;
        }
        if (containsAny(normalized, "admin", "إدارة", "مسؤول", "administrator")) return Intent.ADMIN;
        if (containsAny(normalized, "سعر", "أسعار", "تسعيرة", "كلفة", "pricing", "price", "cost")) {
            return Intent.PRICE;
        }
        if (containsAny(normalized, "مواصفات", "مواصفة", "specification", "specifications", "specs")) {
            return Intent.SPECIFICATION;
        }
        if (containsAny(normalized, "مصنع", "مصانع", "factory", "factories", "قدرات المصنع")) {
            return Intent.FACTORY;
        }
        if (containsAny(normalized, "مؤسسة", "مؤسستي", "علامة تجارية", "business", "brand", "تسجيل", "حساب جديد")) {
            return Intent.BUSINESS;
        }
        if (containsAny(normalized, "مجموعة", "مجموعات", "pool", "pools", "انضم", "إنتاج جماعي", "production pool")) {
            return Intent.POOL;
        }
        if (containsAny(normalized, "هوني", "هنا", "الصفحة", "current page", "this page", "شنوة packpool", "شنوّة packpool")) {
            return Intent.PAGE;
        }
        return Intent.GENERAL;
    }

    private static String normalize(String message) {
        return Normalizer.normalize(message, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT);
    }

    private static boolean containsAny(String message, String... fragments) {
        for (String fragment : fragments) {
            if (message.contains(normalize(fragment))) return true;
        }
        return false;
    }

    private static boolean isAdmin(Jwt jwt) {
        return jwt != null && "ADMIN".equals(jwt.getClaimAsString("role"));
    }

    private record RateWindow(long startedAt, int count) {
    }

    private enum Intent {
        POOL,
        PRICE,
        SPECIFICATION,
        FACTORY,
        BUSINESS,
        ADMIN,
        UNAVAILABLE,
        PAGE,
        GENERAL
    }
}
