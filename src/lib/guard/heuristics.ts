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
      "0tp",
      "enter the otp",
      "enter the code",
      "one-time password",
      "verification code",
      "security code",
      "password",
      "passcode",
      "CVV",
      "PIN",
      "code de verification",
      "code de sécurité",
      "mot de passe",
      "numéro de carte",
      "carte bancaire",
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
      "compte suspendu",
      "compte bloqué",
      "compte sera fermé",
      "activité suspecte",
      "connexion non autorisée",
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
      "date de naissance",
      "adresse postale",
      "pièce d'identité",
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
      "virement",
      "paiement",
      "frais de livraison",
      "carte cadeau",
      "régler",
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
      "félicitations",
      "remboursement",
      "récompense",
      "gratuit",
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
      "sous 24h",
      "sous 24 heures",
      "dernier avis",
      "immédiatement",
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
      "colis",
      "livraison",
      "transporteur",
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
      "service client",
      "contactez-nous",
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
      "cliquez ici",
      "vérifier mon compte",
      "confirmer maintenant",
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
      "banque",
      "support technique",
      "ministère",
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
      "amende",
      "poursuites",
      "sanction",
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

/**
 * نُطبّع الحروف العربية داخل تعبيرات القواعد أيضًا، لأن النص يمر عبر
 * normalizeForMatch قبل المطابقة (ة → ه، أ → ا، ى → ي).
 * لا نُحوّل الحروف اللاتينية إلى صغيرة هنا حتى لا نفسد رموزًا مثل \S.
 */
