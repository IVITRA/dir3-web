/**
 * كشف «لغة الضغط» العربية داخل صفحة مفحوصة.
 *
 * صفحات التصيّد العربية تعتمد على صياغة استعجال لا ترد في صفحة مشروعة:
 * «تم تعليق حسابك»، «سيتم إغلاق حسابك خلال 24 ساعة»، «شحنتك معلّقة».
 * نطبّع التشكيل والتطويل وأشكال الألف والياء والتاء المربوطة قبل المطابقة،
 * لأن الصفحات تكتب العبارة نفسها بصور إملائية مختلفة.
 *
 * الدالة نقية: تعمل على الخادم وفي الـWorker ولا تحتفظ بأي نص.
 */

const ARABIC_DIACRITICS = /[\u064B-\u065F\u0670]/g;
const TATWEEL = /\u0640/g;
const BIDI_CONTROLS = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

/** يوحّد الصور الإملائية للكلمة العربية قبل المطابقة. */
export function normalizeArabicText(value: string): string {
  return value
    .replace(ARABIC_DIACRITICS, "")
    .replace(TATWEEL, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(BIDI_CONTROLS, " ")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

/**
 * عبارات الضغط. نستبعد عبارات مشروعة عامة مثل «رمز التحقق» وحدها أو
 * «تم تسجيل الدخول»، لأن البنوك والخدمات الحقيقية تكتبها أيضًا.
 */
const PRESSURE_PHRASES = [
  "تم تعليق حسابك",
  "سيتم تعليق حسابك",
  "حسابك معلق",
  "حسابك موقوف",
  "تم ايقاف حسابك",
  "سيتم ايقاف حسابك",
  "تم تجميد حسابك",
  "سيتم اغلاق حسابك",
  "سيتم حذف حسابك",
  "نشاط غير معتاد",
  "دخول غير مصرح",
  "اعاده تفعيل حسابك",
  "تاكيد هويتك خلال",
  "خلال 24 ساعه",
  "خلال 48 ساعه",
  "شحنتك معلقه",
  "طردك محتجز",
  "تم ايقاف بطاقتك",
  "ادخل بياناتك لاستعاده",
  "رمز التحقق لاستعاده",
  "حدثت مشكله في حسابك",
  "تم اختراق حسابك",
  "لتجنب اغلاق حسابك",
  "مطلوب تحديث بياناتك",
];

/**
 * يعيد العبارات المطابقة (بحد أقصى ثلاث) بعد التطبيع.
 * يستدعيها محرك الفحص على عنوان الصفحة ووصفها ومقطع نصها.
 */
export function detectPressurePhrases(text: string): string[] {
  if (!text) return [];

  const normalized = normalizeArabicText(text);
  if (normalized.length < 8) return [];

  const found: string[] = [];

  for (const phrase of PRESSURE_PHRASES) {
    if (normalized.includes(phrase) && !found.includes(phrase)) {
      found.push(phrase);
      if (found.length === 3) break;
    }
  }

  return found;
}
