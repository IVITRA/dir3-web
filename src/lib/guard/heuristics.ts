import type { GuardLocalResult, GuardSignal } from "./types";

interface Rule {
  category: string;
  label: string;
  weight: number;
  terms: string[];
}

/**
 * هذه قائمة أنماط لغوية عامة، وليست قائمة مواقع أو جهات.
 * الغرض منها ترشيح اللقطات محليًا قبل إرسال أي صورة إلى Gemini.
 */
const RULES: Rule[] = [
  {
    category: "credential",
    label: "طلب بيانات دخول",
    weight: 18,
    terms: [
      "رمز التحقق",
      "رمز الدخول",
      "رمز التأكيد",
      "رمز التفعيل",
      "الرمز السري",
      "كلمة المرور",
      "رقم البطاقة",
      "بيانات البطاقة",
      "رمز الحماية",
      "الرقم السري",
      "رمز OTP",
      "OTP",
      "enter the otp",
      "enter the code",
      "one-time password",
      "verification code",
      "security code",
      "password",
      "passcode",
      "CVV",
      "PIN",
    ],
  },
  {
    category: "account_threat",
    label: "تهديد للحساب",
    weight: 16,
    terms: [
      "تم تعليق حسابك",
      "حسابك معلق",
      "حسابك موقوف",
      "تم إيقاف حسابك",
      "سيتم إغلاق حسابك",
      "سيتم حذف حسابك",
      "تم تجميد حسابك",
      "نشاط غير معتاد",
      "محاولة دخول",
      "دخول غير مصرح",
      "account suspended",
      "account is suspended",
      "your account is suspended",
      "account has been suspended",
      "account locked",
      "account is locked",
      "account closed",
      "account will be closed",
      "unusual activity",
      "suspicious login",
      "unauthorized access",
    ],
  },
  {
    category: "sensitive",
    label: "بيانات شخصية",
    weight: 12,
    terms: [
      "رقم الهوية",
      "الهوية الوطنية",
      "الرقم المدني",
      "تاريخ الميلاد",
      "العنوان الوطني",
      "رقم الحساب",
      "رقم الآيبان",
      "بياناتك الشخصية",
      "معلوماتك الشخصية",
      "بطاقة الهوية",
      "IBAN",
      "SSN",
      "national id",
      "date of birth",
      "home address",
    ],
  },
  {
    category: "payment",
    label: "طلب دفع",
    weight: 14,
    terms: [
      "ادفع",
      "دفع",
      "تحويل بنكي",
      "تحويل",
      "رسوم",
      "شحن",
      "بطاقة هدايا",
      "بطاقة الهدايا",
      "بيتكوين",
      "عملة رقمية",
      "محفظة رقمية",
      "USDT",
      "crypto",
      "bitcoin",
      "gift card",
      "payment",
      "wire transfer",
      "transfer",
      "fee",
      "fees",
    ],
  },
  {
    category: "money",
    label: "إغراء مالي",
    weight: 9,
    terms: [
      "جائزة",
      "مبروك",
      "ربحت",
      "فزت",
      "مكافأة",
      "تعويض",
      "استرداد",
      "استرجاع",
      "قسيمة",
      "كوبون",
      "خصم",
      "مجانًا",
      "مجاني",
      "عرض خاص",
      "prize",
      "winner",
      "reward",
      "refund",
      "gift",
      "claim",
      "bonus",
      "free",
      "cashback",
    ],
  },
  {
    category: "urgency",
    label: "إلحاح",
    weight: 7,
    terms: [
      "عاجل",
      "فوري",
      "خلال 24 ساعة",
      "خلال ساعة",
      "آخر تنبيه",
      "تنبيه أخير",
      "لا تتجاهل",
      "سارع",
      "بسرعة",
      "urgent",
      "immediately",
      "within 24 hours",
      "last warning",
      "act now",
      "expires",
      "final notice",
    ],
  },
  {
    category: "delivery",
    label: "شحنة أو طرد",
    weight: 7,
    terms: [
      "شحنتك",
      "طردك",
      "طلبك",
      "توصيل",
      "الشحن",
      "رسوم الشحن",
      "عنوان التوصيل",
      "package",
      "parcel",
      "delivery",
      "shipment",
      "courier",
    ],
  },
  {
    category: "contact",
    label: "قناة تواصل",
    weight: 5,
    terms: [
      "واتساب",
      "تلجرام",
      "تليجرام",
      "تواصل معنا",
      "اتصل بنا",
      "رقم الدعم",
      "خدمة العملاء",
      "whatsapp",
      "telegram",
      "call us",
      "support number",
      "customer service",
    ],
  },
  {
    category: "click",
    label: "دعوة للضغط",
    weight: 5,
    terms: [
      "اضغط هنا",
      "انقر هنا",
      "افتح الرابط",
      "سجل الآن",
      "تحقق الآن",
      "ادخل الآن",
      "click here",
      "open link",
      "verify now",
      "verify your account",
      "login now",
      "sign in now",
      "claim now",
    ],
  },
  {
    category: "authority",
    label: "ادعاء رسمي",
    weight: 4,
    terms: [
      "البنك",
      "المصرف",
      "الهيئة",
      "الوزارة",
      "الشرطة",
      "المحكمة",
      "الدعم الفني",
      "فريق الأمن",
      "الأمن السيبراني",
      "bank",
      "ministry",
      "police",
      "court",
      "security team",
      "official",
    ],
  },
  {
    category: "threat",
    label: "تهديد أو إجراء قانوني",
    weight: 10,
    terms: [
      "تهديد",
      "حظر",
      "غرامة",
      "مساءلة قانونية",
      "إجراء قانوني",
      "سيتم اتخاذ",
      "إبلاغ",
      "threat",
      "fine",
      "legal action",
      "report to",
    ],
  },
];

