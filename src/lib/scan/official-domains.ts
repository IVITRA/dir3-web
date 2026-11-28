export type DomainCategory =
  | "bank"
  | "telecom"
  | "government"
  | "delivery"
  | "platform"
  | "other";

export interface OfficialDomain {
  domain: string;
  entity: string;
  category: DomainCategory;
  note?: string;
}

export const categoryLabels: Record<DomainCategory, string> = {
  bank: "بنك",
  telecom: "اتصالات",
  government: "حكومي",
  delivery: "توصيل",
  platform: "منصة",
  other: "أخرى",
};

/**
 * قائمة استرشادية للنطاقات الرسمية الأكثر انتحالًا.
 * ليست قائمة شاملة، ويجب التحقق من الموقع الرسمي للجهة قبل الاعتماد عليها.
 */
export const officialDomains: OfficialDomain[] = [
  // بنوك
  { domain: "alrajhibank.com.sa", entity: "مصرف الراجحي", category: "bank" },
  { domain: "riyadbank.com", entity: "بنك الرياض", category: "bank" },
  { domain: "snb.com.sa", entity: "البنك الأهلي السعودي", category: "bank" },
  { domain: "alinma.com", entity: "مصرف الإنماء", category: "bank" },
  { domain: "bankalbilad.com", entity: "بنك البلاد", category: "bank" },
  { domain: "saib.com.sa", entity: "البنك السعودي للاستثمار", category: "bank" },
  { domain: "anb.com.sa", entity: "البنك العربي الوطني", category: "bank" },
  { domain: "sabb.com", entity: "البنك السعودي البريطاني", category: "bank" },

  // اتصالات ومدفوعات
  { domain: "stc.com.sa", entity: "stc", category: "telecom" },
  { domain: "mobily.com.sa", entity: "Mobily", category: "telecom" },
  { domain: "zain.com.sa", entity: "Zain", category: "telecom" },
  { domain: "stcpay.com.sa", entity: "STC Pay", category: "other" },
  { domain: "urpay.com.sa", entity: "urpay", category: "other" },

  // حكومي
  { domain: "my.gov.sa", entity: "منصة الحكومة الرقمية", category: "government" },
  { domain: "absher.sa", entity: "أبشر", category: "government" },
  { domain: "nca.gov.sa", entity: "الهيئة الوطنية للأمن السيبراني", category: "government" },
  { domain: "sama.gov.sa", entity: "البنك المركزي السعودي", category: "government" },
  { domain: "moe.gov.sa", entity: "وزارة التعليم", category: "government" },
  { domain: "moh.gov.sa", entity: "وزارة الصحة", category: "government" },
  { domain: "gosi.gov.sa", entity: "التأمينات الاجتماعية", category: "government" },
  { domain: "zatca.gov.sa", entity: "هيئة الزكاة والضريبة والجمارك", category: "government" },
  { domain: "hrsd.gov.sa", entity: "وزارة الموارد البشرية", category: "government" },
  { domain: "qiwa.sa", entity: "قوى", category: "government" },
  { domain: "etimad.sa", entity: "اعتماد", category: "government" },
  { domain: "saudiexchange.sa", entity: "السوق المالية السعودية", category: "government" },

  // توصيل
  { domain: "aramex.com", entity: "Aramex", category: "delivery" },
  { domain: "smsaexpress.com", entity: "SMSA Express", category: "delivery" },
  { domain: "naqel.com.sa", entity: "ناقل", category: "delivery" },
  { domain: "splonline.com.sa", entity: "سبل", category: "delivery" },
  { domain: "jtexpress.sa", entity: "J&T Express", category: "delivery", note: "تحقق من النطاق المحلي" },

  // منصات
  { domain: "amazon.sa", entity: "Amazon السعودية", category: "platform" },
  { domain: "noon.com", entity: "noon", category: "platform" },
  { domain: "jarir.com", entity: "جرير", category: "platform" },
  { domain: "extra.com", entity: "إكسترا", category: "platform" },
  { domain: "careem.com", entity: "Careem", category: "platform" },
  { domain: "hungerstation.com", entity: "HungerStation", category: "platform" },
  { domain: "jahez.net", entity: "جاهز", category: "platform" },
  { domain: "talabat.com", entity: "Talabat", category: "platform" },
  { domain: "mrsool.co", entity: "مرسول", category: "platform" },
  { domain: "tamara.co", entity: "Tamara", category: "platform" },
  { domain: "tabby.ai", entity: "Tabby", category: "platform" },

  // سفر
  { domain: "saudia.com", entity: "الخطوط السعودية", category: "other" },
  { domain: "flynas.com", entity: "flynas", category: "other" },
];

export const officialDomainSet = new Set(officialDomains.map((item) => item.domain));

export const brandTokens = [
  "stcpay",
  "stc",
  "mobily",
  "zain",
  "alrajhi",
  "riyad",
  "snb",
  "alinma",
  "bilad",
  "saib",
  "anb",
  "sabb",
  "absher",
  "nca",
  "sama",
  "moe",
  "moh",
  "gosi",
  "zatca",
  "hrsd",
  "qiwa",
  "etimad",
  "aramex",
  "smsa",
  "naqel",
  "spl",
  "amazon",
  "noon",
  "jarir",
  "extra",
  "careem",
  "hungerstation",
  "jahez",
  "talabat",
  "mrsool",
  "tamara",
  "tabby",
  "saudia",
  "flynas",
  "urpay",
];
