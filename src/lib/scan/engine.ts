import { getDomain } from "tldts";
import {
  brandTokens,
  officialDomainSet,
  officialDomains,
} from "./official-domains";
import { checkSafeBrowsing, checkUrlhaus, type ProviderOptions } from "./providers";
import type {
  Confidence,
  ScanReason,
  ScanResponse,
  ScanSource,
  Verdict,
} from "./types";

const SUSPICIOUS_TLDS = new Set([
  "xyz",
  "top",
  "click",
  "zip",
  "mov",
  "cam",
  "rest",
  "buzz",
  "icu",
  "cyou",
  "sbs",
  "lol",
]);

const SHORTENERS = new Set([
  "bit.ly",
  "t.co",
  "tinyurl.com",
  "goo.gl",
  "rebrand.ly",
  "cutt.ly",
  "shorturl.at",
  "is.gd",
  "ow.ly",
  "buff.ly",
  "rb.gy",
  "s.id",
]);

const SUSPICIOUS_KEYWORDS = [
  "login",
  "signin",
  "verify",
  "verification",
  "secure",
  "account",
  "update",
  "wallet",
  "payment",
  "invoice",
  "support",
  "otp",
  "password",
  "bank",
  "auth",
  "confirm",
  "unlock",
  "bonus",
  "prize",
  "gift",
  "delivery",
  "shipment",
  "tracking",
];

export class ScanInputError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ScanInputError";
    this.code = code;
  }
}

function isPrivateHost(host: string): boolean {
  const value = host.replace(/^\[|\]$/g, "").toLowerCase();

  if (value === "localhost" || value.endsWith(".localhost")) return true;
  if (value === "0.0.0.0" || value === "::1") return true;
  if (value.endsWith(".local") || value.endsWith(".internal")) return true;
  if (value.startsWith("metadata.")) return true;

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(value)) {
    const [a, b] = value.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }

  if (value.includes(":")) {
    if (
      value.startsWith("fc") ||
      value.startsWith("fd") ||
      value.startsWith("fe80")
    ) {
      return true;
    }
  }

  return false;
}

function isIpLiteral(host: string): boolean {
  const value = host.replace(/^\[|\]$/g, "");
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(value) || value.includes(":");
}

function normalizeInput(raw: string) {
  const trimmed = raw.trim();

  if (!trimmed) {
    throw new ScanInputError("empty", "أدخل رابطًا أولًا.");
  }

  if (trimmed.length > 4096) {
    throw new ScanInputError("too_long", "الرابط طويل جدًا.");
  }

  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new ScanInputError("invalid_url", "الرابط غير صالح. تأكد من كتابته بشكل صحيح.");
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new ScanInputError("bad_scheme", "ندعم روابط http وhttps فقط.");
  }

  if (!url.hostname) {
    throw new ScanInputError("invalid_url", "الرابط لا يحتوي على نطاق صالح.");
  }

  const host = url.hostname.toLowerCase().replace(/\.$/, "");

  if (isPrivateHost(host)) {
    throw new ScanInputError(
      "private_host",
      "لا نفحص العناوين المحلية أو الخاصة لأسباب أمنية.",
    );
  }

  url.hash = "";

  const normalized = url.toString();
  const domain = getDomain(host) ?? host;

  return { url, normalized, host, domain };
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function buildActions(verdict: Verdict): string[] {
  if (verdict === "high_risk") {
    return [
      "لا تفتح الرابط ولا تدخل بياناتك.",
      "إذا أدخلت بياناتك، غيّر كلمة المرور وفعّل التحقق بخطوتين الآن.",
      "أبلغ عن الرابط للجهة الرسمية التي ينتحلها، ولا تعِد إرساله للآخرين.",
    ];
  }

  if (verdict === "suspicious") {
    return [
      "لا تفتح الرابط قبل التحقق من الجهة.",
      "افتح الموقع الرسمي بنفسك، لا من الرابط.",
      "لا تشارك رمز التحقق أو بيانات البطاقة.",
    ];
  }

  if (verdict === "no_indicators") {
    return [
      "تأكد أن النطاق هو النطاق الرسمي للجهة.",
      "لا تدخل بياناتك إلا إذا كنت متأكدًا من الوجهة.",
      "فعّل التحقق بخطوتين لحسابك.",
    ];
  }

  return [
    "لم نستطع التحقق بالكامل؛ لا تعتمد على النتيجة وحدها.",
    "لا تفتح الرابط إذا وصل بطلب بيانات أو دفع.",
    "جرّب لاحقًا أو تواصل مع الجهة عبر قناتها الرسمية.",
  ];
}