const CORE_CATEGORIES = new Set([
  "credential",
  "account_threat",
  "sensitive",
  "payment",
]);

const ARABIC_DIACRITICS = /[\u064B-\u065F\u0670]/g;
const TATWEEL = /\u0640/g;

export function normalizeForMatch(value: string): string {
  return value
    .replace(ARABIC_DIACRITICS, "")
    .replace(TATWEEL, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (digit) =>
      String.fromCharCode(digit.charCodeAt(0) - 0x0660 + 0x30),
    )
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isLatinTerm(term: string): boolean {
  return /^[a-z0-9\s-]+$/i.test(term);
}

function containsTerm(haystack: string, term: string): boolean {
  const needle = normalizeForMatch(term);
  if (!needle) return false;

  if (isLatinTerm(term)) {
    return new RegExp(`(^|[^a-z0-9])${escapeRegExp(needle)}([^a-z0-9]|$)`, "i").test(
      haystack,
    );
  }

  return haystack.includes(needle);
}

function splitLines(text: string): string[] {
  return text
    .split(/\r?\n|(?<=[.!?؟])\s+/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0);
}

function pickSentence(text: string, signals: GuardSignal[]): string {
  const lines = splitLines(text);
  if (lines.length === 0) return "";

  const phrases = signals.map((signal) => signal.phrase);
  let best = "";
  let bestScore = -1;

  for (const line of lines) {
    const normalized = normalizeForMatch(line);
    let score = 0;
    for (const phrase of phrases) {
      if (containsTerm(normalized, phrase)) score += 1;
    }
    if (score > bestScore || (score === bestScore && line.length > best.length)) {
      best = line;
      bestScore = score;
    }
  }

  if (!best) best = lines[0];
  return best.length > 240 ? `${best.slice(0, 237)}…` : best;
}

export function analyzeLocally(rawText: string): GuardLocalResult {
  const text = rawText.trim();
  if (text.length < 4) {
    return {
      score: 0,
      signals: [],
      sentence: "",
      shouldEscalate: false,
      strong: false,
    };
  }

  const normalized = normalizeForMatch(text);
  const signals: GuardSignal[] = [];
  const categories = new Set<string>();
  let score = 0;

  for (const rule of RULES) {
    const matched: string[] = [];

    for (const term of rule.terms) {
      if (containsTerm(normalized, term)) {
        matched.push(term);
        if (matched.length >= 3) break;
      }
    }

    if (matched.length === 0) continue;

    categories.add(rule.category);
    score += rule.weight;
    score += Math.min(Math.max(matched.length - 1, 0) * 2, 6);

    for (const phrase of matched) {
      signals.push({
        category: rule.label,
        phrase,
        weight: rule.weight,
      });
    }
  }

  const has = (category: string) => categories.has(category);

  if (has("account_threat") && has("credential")) {
    score += has("urgency") || has("click") ? 22 : 18;
  } else if (has("account_threat") && has("urgency")) {
    score += 8;
  }
  if (has("payment") && (has("money") || has("delivery"))) {
    score += 12;
  }
  if (has("payment") && has("contact") && (has("urgency") || has("threat"))) {
    score += 12;
  }
  if (has("threat") && has("payment")) {
    score += 10;
  }
  if (has("money") && has("contact") && has("click")) {
    score += 10;
  }
  if (has("credential") && has("sensitive") && has("urgency")) {
    score += 8;
  }

  score = Math.min(score, 100);

  const coreCount = [...categories].filter((category) =>
    CORE_CATEGORIES.has(category),
  ).length;

  const hasScamShape =
    has("account_threat") ||
    has("payment") ||
    (has("credential") && (has("urgency") || has("click"))) ||
    (has("money") && (has("contact") || has("click"))) ||
    (has("sensitive") && has("urgency")) ||
    (has("threat") && has("urgency"));

  const shouldEscalate =
    (score >= 35 && hasScamShape) || (coreCount >= 2 && score >= 28);

  return {
    score,
    signals,
    sentence: pickSentence(text, signals),
    shouldEscalate,
    strong: score >= 55,
  };
}
