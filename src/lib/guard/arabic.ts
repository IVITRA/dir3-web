/**
 * تنظيف نص OCR العربي قبل التحليل.
 *
 * Tesseract يقرأ الحروف العربية جيدًا غالبًا، لكنه يدمج حدود الكلمات
 * («رمزالتحقق»، «استعادةالحساب») ويضيف أحيانًا أحرفًا لاتينية قصيرة
 * بجوار الكلمة العربية. نصلح ذلك هنا قبل حساب الإشارات وقبل إرسال
 * النص إلى Gemini، من دون المساس بالنص الإنجليزي أو الأرقام الطويلة.
 */

const ARABIC_LETTER = /[\u0621-\u064A\u066E-\u06D3\u06FA-\u06FF]/;
const ARABIC_ONLY = /^[\u0621-\u064A\u066E-\u06D3\u06FA-\u06FF]+$/;
const ARABIC_DIACRITICS = /[\u064B-\u065F\u0670]/g;
const TATWEEL = /\u0640/g;
const BIDI_CONTROLS = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;
const WORD_GAP =
  "[\\s\\u00A0\\u200E\\u200F\\u202A-\\u202E\\u2066-\\u2069]*";

function canonicalArabic(value: string): string {
  return value
    .replace(ARABIC_DIACRITICS, "")
    .replace(TATWEEL, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function arabicCharPattern(char: string): string {
  if (/[أإآٱا]/.test(char)) return "[أإآٱا]";
  if (/[ىي]/.test(char)) return "[ىي]";
  if (/[ةه]/.test(char)) return "[ةه]";
  if (char === "ـ") return "ـ?";
  return escapeRegExp(char);
}

function arabicWordPattern(value: string): string {
  return [...value].map(arabicCharPattern).join("");
}

function phrasePattern(phrase: string): RegExp {
  const words = phrase.split(/\s+/).map(arabicWordPattern);
  return new RegExp(words.join(WORD_GAP), "g");
}

/** عبارات أمنية شائعة يعيد Tesseract دمج كلماتها. */
const PHRASES = [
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
  "بطاقة هدايا",
  "بطاقة الهدايا",
  "عملة رقمية",
  "محفظة رقمية",
  "تحويل بنكي",
  "رسوم الشحن",
  "عنوان التوصيل",
  "خدمة العملاء",
  "رقم الدعم",
  "الدعم الفني",
  "فريق الأمن",
  "الأمن السيبراني",
  "آخر تنبيه",
  "تنبيه أخير",
  "لا تتجاهل",
  "تم تعليق",
  "تعليق حسابك",
  "أدخل رمز",
  "استعادة الحساب",
  "ميزة الأمان",
  "لا تشارك",
  "أي شخص",
  "إذا لم تتحقق",
  "سيتم إغلاق",
  "تسجيل الدخول",
  "بيانات الدخول",
  "معلومات الحساب",
  "رقم الجوال",
  "البريد الإلكتروني",
].sort((first, second) => second.length - first.length);

const PHRASE_PATTERNS = PHRASES.map((phrase) => ({
  phrase,
  pattern: phrasePattern(phrase),
}));

/**
 * مفردات مساعدة لتقسيم الكلمات المدمجة. ليست قاموسًا عربيًا كاملًا؛
 * فقط الكلمات الشائعة في شاشات الاحتيال والواجهات.
 */
const EXTRA_WORDS = [
  "تم",
  "سيتم",
  "إذا",
  "لم",
  "لن",
  "قد",
  "كان",
  "كانت",
  "يكون",
  "تكون",
  "هو",
  "هي",
  "هم",
  "نحن",
  "أنت",
  "أنا",
  "من",
  "إلى",
  "على",
  "عن",
  "في",
  "مع",
  "هذا",
  "هذه",
  "ذلك",
  "التي",
  "الذي",
  "الذين",
  "ما",
  "ماذا",
  "كيف",
  "لماذا",
  "هل",
  "ثم",
  "أو",
  "و",
  "لكن",
  "حتى",
  "كل",
  "جميع",
  "بعض",
  "غير",
  "قبل",
  "بعد",
  "عند",
  "عندما",
  "لأن",
  "حيث",
  "كما",
  "بين",
  "ضد",
  "دون",
  "خارج",
  "داخل",
  "أمام",
  "خلف",
  "فوق",
  "تحت",
  "أول",
  "آخر",
  "جديد",
  "قديم",
  "جدا",
  "جدًا",
  "أيضا",
  "أيضًا",
  "فقط",
  "دقيقة",
  "دقائق",
  "ساعة",
  "ساعات",
  "يوم",
  "أيام",
  "أسبوع",
  "شهر",
  "سنة",
  "الآن",
  "خلال",
  "إلا",
  "أن",
  "إن",
  "لا",
  "نعم",
  "أي",
  "أية",
  "كثير",
  "قليل",
  "سريع",
  "بسرعة",
  "مؤقتًا",
  "مؤقتا",
  "مؤقت",
  "دائم",
  "دائمًا",
  "نهائي",
  "نهائيًا",
  "أدخل",
  "ادخل",
  "استعادة",
  "الاستعادة",
  "ميزة",
  "الميزة",
  "أمان",
  "الأمان",
  "شخص",
  "أشخاص",
  "مستخدم",
  "المستخدم",
  "موقع",
  "الموقع",
  "صفحة",
  "الصفحة",
  "رسالة",
  "الرسالة",
  "بريد",
  "البريد",
  "إلكتروني",
  "الإلكتروني",
  "هاتف",
  "الهاتف",
  "جوال",
  "الجوال",
  "أرقام",
  "الأرقام",
  "تحقق",
  "التحقق",
  "تأكيد",
  "التأكيد",
  "تفعيل",
  "التفعيل",
  "رمز",
  "الرمز",
  "كلمة",
  "المرور",
  "مرور",
  "بطاقة",
  "البطاقة",
  "رقم",
  "الرقم",
  "حساب",
  "الحساب",
  "حسابك",
  "حسابكم",
  "بيانات",
  "البيانات",
  "معلومات",
  "المعلومات",
  "شخصية",
  "الشخصية",
  "هوية",
  "الهوية",
  "وطنية",
  "الوطنية",
  "مدني",
  "المدني",
  "تاريخ",
  "التاريخ",
  "ميلاد",
  "الميلاد",
  "عنوان",
  "العنوان",
  "وطني",
  "الوطني",
  "آيبان",
  "الآيبان",
  "شحنة",
  "الشحنة",
  "شحنتك",
  "طرد",
  "الطرد",
  "طردك",
  "توصيل",
  "التوصيل",
  "طلب",
  "الطلب",
  "طلبك",
  "رسوم",
  "الرسوم",
  "دفع",
  "الدفع",
  "ادفع",
  "تحويل",
  "التحويل",
  "بنكي",
  "البنكي",
  "جائزة",
  "الجائزة",
  "مبروك",
  "ربحت",
  "فزت",
  "مكافأة",
  "المكافأة",
  "تعويض",
  "التعويض",
  "استرداد",
  "الاسترداد",
  "استرجاع",
  "الاسترجاع",
  "قسيمة",
  "القسيمة",
  "كوبون",
  "الكوبون",
  "خصم",
  "الخصم",
  "عرض",
  "العرض",
  "خاص",
  "الخاص",
  "مجاني",
  "مجانًا",
  "بيتكوين",
  "عملة",
  "العملة",
  "رقمية",
  "الرقمية",
  "محفظة",
  "المحفظة",
  "واتساب",
  "تلجرام",
  "تليجرام",
  "تواصل",
  "التواصل",
  "اتصل",
  "الدعم",
  "دعم",
  "خدمة",
  "الخدمة",
  "العملاء",
  "البنك",
  "المصرف",
  "الهيئة",
  "الوزارة",
  "الشرطة",
  "المحكمة",
  "الفني",
  "فريق",
  "الفريق",
  "الأمن",
  "السيبراني",
  "عاجل",
  "فوري",
  "فورًا",
  "آخر",
  "تنبيه",
  "التنبيه",
  "أخير",
  "تتجاهل",
  "سارع",
  "اضغط",
  "انقر",
  "هنا",
  "افتح",
  "الرابط",
  "رابط",
  "سجل",
  "معلق",
  "موقوف",
  "مجمّد",
  "مجمد",
  "نشاط",
  "معتاد",
  "محاولة",
  "دخول",
  "مصرح",
  "إغلاق",
  "حذف",
  "تجميد",
  "تعليق",
  "إيقاف",
  "ايقاف",
];

const LEXICON = new Set(
  [...PHRASES.flatMap((phrase) => phrase.split(/\s+/)), ...EXTRA_WORDS].map(
    canonicalArabic,
  ),
);

/** كلمات أمنية يجوز أن يلتصق بها مقطع OCR قصير لا معنى له. */
const SENSITIVE_BASES = [
  "التحقق",
  "التأكيد",
  "التفعيل",
  "الحماية",
  "المرور",
  "البطاقة",
  "الهوية",
  "الآيبان",
  "الشحن",
  "التوصيل",
  "العملاء",
  "الأمان",
  "السيبراني",
  "المدني",
  "الميلاد",
  "الوطني",
  "الشخصية",
  "الرقمية",
  "الاستعادة",
  "الاسترداد",
  "الاسترجاع",
  "المكافأة",
  "التعويض",
  "القسيمة",
  "الكوبون",
  "المحفظة",
  "العملة",
];

const SENSITIVE_BASE_PATTERNS = SENSITIVE_BASES.map((base) => ({
  base,
  pattern: new RegExp(`^${arabicWordPattern(base)}`),
}));

/** لواحق عربية صحيحة لا نحذفها عند تنظيف نهاية الكلمة. */
const VALID_SUFFIXES = new Set(
  [
    "ه",
    "ها",
    "هم",
    "هن",
    "ك",
    "كم",
    "كن",
    "نا",
    "ي",
    "ات",
    "ون",
    "ين",
    "ان",
    "تين",
    "هما",
    "كما",
    "ية",
    "يات",
    "يها",
    "يهم",
    "يهن",
    "يك",
    "يكم",
    "يكن",
    "ينا",
  ].map(canonicalArabic),
);

/** أخطاء حرفية متكررة في كلمات أمنية. */
const WORD_FIXES: Array<[RegExp, string]> = [
  [/التحقن/g, "التحقق"],
  // نزيل التشكيل أولًا، لذا نطابق «مؤقنا» لا «مؤقنًا».
  [/مؤقنا/g, "مؤقتًا"],
  // «لم/نم تعليق حسابك» ليست صياغة عربية صحيحة؛ المقصود «تم تعليق حسابك».
  [/[لن]م\s+تعليق\s+حسابك/g, "تم تعليق حسابك"],
];

const KEEP_LATIN = new Set([
  "OTP",
  "PIN",
  "CVV",
  "CVC",
  "IBAN",
  "USDT",
  "SSN",
  "KYC",
  "URL",
  "SMS",
  "ID",
  "API",
  "PDF",
  "QR",
  "BOUCLIER",
]);

function isLexiconWord(value: string): boolean {
  return LEXICON.has(canonicalArabic(value));
}

function betterSegmentation(
  candidate: string[],
  current: string[] | null,
): boolean {
  if (!current) return true;
  if (candidate.length !== current.length) {
    return candidate.length < current.length;
  }

  const candidateMin = Math.min(...candidate.map((part) => part.length));
  const currentMin = Math.min(...current.map((part) => part.length));
  if (candidateMin !== currentMin) return candidateMin > currentMin;

  return candidate[0].length > current[0].length;
}

/**
 * تقسيم كلمة عربية مدمجة إلى كلمتين معروفتين أو أكثر.
 * نرفض التقسيم إن كان أحد الأجزاء حرفًا واحدًا، أو كان الجزء
 * الوحيد الطويل أقل من 3 أحرف (حتى لا نقسم كلمات عادية خطأً).
 */
function segmentArabicToken(core: string): string | null {
  if (core.length < 5 || isLexiconWord(core)) return null;
  if (!ARABIC_ONLY.test(canonicalArabic(core))) return null;

  const best: Array<string[] | null> = new Array(core.length + 1).fill(null);
  best[0] = [];

  for (let end = 1; end <= core.length; end += 1) {
    for (let start = 0; start < end; start += 1) {
      const prefix = best[start];
      if (!prefix) continue;

      const part = core.slice(start, end);
      if (part.length < 2 || !isLexiconWord(part)) continue;

      const candidate = [...prefix, part];
      if (betterSegmentation(candidate, best[end])) best[end] = candidate;
    }
  }

  const parts = best[core.length];
  if (!parts || parts.length < 2) return null;
  if (!parts.some((part) => part.length >= 3)) return null;

  return parts.join(" ");
}

/**
 * يحذف مقطعًا قصيرًا ملتصقًا بنهاية كلمة أمنية، مثل «التحققمي».
 * لا يحذف لواحق عربية صحيحة مثل «ها» أو «كم».
 */
function stripSpuriousSuffix(core: string): string | null {
  if (core.length < 5 || isLexiconWord(core)) return null;

  for (const { pattern } of SENSITIVE_BASE_PATTERNS) {
    const match = core.match(pattern);
    if (!match) continue;

    const remainder = core.slice(match[0].length);
    if (!remainder || remainder.length > 3) continue;

    const canonicalRemainder = canonicalArabic(remainder);
    if (VALID_SUFFIXES.has(canonicalRemainder)) continue;
    if (LEXICON.has(canonicalRemainder)) continue;

    return match[0];
  }

  return null;
}

function repairToken(token: string): string {
  const leading = token.match(/^[^\p{L}\p{M}]*/u)?.[0] ?? "";
  const trailing = token.match(/[^\p{L}\p{M}]*$/u)?.[0] ?? "";
  const core = token.slice(leading.length, token.length - trailing.length);

  if (!core || !ARABIC_LETTER.test(core)) return token;
  if (!ARABIC_ONLY.test(canonicalArabic(core))) return token;
  if (isLexiconWord(core)) return token;

  const segmented = segmentArabicToken(core);
  if (segmented) return `${leading}${segmented}${trailing}`;

  const stripped = stripSpuriousSuffix(core);
  if (stripped) return `${leading}${stripped}${trailing}`;

  return token;
}

function removeLatinNoise(text: string): string {
  return text.replace(/[A-Za-z0-9]+/g, (match, offset: number) => {
    if (match.length > 4) return match;
    if (KEEP_LATIN.has(match.toUpperCase())) return match;

    const before = text[offset - 1] ?? "";
    const after = text[offset + match.length] ?? "";
    if (!ARABIC_LETTER.test(before) && !ARABIC_LETTER.test(after)) {
      return match;
    }

    const hasLower = /[a-z]/.test(match);
    const hasLetter = /[A-Za-z]/.test(match);
    const hasDigit = /\d/.test(match);

    // «B30» أو «igo» أو «ge» عالقة بكلمة عربية = ضجيج OCR.
    if (hasLower || (hasLetter && hasDigit)) return "";
    return match;
  });
}

export function repairArabicOcr(raw: string): string {
  if (!raw) return "";

  // التشكيل يمنع مطابقة قواعد الإصلاح ويشوّش حدود الكلمات، ولا يضيف
  // معنى للتحليل. نزيله قبل أي معالجة.
  let text = raw.replace(BIDI_CONTROLS, "").replace(ARABIC_DIACRITICS, "");
  if (!ARABIC_LETTER.test(text)) {
    return text.replace(/[ \t\u00A0]+/g, " ").trim();
  }

  for (const [pattern, replacement] of WORD_FIXES) {
    text = text.replace(pattern, replacement);
  }

  for (const { phrase, pattern } of PHRASE_PATTERNS) {
    text = text.replace(pattern, phrase);
  }

  text = text
    .split(/(\s+)/)
    .map((part) => (/^\s+$/.test(part) ? part : repairToken(part)))
    .join("");

  text = removeLatinNoise(text);

  return text
    .replace(/[ \t\u00A0]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