export async function analyzeUrl(
  rawUrl: string,
  options: ProviderOptions = {},
): Promise<ScanResponse> {
  const { url, normalized, host, domain } = normalizeInput(rawUrl);
  const signals: ScanReason[] = [];
  const notes: string[] = [];

  const add = (code: string, weight: number, text: string) => {
    if (!signals.some((signal) => signal.code === code)) {
      signals.push({ code, weight, text });
    }
  };

  const official = officialDomainSet.has(domain);

  if (official) {
    notes.push(`النطاق ${domain} مطابق لدليل النطاقات الرسمية.`);
  } else {
    notes.push("لم نطابق النطاق مع دليل النطاقات الرسمية.");
  }

  if (!official) {
    const embedded = officialDomains.find(
      (item) => host.includes(item.domain) && domain !== item.domain,
    );

    if (embedded) {
      add(
        "embedded_official_domain",
        35,
        `الرابط يحتوي على اسم ${embedded.entity} لكن النطاق الحقيقي هو ${domain}.`,
      );
    } else {
      const token = brandTokens.find((brand) => host.includes(brand));
      if (token) {
        add(
          "brand_impersonation",
          25,
          `الرابط يستخدم اسمًا مشابهًا لجهة معروفة (${token}) في نطاق غير رسمي.`,
        );
      }
    }
  }

  const tld = domain.split(".").pop()?.toLowerCase() ?? "";
  if (SUSPICIOUS_TLDS.has(tld)) {
    add(
      "suspicious_tld",
      12,
      `امتداد النطاق .${tld} شائع في حملات التصيّد.`,
    );
  }

  if (host.includes("xn--")) {
    add(
      "punycode",
      20,
      "النطاق يستخدم ترميز Punycode، وقد يكون تشابهًا لنطاق معروف.",
    );
  }

  if (url.username || url.password) {
    add(
      "userinfo",
      20,
      "الرابط يحتوي على @ قبل النطاق، وهي حيلة شائعة لإخفاء الوجهة.",
    );
  }

  if (url.port && !["80", "443", "8080"].includes(url.port)) {
    add("unusual_port", 10, `الرابط يستخدم منفذًا غير معتاد (${url.port}).`);
  }

  if (isIpLiteral(host)) {
    add(
      "ip_literal",
      25,
      "الرابط يستخدم عنوان IP بدل اسم نطاق، وهي علامة مشبوهة.",
    );
  }

  if (normalized.length > 250) {
    add("very_long_url", 10, "الرابط طويل جدًا، وقد يخفي وجهته الحقيقية.");
  } else if (normalized.length > 120) {
    add("long_url", 6, "الرابط أطول من المعتاد.");
  }

  if (host.split(".").filter(Boolean).length >= 5) {
    add(
      "many_subdomains",
      8,
      "الرابط يحتوي على عدد كبير من النطاقات الفرعية.",
    );
  }

  if ((domain.match(/-/g) ?? []).length >= 3) {
    add(
      "many_hyphens",
      6,
      "اسم النطاق يحتوي على شرطات كثيرة، وهو نمط شائع في التصيّد.",
    );
  }

  if (/\d/.test(domain)) {
    add("digits_in_domain", 4, "اسم النطاق يحتوي على أرقام.");
  }

  if (SHORTENERS.has(domain)) {
    add(
      "url_shortener",
      15,
      "رابط مختصر يخفي الوجهة الحقيقية؛ لا تفتحه قبل معرفة مصدره.",
    );
  }

  if (!official) {
    const haystack = `${host}${url.pathname}`.toLowerCase();
    const keywordHits = SUSPICIOUS_KEYWORDS.filter((keyword) =>
      haystack.includes(keyword),
    );

    if (keywordHits.length > 0) {
      add(
        "suspicious_keywords",
        Math.min(18, keywordHits.length * 6),
        `الرابط يحتوي على كلمات شائعة في صفحات التصيّد: ${keywordHits
          .slice(0, 3)
          .join("، ")}.`,
      );
    }
  }

  if (url.protocol === "http:") {
    add("no_https", 5, "الرابط لا يستخدم HTTPS، وقد تكون البيانات غير مشفرة.");
  }

  const [urlhaus, safeBrowsing] = await Promise.all([
    checkUrlhaus(normalized, options),
    checkSafeBrowsing(normalized, options),
  ]);

  const threatHit = urlhaus.status === "hit" || safeBrowsing.status === "hit";

  if (urlhaus.status === "hit") {
    add("urlhaus_hit", 55, "URLhaus يعرف هذا الرابط كتهديد.");
  }

  if (safeBrowsing.status === "hit") {
    add(
      "safe_browsing_hit",
      60,
      "Google Safe Browsing يصنّف هذا الرابط كخطر.",
    );
  }

  if (urlhaus.status === "error") {
    notes.push("تعذّر الوصول إلى URLhaus؛ قد تكون الثقة أقل.");
  }

  if (urlhaus.status === "skipped") {
    notes.push("URLhaus غير مفعّل في هذه النسخة (يتطلب مفتاحًا).");
  }

  if (safeBrowsing.status === "skipped") {
    notes.push("Google Safe Browsing غير مفعّل في هذه النسخة.");
  }

  const sources: ScanSource[] = [
    {
      name: "heuristics",
      label: "تحليل بنية الرابط",
      status: signals.length > 0 ? "hit" : "clean",
    },
    {
      name: "official_domains",
      label: "دليل النطاقات الرسمية",
      status: official ? "hit" : "clean",
      detail: official ? domain : "غير مطابق",
    },
    urlhaus,
    safeBrowsing,
  ];

  const externalChecked = [urlhaus, safeBrowsing].filter(
    (source) => source.status === "hit" || source.status === "clean",
  ).length;

  const officialDiscount = official && !threatHit ? -35 : 0;
  const rawScore =
    signals.reduce((total, signal) => total + signal.weight, 0) +
    officialDiscount;
  const score = Math.max(0, Math.min(100, rawScore));

  const strongSignals = new Set([
    "userinfo",
    "ip_literal",
    "punycode",
    "embedded_official_domain",
    "brand_impersonation",
    "url_shortener",
  ]);
  const hasStrongSignal = signals.some((signal) => strongSignals.has(signal.code));
  const hasTldAndKeywords =
    signals.some((signal) => signal.code === "suspicious_tld") &&
    signals.some((signal) => signal.code === "suspicious_keywords");

  let verdict: Verdict;
  if (score >= 70) {
    verdict = "high_risk";
  } else if (score >= 40 || hasStrongSignal || hasTldAndKeywords) {
    verdict = "suspicious";
  } else {
    verdict = "no_indicators";
  }

  const confidence: Confidence = threatHit
    ? "high"
    : externalChecked >= 1
      ? official
        ? "high"
        : "medium"
      : official || score >= 40 || hasStrongSignal || hasTldAndKeywords
        ? "medium"
        : "low";

  notes.push("لم نتحقق من عمر النطاق أو شهادة TLS في هذه النسخة.");
  notes.push("لا تفحص روابط تحتوي رموز دخول أو بيانات شخصية.");

  const reasons = [...signals].sort((a, b) => b.weight - a.weight).slice(0, 6);

  return {
    verdict,
    score,
    confidence,
    reasons,
    actions: buildActions(verdict),
    lessonId: /otp|verify|تحقق|رمز/.test(normalized.toLowerCase())
      ? "otp"
      : "read-the-domain",
    sources,
    domain,
    urlHash: await sha256(normalized),
    officialDomain: official,
    checkedAt: new Date().toISOString(),
    notes: [...new Set(notes)],
    disclaimer:
      "دِرع لا يضمن أن الرابط آمن بنسبة 100%. النتيجة استرشادية وتعتمد على مصادر عامة.",
  };
}