function normalizeArabicPattern(pattern: RegExp): RegExp {
  const source = pattern.source
    .replace(ARABIC_DIACRITICS, "")
    .replace(TATWEEL, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");

  return new RegExp(source, pattern.flags);
}

interface PatternRule {
  id: string;
  category: string;
  label: string;
  phrase: string;
  weight: number;
  pattern: RegExp;
}

/**
 * قواعد على مستوى الكلمة والرقم، وليس الجملة الكاملة.
 * وجود كلمة وحدها لا يكفي؛ نبحث عن اقتران قريب بين كلمة حساسة ورقم/إجراء.
 */
const PATTERN_RULES: PatternRule[] = [
  {
    id: "otp_number",
    category: "credential",
    label: "رمز تحقق مع أرقام",
    phrase: "رمز تحقق + أرقام",
    weight: 18,
    pattern: normalizeArabicPattern(
      /(?:otp|0tp|one[-\s]?time|verification|security\s+code|رمز|كود|تحقق|تأكيد|تفعيل)[^\d]{0,40}\d{4,8}|\d{4,8}[^\d]{0,40}(?:otp|0tp|one[-\s]?time|verification|security\s+code|رمز|كود|تحقق|تأكيد|تفعيل)/i,
    ),
  },
  {
    id: "iban",
    category: "sensitive",
    label: "آيبان",
    phrase: "آيبان سعودي",
    weight: 18,
    pattern: normalizeArabicPattern(/sa\d{22}/i),
  },
  {
    id: "messaging_phone",
    category: "contact",
    label: "تواصل مع رقم",
    phrase: "رقم واتساب/تلجرام",
    weight: 8,
    pattern: normalizeArabicPattern(
      /(?:whatsapp|telegram|t\.me|wa\.me|واتساب|تلجرام|تليجرام)[^\d]{0,40}\+?\d[\d\s-]{7,14}\d/i,
    ),
  },
  {
    id: "prize_click",
    category: "money",
    label: "جائزة مع دعوة",
    phrase: "جائزة + رابط/ضغط",
    weight: 12,
    pattern: normalizeArabicPattern(
      /(?:prize|winner|جائزة|ربحت|فزت|مكافأة)[\s\S]{0,80}(?:click|اضغط|رابط|link|claim|استلم)/i,
    ),
  },
  {
    id: "delivery_payment",
    category: "payment",
    label: "شحنة مع دفع",
    phrase: "شحنة + رسوم",
    weight: 14,
    pattern: normalizeArabicPattern(
      /(?:package|parcel|delivery|شحنة|شحنتك|طرد|توصيل)[\s\S]{0,80}(?:fee|pay|رسوم|ادفع|دفع)/i,
    ),
  },
  {
    id: "account_verify",
    category: "account_threat",
    label: "تهديد حساب مع تحقق",
    phrase: "حساب معلق + تحقق",
    weight: 16,
    pattern: normalizeArabicPattern(
      /(?:account|حسابك)[\s\S]{0,40}(?:suspended|locked|معلق|موقوف|مجمد)[\s\S]{0,80}(?:verify|تحقق|otp|رمز|code)/i,
    ),
  },
  {
    id: "short_link",
    category: "click",
    label: "رابط مختصر",
    phrase: "رابط مختصر",
    weight: 4,
    pattern: normalizeArabicPattern(
      /(?:^|[^a-z0-9])(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|rb\.gy|shorturl\.at|t\.me|wa\.me)(?:[^a-z0-9]|$)/i,
    ),
  },
];

interface PatternMatch {
  id: string;
  category: string;
  label: string;
  phrase: string;
  weight: number;
  match: string;
}

function luhnValid(value: string): boolean {
  let sum = 0;
  let double = false;

  for (let index = value.length - 1; index >= 0; index -= 1) {
    let digit = Number(value[index]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }

  return sum % 10 === 0;
}

function collectPatternSignals(text: string): PatternMatch[] {
  const matches: PatternMatch[] = [];
  const seen = new Set<string>();

  for (const rule of PATTERN_RULES) {
    if (seen.has(rule.id)) continue;
    const found = rule.pattern.exec(text);
    if (!found) continue;
    seen.add(rule.id);
    matches.push({
      id: rule.id,
      category: rule.category,
      label: rule.label,
      phrase: rule.phrase,
      weight: rule.weight,
      match: found[0].replace(/\s+/g, " ").trim().slice(0, 180),
    });
  }

  const hasCardContext = /(?:card|بطاق|بطاقتك|cvv|cvc|visa|mastercard)/i.test(
    text,
  );
  const cardCandidates = text.match(/\d(?:[ -]?\d){12,18}/g) ?? [];

  for (const candidate of cardCandidates) {
    const digits = candidate.replace(/\D/g, "");
    if (digits.length < 13 || digits.length > 19) continue;
    if (!luhnValid(digits)) continue;

    matches.push({
      id: "card_number",
      category: hasCardContext ? "credential" : "payment",
      label: hasCardContext ? "بطاقة مع رقم صالح" : "رقم يشبه بطاقة",
      phrase: hasCardContext ? "رقم بطاقة صالح" : "رقم طويل",
      weight: hasCardContext ? 16 : 6,
      match: candidate.replace(/\s+/g, " ").trim(),
    });
    break;
  }

  return matches;
}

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

  if (haystack.includes(needle)) return true;

  // Tesseract يدمج حدود الكلمات العربية أحيانًا («رمزالتحقق»).
  // نطابق أيضًا بعد حذف المسافات، حتى لا تفوت الإشارة بسبب الدمج.
  const compactHaystack = haystack.replace(/\s+/g, "");
  const compactNeedle = needle.replace(/\s+/g, "");
  return compactNeedle.length > 0 && compactHaystack.includes(compactNeedle);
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

  let best = "";
  let bestScore = -1;

  for (const line of lines) {
    const normalized = normalizeForMatch(line);
    let score = 0;
    for (const signal of signals) {
      const needle = signal.match ?? signal.phrase;
      if (containsTerm(normalized, needle)) score += signal.weight;
    }
    if (score > bestScore || (score === bestScore && line.length > best.length)) {
      best = line;
      bestScore = score;
    }
  }

  if (!best) best = lines[0];
  return best.length > 240 ? `${best.slice(0, 237)}…` : best;
}

export function analyzeLocally(
  rawText: string,
  ocrConfidence = 100,
): GuardLocalResult {
  const text = rawText.trim();
  const confidence = Math.max(0, Math.min(100, ocrConfidence));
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

  const patternMatches = collectPatternSignals(normalized);
  for (const match of patternMatches) {
    categories.add(match.category);
    if (match.id === "prize_click") categories.add("click");
    if (match.id === "delivery_payment") categories.add("delivery");
    if (match.id === "account_verify") categories.add("credential");

    score += match.weight;
    signals.push({
      category: match.label,
      phrase: match.phrase,
      weight: match.weight,
      match: match.match,
    });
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
  } else if (has("money") && has("click")) {
    score += 6;
  }
  if (has("credential") && has("sensitive") && has("urgency")) {
    score += 8;
  }

  // ثقة OCR المنخفضة تعني نصًا مشوّهًا غالبًا؛ نخفّض الوزن بدل تجاهله كليًا.
  const confidenceFactor =
    confidence >= 60 ? 1 : Math.max(0.55, confidence / 60);
  score = Math.round(score * confidenceFactor);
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

  const hasOtpNumber = patternMatches.some(
    (match) => match.id === "otp_number",
  );
  const confidentEnough = confidence >= 30;

  const shouldEscalate =
    confidentEnough &&
    (hasOtpNumber ||
      (score >= 35 && hasScamShape) ||
      (coreCount >= 2 && score >= 28));

  return {
    score,
    signals,
    sentence: pickSentence(text, signals),
    shouldEscalate,
    strong: confidentEnough && score >= 55,
  };
}
