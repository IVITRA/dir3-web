import {
  analyzeUnicodeHost,
  findEmbeddedDomainInPath,
  findNestedDomain,
  isLikelyCredentialPath,
  isPrivateHost,
  normalizeInput,
  type NormalizedInput,
} from "./net";
import { collectLiveEvidence, type LiveEvidence } from "./live";
import { detectBrandLookalike, type BrandLookalike } from "./brand-watch";
import { localizeScanResponse } from "./localize";
import { detectPressurePhrases } from "./arabic-pressure";
import type { Lang } from "../i18n";
import type { ProviderOptions } from "./providers";
import type {
  BrandMatch,
  Confidence,
  RiskCategory,
  RiskCategoryKey,
  ScanDetails,
  ScanReason,
  ScanResponse,
  ScanSource,
  SignalSeverity,
  TrustBreakdown,
  Verdict,
} from "./types";

export { ScanInputError } from "./errors";

const CATEGORY_MAX: Record<RiskCategoryKey, number> = {
  threat: 100,
  identity: 65,
  infrastructure: 55,
  content: 75,
  transport: 30,
  combo: 60,
};

const CATEGORY_LABELS: Record<RiskCategoryKey, string> = {
  threat: "استخبارات التهديد",
  identity: "الهوية والانتحال",
  infrastructure: "البنية التحتية",
  content: "المحتوى والنماذج",
  transport: "النقل والترويسات",
  combo: "تقاطع الإشارات",
};

const SCORED_CATEGORIES: RiskCategoryKey[] = [
  "threat",
  "identity",
  "infrastructure",
  "content",
  "transport",
];

class Collector {
  signals: ScanReason[] = [];
  points: Record<RiskCategoryKey, number> = {
    threat: 0,
    identity: 0,
    infrastructure: 0,
    content: 0,
    transport: 0,
    combo: 0,
  };

  add(
    code: string,
    category: RiskCategoryKey,
    severity: SignalSeverity,
    weight: number,
    text: string,
  ): void {
    if (weight <= 0) return;
    if (this.signals.some((signal) => signal.code === code)) return;

    this.signals.push({ code, category, severity, weight, text });
    this.points[category] += weight;
  }

  baseScore(): number {
    let total = 0;

    for (const key of SCORED_CATEGORIES) {
      total += Math.min(this.points[key], CATEGORY_MAX[key]);
    }

    total += Math.min(this.points.combo, CATEGORY_MAX.combo);
    return Math.round(total);
  }

  breakdown(): RiskCategory[] {
    return (Object.keys(CATEGORY_MAX) as RiskCategoryKey[]).map((key) => ({
      key,
      label: CATEGORY_LABELS[key],
      points: Math.min(this.points[key], CATEGORY_MAX[key]),
      max: CATEGORY_MAX[key],
    }));
  }
}

function daysSince(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return undefined;
  return Math.max(0, Math.floor((Date.now() - time) / 86_400_000));
}

function daysUntil(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return undefined;
  return Math.floor((time - Date.now()) / 86_400_000);
}

function formatAge(days: number): string {
  if (days < 1) return "أقل من يوم";
  if (days < 30) return `${days} يومًا`;
  if (days < 365) return `${Math.round(days / 30)} شهرًا`;
  const years = Math.floor(days / 365);
  return `${years} سنة`;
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

interface EffectiveAge {
  days?: number;
  source: "rdap" | "archive" | "both" | "unknown";
  reregistered: boolean;
}

function effectiveAge(evidence: LiveEvidence): EffectiveAge {
  const rdapDays = daysSince(evidence.rdap?.createdAt);
  const archiveDays = evidence.archive?.ageDays;

  const source: EffectiveAge["source"] =
    rdapDays !== undefined && archiveDays !== undefined
      ? "both"
      : rdapDays !== undefined
        ? "rdap"
        : archiveDays !== undefined
          ? "archive"
          : "unknown";

  let reregistered = false;

  if (evidence.rdap?.createdAt && evidence.archive?.firstSeen) {
    const created = Date.parse(evidence.rdap.createdAt);
    const archived = Date.parse(evidence.archive.firstSeen);

    if (Number.isFinite(created) && Number.isFinite(archived)) {
      const createdDays = daysSince(evidence.rdap.createdAt);
      const gapDays = (created - archived) / 86_400_000;

      reregistered =
        createdDays !== undefined &&
        createdDays < 3 * 365 &&
        gapDays > 365;
    }
  }

  return {
    days: rdapDays ?? archiveDays,
    source,
    reregistered,
  };
}

function brandSeverity(match: BrandMatch, hasCredentials: boolean): {
  weight: number;
  severity: SignalSeverity;
  text: string;
} | null {
  if (match === "typosquat") {
    return {
      weight: 30,
      severity: "high",
      text: "اسم النطاق يشبه اسم الجهة التي تعرّف بها الصفحة مع اختلاف بسيط (تشابه بصري).",
    };
  }

  if (match === "compound") {
    return {
      weight: hasCredentials ? 20 : 10,
      severity: hasCredentials ? "high" : "medium",
      text: "اسم الجهة التي تعرّف بها الصفحة مدسوس داخل نطاق أطول غير مطابق.",
    };
  }

  if (match === "mismatch") {
    return hasCredentials
      ? {
          weight: 24,
          severity: "high",
          text: "الصفحة تعرّف نفسها بجهة لا يطابق اسمها النطاق، ومعها نموذج بيانات حساس.",
        }
      : {
          weight: 6,
          severity: "low",
          text: "اسم الجهة في الصفحة لا يطابق النطاق؛ قد يكون مجرد اسم تجاري مختلف.",
        };
  }

  return null;
}

function collectUrlSignals(
  input: NormalizedInput,
  collector: Collector,
): {
  nested?: string;
  unicode: ReturnType<typeof analyzeUnicodeHost>;
  lookalike?: BrandLookalike;
} {
  const { url, host, domain, normalized } = input;

  if (url.username || url.password) {
    collector.add(
      "userinfo",
      "identity",
      "high",
      22,
      "الرابط يحتوي على @ أو بيانات دخول قبل اسم النطاق، وهي حيلة لإخفاء الوجهة الحقيقية.",
    );
  }

  const nested = findNestedDomain(host);
  if (nested) {
    collector.add(
      "nested_domain",
      "identity",
      "critical",
      42,
      `اسم المضيف يحتوي على نطاق مسجّل آخر (${nested}) قبل النطاق الحقيقي ${domain}؛ هذا نمط انتحال شائع.`,
    );
  }

  const embeddedInPath = findEmbeddedDomainInPath(url.pathname, domain);
  if (embeddedInPath) {
    collector.add(
      "embedded_domain_path",
      "identity",
      "medium",
      16,
      `مسار الرابط يحتوي على نطاق آخر (${embeddedInPath}) بينما النطاق الحقيقي هو ${domain}.`,
    );
  }

  const unicode = analyzeUnicodeHost(host);

  if (unicode.bidiControl) {
    collector.add(
      "bidi_control",
      "identity",
      "critical",
      32,
      "اسم النطاق يحتوي على محارف تحكم باتجاه النص (RTL/LTR)، وهي طريقة لإخفاء الامتداد الحقيقي.",
    );
  }

  if (unicode.mixedScript) {
    collector.add(
      "mixed_script",
      "identity",
      "high",
      26,
      "اسم النطاق يخلط أبجديات مختلفة داخل الكلمة نفسها، وهو أسلوب انتحال بصري (homograph).",
    );
  }

  if (unicode.zeroWidth) {
    collector.add(
      "zero_width",
      "identity",
      "high",
      18,
      "اسم النطاق يحتوي على محارف غير مرئية بعرض صفري.",
    );
  }

  const lookalike = detectBrandLookalike(host);
  if (lookalike) {
    const weight =
      lookalike.kind === "typosquat"
        ? 30
        : lookalike.kind === "subdomain"
          ? 28
          : 26;

    collector.add(
      "brand_lookalike",
      "identity",
      "high",
      weight,
      `اسم النطاق يوحي بعلامة «${lookalike.brand}» دون أن يكون نطاقها الرسمي (${lookalike.official}).`,
    );
  }

  if (url.port && !["", "80", "443", "8080", "8443"].includes(url.port)) {
    collector.add(
      "unusual_port",
      "identity",
      "medium",
      10,
      `الرابط يستخدم منفذًا غير معتاد (${url.port}) بعيدًا عن 80/443.`,
    );
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) {
    collector.add(
      "ip_literal",
      "identity",
      "high",
      26,
      "الرابط يستخدم عنوان IP بدل اسم نطاق، وهو نادر في المواقع الرسمية.",
    );
  }

  const labelCount = host.split(".").filter(Boolean).length;
  if (labelCount >= 5) {
    collector.add(
      "many_subdomains",
      "identity",
      "low",
      7,
      "اسم المضيف يحتوي على عدد كبير من المستويات الفرعية.",
    );
  }

  if ((domain.match(/-/g) ?? []).length >= 3) {
    collector.add(
      "many_hyphens",
      "identity",
      "low",
      6,
      "اسم النطاق يحتوي على شرطات كثيرة، وهو نمط شائع في نطاقات التصيّد.",
    );
  }

  if (/\d/.test(domain)) {
    collector.add(
      "digits_in_domain",
      "identity",
      "low",
      3,
      "اسم النطاق يحتوي على أرقام.",
    );
  }

  if (normalized.length > 250) {
    collector.add(
      "very_long_url",
      "identity",
      "low",
      7,
      "الرابط طويل جدًا، وقد يُستخدم لإخفاء الوجهة الحقيقية.",
    );
  } else if (normalized.length > 120) {
    collector.add(
      "long_url",
      "identity",
      "info",
      3,
      "الرابط أطول من المعتاد.",
    );
  }

  if (isLikelyCredentialPath(url.pathname) && !nested) {
    collector.add(
      "credential_path",
      "identity",
      "low",
      5,
      "مسار الرابط يحتوي كلمات شائعة في صفحات تسجيل الدخول أو التحقق.",
    );
  }

  return { nested: nested ?? undefined, unicode, lookalike: lookalike ?? undefined };
}

function collectInfrastructureSignals(
  evidence: LiveEvidence,
  collector: Collector,
  hasCredentials: boolean,
): EffectiveAge {
  const age = effectiveAge(evidence);

  if (evidence.dns?.nxdomain) {
    collector.add(
      "nxdomain",
      "infrastructure",
      "high",
      28,
      "النطاق لا يُحل عبر DNS حاليًا؛ قد يكون محذوفًا أو غير مسجّل بعد.",
    );
  } else if (evidence.dns && evidence.dns.ok && evidence.dns.addresses.length === 0) {
    collector.add(
      "no_address",
      "infrastructure",
      "medium",
      14,
      "لم نجد عنوان IP للنطاق عبر DNS.",
    );
  }

  if (age.days !== undefined) {
    if (age.days < 14) {
      collector.add(
        "domain_age_14",
        "infrastructure",
        "high",
        40,
        `عمر النطاق ${formatAge(age.days)} فقط، وهذا من أقوى مؤشرات المواقع المؤقتة.`,
      );
    } else if (age.days < 30) {
      collector.add(
        "domain_age_30",
        "infrastructure",
        "high",
        35,
        `عمر النطاق ${formatAge(age.days)} فقط.`,
      );
    } else if (age.days < 90) {
      collector.add(
        "domain_age_90",
        "infrastructure",
        "medium",
        27,
        `عمر النطاق ${formatAge(age.days)} فقط.`,
      );
    } else if (age.days < 180) {
      collector.add(
        "domain_age_180",
        "infrastructure",
        "medium",
        20,
        `عمر النطاق ${formatAge(age.days)} فقط.`,
      );
    } else if (age.days < 365) {
      collector.add(
        "domain_age_365",
        "infrastructure",
        "low",
        12,
        `عمر النطاق ${formatAge(age.days)}.`,
      );
    }
  } else if (evidence.archive?.ok && !evidence.archive.firstSeen) {
    collector.add(
      "no_history",
      "infrastructure",
      "medium",
      8,
      "لا يوجد سجل أرشفة معروف للنطاق، وقد يكون جديدًا أو غير مستخدم سابقًا.",
    );
  }

  if (age.reregistered && evidence.rdap?.createdAt) {
    collector.add(
      "reregistered",
      "infrastructure",
      "high",
      16,
      `سجل التسجيل الحالي أحدث بكثير من أول أرشفة للنطاق (${formatAge(age.days ?? 0)})؛ قد يكون النطاق أُعيد تسجيله بعد انتهاء ملكيته.`,
    );
  }

  const expiresIn = daysUntil(evidence.rdap?.expiresAt);
  if (expiresIn !== undefined && expiresIn < 0) {
    collector.add(
      "domain_expired",
      "infrastructure",
      "high",
      30,
      "تاريخ انتهاء تسجيل النطاق مضى بالفعل.",
    );
  } else if (expiresIn !== undefined && expiresIn <= 30) {
    collector.add(
      "domain_expiring",
      "infrastructure",
      "medium",
      14,
      `تسجيل النطاق ينتهي خلال ${expiresIn} يومًا.`,
    );
  }

  const holdStatus = (evidence.rdap?.statuses ?? []).find((status) =>
    /clienthold|serverhold|pendingdelete|redemptionperiod|pendingtransfer/i.test(
      status,
    ),
  );

  if (holdStatus) {
    collector.add(
      "domain_hold",
      "infrastructure",
      "high",
      24,
      `سجل النطاق في حالة تعليق أو حذف (${holdStatus}).`,
    );
  }

  if (
    hasCredentials &&
    evidence.dns?.ok &&
    !evidence.dns.mx.length &&
    !evidence.dns.spf &&
    !evidence.dns.dmarc
  ) {
    collector.add(
      "no_mail_auth",
      "infrastructure",
      "low",
      5,
      "النطاق يطلب بيانات حساسة لكنه بلا سجلات بريد أو مصادقة بريد (SPF/DMARC).",
    );
  }

  return age;
}

function collectTransportSignals(
  evidence: LiveEvidence,
  collector: Collector,
): void {
  const http = evidence.http;
  const finalIsHttps = http?.ok
    ? http.finalUrl.startsWith("https:")
    : true;

  if (http?.ok && !finalIsHttps) {
    collector.add(
      "no_https",
      "transport",
      "medium",
      12,
      "الصفحة النهائية تُقدَّم عبر HTTP غير مشفّر.",
    );
  }

  if (http?.tlsError && !/فشل اتصال HTTPS/.test(http.tlsError)) {
    collector.add(
      "tls_error",
      "transport",
      "high",
      35,
      `فشل التحقق من شهادة TLS: ${http.tlsError.slice(0, 140)}`,
    );
  }

  if (!http?.ok) return;

  const challenge = Boolean(evidence.page?.challengePage);

  if (!challenge && http.cookiesInsecure && http.cookiesInsecure > 0) {
    collector.add(
      "insecure_cookies",
      "transport",
      "medium",
      Math.min(9, http.cookiesInsecure * 3),
      `${http.cookiesInsecure} ملف تعريف ارتباط بلا خاصية Secure.`,
    );
  }

  if (!challenge) {
    const grade = http.headerGrade;
    if (grade === "F" || grade === "E" || grade === "D") {
      collector.add(
        "weak_headers",
        "transport",
        grade === "F" ? "medium" : "low",
        grade === "F" ? 10 : grade === "E" ? 8 : 6,
        `ترويسات الحماية ضعيفة (التقدير ${grade}).`,
      );
    } else if (grade === "C") {
      collector.add(
        "moderate_headers",
        "transport",
        "info",
        2,
        "ترويسات الحماية متوسطة (التقدير C).",
      );
    }
  }
}

function collectContentSignals(
  evidence: LiveEvidence,
  collector: Collector,
): { hasCredentials: boolean } {
  const page = evidence.page;
  if (!page) return { hasCredentials: false };

  const crossOriginPassword = page.forms.filter(
    (form) =>
      form.password &&
      (form.actionKind === "cross" ||
        form.actionKind === "ip" ||
        form.actionKind === "data" ||
        form.actionKind === "javascript"),
  );

  if (crossOriginPassword.length > 0) {
    const action = crossOriginPassword[0]?.action || "وجهة أخرى";
    collector.add(
      "cross_origin_password",
      "content",
      "critical",
      55,
      `نموذج كلمة المرور يرسل البيانات إلى وجهة مختلفة عن النطاق (${action.slice(0, 90)}).`,
    );
  } else if (page.passwordInputs > 0) {
    collector.add(
      "password_form",
      "content",
      "medium",
      14,
      "الصفحة تحتوي نموذج كلمة مرور.",
    );
  }

  const insecurePassword = page.forms.filter(
    (form) => form.password && form.insecure && form.actionKind === "same",
  );

  if (insecurePassword.length > 0) {
    collector.add(
      "insecure_password_form",
      "transport",
      "high",
      16,
      "نموذج كلمة المرور يُرسل عبر اتصال غير مشفّر.",
    );
  }

  const crossOriginEmail = page.forms.filter(
    (form) =>
      !form.password &&
      form.email &&
      (form.actionKind === "cross" || form.actionKind === "ip"),
  );

  if (crossOriginEmail.length > 0) {
    collector.add(
      "cross_origin_email",
      "content",
      "medium",
      14,
      "نموذج البريد الإلكتروني يرسل البيانات إلى نطاق آخر.",
    );
  }

  if (page.cardInputs > 0) {
    collector.add(
      "card_form",
      "content",
      "high",
      30,
      "الصفحة تطلب بيانات بطاقة دفع (رقم البطاقة أو CVV).",
    );
  }

  if (page.seedInputs > 0) {
    collector.add(
      "seed_form",
      "content",
      "critical",
      55,
      "الصفحة تطلب عبارة استرداد محفظة أو مفتاحًا خاصًا؛ لا يوجد سبب مشروع لطلبها في موقع ويب.",
    );
  }

  if (page.otpInputs > 0) {
    collector.add(
      "otp_form",
      "content",
      "medium",
      12,
      "الصفحة تطلب رمز تحقق (OTP) أو رمز أمان.",
    );
  }

  if (page.hiddenIframes > 0) {
    collector.add(
      "hidden_iframe",
      "content",
      "medium",
      15,
      `${page.hiddenIframes} إطار مخفي (iframe) داخل الصفحة.`,
    );
  }

  // صفحة تحدّي WAF تكون مشوّشة بطبيعتها؛ لا نحسبها كإشارة على الموقع الحقيقي.
  if (page.obfuscation.length > 0 && !page.challengePage) {
    const strong = page.obfuscation.some((label) =>
      ["packer", "eval", "document.write", "base64-blob"].includes(label),
    );

    collector.add(
      "obfuscated_js",
      "content",
      strong ? "high" : "medium",
      strong ? 18 : 10,
      `جافاسكربت داخل الصفحة يستخدم تشويشًا (${page.obfuscation.join("، ")}).`,
    );
  }

  if (page.metaRefreshCrossDomain) {
    collector.add(
      "meta_refresh_cross",
      "content",
      "medium",
      14,
      "الصفحة تعيد التوجيه تلقائيًا إلى نطاق آخر عبر meta refresh.",
    );
  }

  if (page.jsRedirectCrossDomain) {
    collector.add(
      "js_redirect_cross",
      "content",
      "medium",
      14,
      "الصفحة تعيد التوجيه عبر جافاسكربت إلى نطاق آخر.",
    );
  }

  if (page.downloadLinks.length > 0) {
    const hasCredentials =
      page.passwordInputs > 0 || page.cardInputs > 0 || page.seedInputs > 0;

    collector.add(
      "download_links",
      "content",
      hasCredentials ? "high" : "low",
      hasCredentials ? 22 : 10,
      `الصفحة تعرض ${page.downloadLinks.length} ملفًا قابلًا للتنفيذ أو أرشيفًا للتنزيل.`,
    );
  }

  if (page.parked) {
    collector.add(
      "parked",
      "content",
      "medium",
      22,
      "الصفحة تبدو نطاقًا معروضًا للبيع أو موقوفًا (parked).",
    );
  } else if (page.underConstruction) {
    collector.add(
      "under_construction",
      "content",
      "low",
      5,
      "الصفحة تبدو قيد الإنشاء.",
    );
  }

  if (
    page.canonicalDomain &&
    evidence.http?.finalDomain &&
    page.canonicalDomain !== evidence.http.finalDomain
  ) {
    collector.add(
      "canonical_mismatch",
      "content",
      "medium",
      10,
      `الرابط الأساسي (canonical) يشير إلى نطاق آخر (${page.canonicalDomain}).`,
    );
  }

  const hasCredentials =
    page.passwordInputs > 0 ||
    page.cardInputs > 0 ||
    page.seedInputs > 0 ||
    page.otpInputs > 0;

  if (hasCredentials && !page.hasPrivacy && !page.hasAbout && !page.hasContact) {
    collector.add(
      "no_trust_pages",
      "content",
      "low",
      7,
      "الصفحة تطلب بيانات حساسة لكنها بلا صفحات تعريف أو خصوصية أو تواصل.",
    );
  }

  // صياغة الضغط العربية نمط تصيّد لا يرد في صفحة مشروعة. نفحص عنوان
  // الصفحة ووصفها ومقطع نصها، ونرفع الوزن عندما تتكرر العبارات أو توجد
  // بيانات حساسة على الصفحة نفسها.
  if (!page.challengePage) {
    const pressure = detectPressurePhrases(
      `${page.title ?? ""} ${page.description ?? ""} ${page.textSample}`,
    );

    if (pressure.length > 0) {
      const repeated = pressure.length >= 2 || hasCredentials;

      collector.add(
        "arabic_pressure",
        "content",
        repeated ? "medium" : "low",
        repeated ? 16 : 8,
        `الصفحة تستخدم صياغة ضغط شائعة في التصيّد بالعربية: ${pressure.join("، ")}.`,
      );
    }
  }

  const brand = brandSeverity(page.brandMatch, hasCredentials);
  if (brand) {
    collector.add(
      "brand_mismatch",
      "identity",
      brand.severity,
      brand.weight,
      brand.text,
    );
  }

  return { hasCredentials };
}

function collectCloakingSignals(
  evidence: LiveEvidence,
  collector: Collector,
  hasCredentials: boolean,
): void {
  const cloaking = evidence.cloaking;
  if (!cloaking) return;

  if (cloaking.result === "different") {
    if (cloaking.passwordChanged) {
      collector.add(
        "cloaking_password",
        "content",
        "critical",
        34,
        cloaking.detail ??
          "الموقع يعرض نموذج كلمة مرور مختلفًا حسب هوية الزائر (cloaking).",
      );
    } else if (cloaking.botOnly) {
      collector.add(
        "cloaking_bot_only",
        "content",
        "high",
        22,
        "الموقع يمنع الزائر العادي ويسمح للزاحف فقط، وهو سلوك تمويه.",
      );
    } else if (cloaking.titleChanged) {
      collector.add(
        "cloaking_title",
        "content",
        "medium",
        14,
        "عنوان الصفحة يتغير حسب هوية الزائر (cloaking).",
      );
    } else {
      collector.add(
        "cloaking_content",
        "content",
        "medium",
        16,
        cloaking.detail ?? "المحتوى يختلف بشكل كبير حسب هوية الزائر.",
      );
    }
  } else if (cloaking.result === "blocked" && hasCredentials) {
    collector.add(
      "cloaking_blocked",
      "content",
      "low",
      8,
      "الموقع يحجب زاحف Googlebot بينما يعرض نموذج بيانات للمستخدم.",
    );
  }
}

function collectCombos(
  evidence: LiveEvidence,
  collector: Collector,
  context: {
    nested?: string;
    unicode: ReturnType<typeof analyzeUnicodeHost>;
    age: EffectiveAge;
    hasCredentials: boolean;
    passwordForm: boolean;
    lookalike?: BrandLookalike;
  },
): void {
  const cloakingDifferent = evidence.cloaking?.result === "different";
  const page = evidence.page;

  if (context.nested && context.hasCredentials) {
    collector.add(
      "combo_nested_credentials",
      "combo",
      "critical",
      35,
      "نطاق مسجّل مدسوس داخل اسم المضيف + نموذج بيانات حساس: انتحال مركّب.",
    );
  }

  if (context.unicode.bidiControl && context.hasCredentials) {
    collector.add(
      "combo_bidi_credentials",
      "combo",
      "critical",
      32,
      "محارف تحكم باتجاه النص + نموذج بيانات حساس: إخفاء متعمّد للوجهة.",
    );
  }

  if (context.unicode.mixedScript && context.hasCredentials) {
    collector.add(
      "combo_mixed_credentials",
      "combo",
      "high",
      24,
      "خلط أبجديات في النطاق + نموذج بيانات حساس: انتحال بصري.",
    );
  }

  if (cloakingDifferent && context.hasCredentials) {
    collector.add(
      "combo_cloaking_credentials",
      "combo",
      "critical",
      32,
      "تمويه المحتوى حسب هوية الزائر + نموذج بيانات حساس.",
    );
  }

  if (
    page &&
    ["mismatch", "typosquat", "compound"].includes(page.brandMatch) &&
    context.passwordForm
  ) {
    collector.add(
      "combo_brand_password",
      "combo",
      "high",
      22,
      "اسم جهة لا يطابق النطاق + نموذج كلمة مرور.",
    );
  }

  const pageBrandMismatch = page
    ? ["mismatch", "typosquat", "compound"].includes(page.brandMatch)
    : false;

  if (context.lookalike && context.passwordForm && !pageBrandMismatch) {
    collector.add(
      "combo_lookalike_password",
      "combo",
      "critical",
      32,
      `اسم النطاق يوحي بعلامة «${context.lookalike.brand}» + نموذج كلمة مرور.`,
    );
  }

  if (
    context.age.days !== undefined &&
    context.age.days < 90 &&
    context.hasCredentials
  ) {
    collector.add(
      "combo_new_credentials",
      "combo",
      "high",
      18,
      "نطاق حديث جدًا + نموذج بيانات حساس.",
    );
  }

  if (
    evidence.ip?.hostingLike &&
    context.age.days !== undefined &&
    context.age.days < 180 &&
    context.hasCredentials
  ) {
    collector.add(
      "combo_hosting_new_credentials",
      "combo",
      "medium",
      10,
      "استضافة سحابية + نطاق حديث + نموذج بيانات.",
    );
  }

  if (page?.parked && context.hasCredentials) {
    collector.add(
      "combo_parked_credentials",
      "combo",
      "high",
      20,
      "صفحة موقوفة/معروضة للبيع + نموذج بيانات.",
    );
  }
}

interface TrustResult extends TrustBreakdown {
  applied: boolean;
}

function collectTrust(evidence: LiveEvidence, age: EffectiveAge): TrustResult {
  const reasons: string[] = [];
  let points = 0;

  if (evidence.dns?.nxdomain) {
    return { points: 0, reasons, applied: false };
  }

  const deduct = (value: number, reason: string) => {
    points -= value;
    reasons.push(reason);
  };

  if (age.days !== undefined) {
    if (age.days >= 3650) {
      deduct(12, `عمر النطاق يتجاوز 10 سنوات (${formatAge(age.days)}).`);
    } else if (age.days >= 1825) {
      deduct(8, `عمر النطاق يتجاوز 5 سنوات (${formatAge(age.days)}).`);
    } else if (age.days >= 730) {
      deduct(4, `عمر النطاق يتجاوز سنتين (${formatAge(age.days)}).`);
    }
  }

  if (evidence.dns?.dnssec) {
    deduct(3, "النطاق يدعم DNSSEC.");
  }

  if (evidence.dns?.spf && evidence.dns?.dmarc) {
    deduct(4, "النطاق يطبّق SPF وDMARC للبريد.");
  }

  const certAge = daysSince(evidence.certs?.oldestAt);
  if (evidence.certs?.ok && certAge !== undefined && certAge >= 730) {
    deduct(3, `تاريخ شهادات TLS يمتد ${formatAge(certAge)}.`);
  }

  if (
    evidence.http?.ok &&
    evidence.http.tlsOk &&
    ["A", "B"].includes(evidence.http.headerGrade)
  ) {
    deduct(3, `شهادة TLS سليمة وترويسات حماية بتقدير ${evidence.http.headerGrade}.`);
  }

  const google = evidence.threats.find(
    (check) => check.source.name === "google_sb",
  );
  if (
    google?.source.status === "clean" &&
    age.days !== undefined &&
    age.days >= 180
  ) {
    deduct(2, "Google Safe Browsing لا يعرف محتوى غير آمن على النطاق.");
  }

  const otx = evidence.threats.find((check) => check.source.name === "otx");
  if (
    otx?.source.status === "clean" &&
    age.days !== undefined &&
    age.days >= 180
  ) {
    deduct(1, "لا تقارير تهديد حديثة في OTX.");
  }

  const capped = Math.max(-20, points);

  return {
    points: capped,
    reasons,
    applied: capped < 0,
  };
}

function criticalFloor(
  evidence: LiveEvidence,
  context: {
    nested?: string;
    unicode: ReturnType<typeof analyzeUnicodeHost>;
    hasCredentials: boolean;
    passwordForm: boolean;
    threatMax: number;
    signals: ScanReason[];
    lookalike?: BrandLookalike;
  },
): { floor: number; reason?: string } {
  const page = evidence.page;

  if (context.threatMax >= 75) {
    return {
      floor: 92,
      reason: "مصدر تهديد موثوق يصنّف النطاق أو الرابط كخطر.",
    };
  }

  if (
    evidence.http?.tlsError &&
    !/فشل اتصال HTTPS/.test(evidence.http.tlsError)
  ) {
    return {
      floor: 40,
      reason: "شهادة TLS غير سليمة أو فشل مصافحة آمن.",
    };
  }

  if (page) {
    const crossOriginPassword = page.forms.some(
      (form) =>
        form.password &&
        (form.actionKind === "cross" ||
          form.actionKind === "ip" ||
          form.actionKind === "data" ||
          form.actionKind === "javascript"),
    );

    if (crossOriginPassword) {
      return {
        floor: 85,
        reason: "نموذج كلمة المرور يرسل البيانات خارج النطاق.",
      };
    }

    if (page.seedInputs > 0) {
      return {
        floor: 88,
        reason: "طلب عبارة استرداد المحفظة أو المفتاح الخاص.",
      };
    }

    if (context.lookalike && context.passwordForm) {
      return {
        floor: 82,
        reason: `نطاق يوحي بعلامة «${context.lookalike.brand}» مع نموذج كلمة مرور.`,
      };
    }

    if (page.cardInputs > 0 && page.passwordInputs > 0) {
      return {
        floor: 78,
        reason: "طلب بيانات بطاقة وكلمة مرور معًا.",
      };
    }

    if (page.brandMatch === "mismatch" && context.hasCredentials) {
      return {
        floor: 78,
        reason: "اسم جهة لا يطابق النطاق مع طلب بيانات حساسة.",
      };
    }

    if (page.forms.some((form) => form.password && form.insecure)) {
      return {
        floor: 65,
        reason: "نموذج كلمة مرور يُرسل عبر اتصال غير مشفّر.",
      };
    }
  }

  if (context.nested && context.passwordForm) {
    return {
      floor: 88,
      reason: "نطاق مدسوس داخل اسم المضيف مع نموذج كلمة مرور.",
    };
  }

  if (context.unicode.bidiControl && context.hasCredentials) {
    return {
      floor: 88,
      reason: "محارف تحكم باتجاه النص مع نموذج بيانات.",
    };
  }

  if (
    evidence.cloaking?.result === "different" &&
    evidence.cloaking.passwordChanged
  ) {
    return {
      floor: 82,
      reason: "تمويه نموذج كلمة المرور حسب هوية الزائر.",
    };
  }

  const strongIdentity = context.signals.find((signal) =>
    ["userinfo", "bidi_control", "mixed_script", "ip_literal"].includes(
      signal.code,
    ),
  );

  if (strongIdentity) {
    return { floor: 40, reason: strongIdentity.text };
  }

  return { floor: 0 };
}

function buildActions(
  verdict: Verdict,
  evidence: LiveEvidence,
  nested: string | undefined,
  nestedDomain: string | undefined,
  hasCredentials: boolean,
  lookalike?: BrandLookalike,
): string[] {
  const actions: string[] = [];

  if (evidence.page?.challengePage && verdict === "unknown") {
    actions.push(
      "الموقع يحجب الفحص الآلي؛ النتيجة غير حاسمة، تعامل مع الرابط بحذر.",
    );
  }

  if (verdict === "high_risk") {
    actions.push("لا تفتح الرابط ولا تدخل أي بيانات.");
    actions.push(
      "إذا أدخلت بياناتك، غيّر كلمة المرور وفعّل التحقق بخطوتين فورًا، وراقب حسابك البنكي.",
    );
    actions.push(
      "أبلغ الجهة الرسمية التي ينتحلها الموقع، ولا تعِد إرسال الرابط للآخرين.",
    );
  } else if (verdict === "suspicious") {
    actions.push("لا تفتح الرابط قبل التحقق من الجهة عبر قناتها الرسمية.");
    actions.push("افتح الموقع الرسمي بنفسك من تطبيق الجهة أو محرك البحث، لا من الرابط.");
    actions.push("لا تشارك رمز التحقق أو بيانات البطاقة أو عبارة الاسترداد.");
  } else if (verdict === "no_indicators") {
    actions.push("تأكد أن النطاق هو النطاق الرسمي للجهة قبل إدخال أي بيانات.");
    actions.push("افتح الموقع من تطبيق الجهة أو من رابط حفظته بنفسك.");
    actions.push("فعّل التحقق بخطوتين لحساباتك المهمة.");
  } else {
    actions.push("لم نستطع التحقق بالكامل؛ لا تعتمد على النتيجة وحدها.");
    actions.push("لا تفتح الرابط إذا وصل بطلب بيانات أو دفع أو رمز تحقق.");
    actions.push("جرّب لاحقًا أو تواصل مع الجهة عبر قناتها الرسمية.");
  }

  const page = evidence.page;

  if (page?.seedInputs) {
    actions.unshift(
      "لا تدخل عبارة الاسترداد أو المفتاح الخاص في أي موقع؛ لا جهة شرعية تطلبها.",
    );
  }

  if (page?.cardInputs) {
    actions.push("لا تدخل بيانات البطاقة؛ استخدم تطبيق البنك أو صفحته الرسمية.");
  }

  if (page?.otpInputs) {
    actions.push("لا تشارك رمز التحقق (OTP) مع أي شخص أو موقع.");
  }

  if (nested) {
    actions.push(
      `تذكّر: النطاق الحقيقي هو ${nestedDomain ?? evidence.input.domain}، وما قبله مجرد اسم مضيف.`,
    );
  }

  if (evidence.cloaking?.result === "different") {
    actions.push("الموقع يعرض محتوى مختلفًا للزوار والزوار الآليين؛ هذا سلوك تمويه.");
  }

  if (page?.parked) {
    actions.push("الصفحة تبدو نطاقًا معروضًا للبيع أو غير مستخدم؛ لا تدخل بيانات.");
  }

  if (lookalike) {
    actions.push(
      `النطاق يوحي بعلامة «${lookalike.brand}» وليس نطاقها الرسمي (${lookalike.official})؛ اكتب العنوان الرسمي بنفسك.`,
    );
  }

  if (!hasCredentials && verdict === "no_indicators") {
    actions.push("تذكّر: غياب المؤشرات لا يعني ضمان الأمان بنسبة 100%.");
  }

  return [...new Set(actions)].slice(0, 6);
}

function pickLesson(
  verdict: Verdict,
  evidence: LiveEvidence,
  nested: string | undefined,
): string {
  const page = evidence.page;

  if (page?.seedInputs || page?.cardInputs) return "secure-account";
  if (page?.otpInputs) return "otp";
  if (page?.passwordInputs && (nested || verdict === "high_risk")) return "otp";
  if (verdict === "high_risk") return "secure-account";
  return "read-the-domain";
}

function buildSources(
  evidence: LiveEvidence,
  age: EffectiveAge,
  collector: Collector,
): ScanSource[] {
  const sources: ScanSource[] = [];
  const dns = evidence.dns;

  if (!dns) {
    sources.push({
      name: "dns",
      label: "DNS حي",
      status: "error",
      detail: "تعذّر استعلام DNS",
    });
  } else {
    sources.push({
      name: "dns",
      label: "DNS حي",
      status: dns.nxdomain ? "hit" : dns.ok ? "clean" : "error",
      detail: dns.nxdomain
        ? "النطاق غير موجود"
        : dns.ok
          ? `${dns.addresses.length} عنوان · ${dns.nameservers.length} خادم أسماء${dns.dnssec ? " · DNSSEC" : ""}`
          : "استجابة غير مكتملة",
    });
  }

  const rdap = evidence.rdap;
  if (!rdap) {
    sources.push({
      name: "rdap",
      label: "سجل التسجيل (RDAP)",
      status: "error",
      detail: "تعذّر الوصول إلى RDAP",
    });
  } else if (!rdap.available) {
    sources.push({
      name: "rdap",
      label: "سجل التسجيل (RDAP)",
      status: "skipped",
      detail: "الامتداد لا يوفر RDAP",
    });
  } else {
    const young = age.days !== undefined && age.days < 180;
    const risky = young || Boolean(rdap.statuses.find((status) =>
      /clienthold|serverhold|pendingdelete|redemptionperiod|pendingtransfer/i.test(status),
    ));

    sources.push({
      name: "rdap",
      label: "سجل التسجيل (RDAP)",
      status: risky ? "hit" : "clean",
      detail: [
        rdap.registrar,
        age.days !== undefined ? `العمر ${formatAge(age.days)}` : undefined,
      ]
        .filter(Boolean)
        .join(" · ") || "مسجّل",
    });
  }

  const archive = evidence.archive;
  sources.push({
    name: "archive",
    label: "أرشيف الويب",
    status: !archive
      ? "error"
      : archive.firstSeen
        ? (archive.ageDays ?? 0) < 365
          ? "hit"
          : "clean"
        : "skipped",
    detail: !archive
      ? "تعذّر الوصول إلى الأرشيف"
      : archive.firstSeen
        ? `أول أرشفة ${formatAge(archive.ageDays ?? 0)}`
        : "لا أرشيف معروف",
  });

  const certs = evidence.certs;
  sources.push({
    name: "certificates",
    label: "شفافية الشهادات",
    status: !certs
      ? "error"
      : certs.rateLimited
        ? "error"
        : certs.count === 0
          ? "skipped"
          : "clean",
    detail: !certs
      ? "تعذّر الوصول إلى السجل"
      : certs.rateLimited
        ? "حد الطلبات مؤقتًا"
        : certs.count === 0
          ? "لا شهادات معروفة في السجل العام"
          : `${certs.count} شهادة${certs.oldestAt ? ` · الأقدم ${formatAge(daysSince(certs.oldestAt) ?? 0)}` : ""}`,
  });

  const http = evidence.http;
  const certificateError =
    http?.tlsError && !/فشل اتصال HTTPS/.test(http.tlsError);

  sources.push({
    name: "http",
    label: "الاتصال الحي",
    status: !http
      ? "error"
      : certificateError
        ? "hit"
        : !http.ok
          ? "error"
          : "clean",
    detail: !http
      ? "لم يُنفّذ"
      : certificateError
        ? `شهادة TLS غير سليمة: ${http.tlsError?.slice(0, 90)}`
        : http.tlsError
          ? http.ok
            ? "الموقع لا يدعم HTTPS"
            : (http.error ?? "فشل الاتصال")
          : !http.ok
            ? (http.error ?? "فشل الاتصال")
            : `HTTP ${http.status}${http.redirects.length ? ` · ${http.redirects.length} تحويل` : ""}${evidence.page?.challengePage ? " · تحدٍّ أمني (WAF)" : ""}`,
  });

  const page = evidence.page;
  const contentPoints = collector.points.content;
  sources.push({
    name: "content",
    label: "تحليل الصفحة",
    status: !page
      ? "skipped"
      : page.challengePage
        ? "skipped"
        : contentPoints > 0
          ? "hit"
          : "clean",
    detail: !page
      ? "لا محتوى HTML لتحليله"
      : page.challengePage
        ? "صفحة تحدٍّ أمني (WAF) — لم يُحلَّل المحتوى الحقيقي"
        : `${page.words} كلمة · ${page.forms.length} نموذج${page.passwordInputs ? ` · ${page.passwordInputs} كلمة مرور` : ""}`,
  });

  const cloaking = evidence.cloaking;
  if (cloaking) {
    sources.push({
      name: "cloaking",
      label: "مقارنة الزاحف",
      status:
        cloaking.result === "different" || cloaking.result === "blocked"
          ? "hit"
          : cloaking.result === "same"
            ? "clean"
            : "skipped",
      detail: cloaking.detail ?? "لا فرق",
    });
  }

  for (const check of evidence.threats) {
    sources.push(check.source);
  }

  return sources;
}

function buildDetails(
  evidence: LiveEvidence,
  age: EffectiveAge,
): ScanDetails {
  const http = evidence.http;
  const page = evidence.page;
  const dns = evidence.dns;

  return {
    finalUrl: http?.finalUrl,
    finalDomain: http?.finalDomain,
    httpStatus: http?.ok ? http.status : undefined,
    redirects: http?.redirects ?? [],
    ip: evidence.ip?.ip ?? dns?.addresses[0],
    ipCountry: evidence.ip?.country,
    asn: evidence.ip?.asn,
    asnHolder: evidence.ip?.holder,
    hostingLike: evidence.ip?.hostingLike,
    registrar: evidence.rdap?.registrar,
    domainCreatedAt: evidence.rdap?.createdAt,
    domainExpiresAt: evidence.rdap?.expiresAt,
    domainAgeDays: age.days,
    domainAgeSource: age.source,
    archiveFirstSeen: evidence.archive?.firstSeen,
    archiveAgeDays: evidence.archive?.ageDays,
    reregistered: age.reregistered,
    dnssec: dns?.dnssec,
    nameservers: dns?.nameservers ?? [],
    mx: dns?.mx ?? [],
    spf: dns?.spf,
    dmarc: dns?.dmarc,
    certCount: evidence.certs?.count,
    certOldestAt: evidence.certs?.oldestAt,
    certNewestAt: evidence.certs?.newestAt,
    certRevoked: evidence.certs?.revoked,
    tlsOk: http?.tlsOk,
    tlsError: http?.tlsError,
    server: http?.server,
    poweredBy: http?.poweredBy,
    title: page?.title,
    description: page?.description,
    siteName: page?.siteName,
    language: page?.language,
    pageBytes: http?.bytes,
    contentType: http?.contentType,
    pageWords: page?.words,
    forms: page?.forms.length ?? 0,
    passwordForms: page?.passwordInputs ?? 0,
    cardForms: page?.cardInputs ?? 0,
    otpForms: page?.otpInputs ?? 0,
    seedForms: page?.seedInputs ?? 0,
    crossOriginForms:
      page?.forms.filter(
        (form) => form.actionKind === "cross" || form.actionKind === "ip",
      ).length ?? 0,
    hiddenIframes: page?.hiddenIframes ?? 0,
    externalScripts: page?.externalScripts.length ?? 0,
    obfuscation: page?.challengePage ? [] : (page?.obfuscation ?? []),
    cloaking: evidence.cloaking?.result,
    cloakingDetail: evidence.cloaking?.detail,
    securityHeaders: page?.challengePage ? [] : (http?.securityHeaders ?? []),
    headerGrade: page?.challengePage ? undefined : http?.headerGrade,
    cookiesInsecure: http?.cookiesInsecure,
    canonicalDomain: page?.canonicalDomain,
    claimedBrand: page?.brandLabel,
    brandMatch: page?.brandMatch,
    parked: page?.parked,
    downloadLinks: page?.downloadLinks.length ?? 0,
    challengePage: page?.challengePage,
    scanDurationMs: evidence.durationMs,
    probeCount: evidence.probeCount,
  };
}

function countEvidence(evidence: LiveEvidence): number {
  let count = 0;
  if (evidence.dns?.ok) count += 1;
  if (evidence.http?.ok) count += 1;
  if (evidence.rdap?.available) count += 1;
  if (evidence.archive?.firstSeen) count += 1;
  if (evidence.certs?.ok) count += 1;
  if (evidence.ip?.ok) count += 1;
  if (evidence.page) count += 1;
  if (evidence.cloaking?.ok) count += 1;

  for (const check of evidence.threats) {
    if (check.source.status === "hit" || check.source.status === "clean") {
      count += 1;
    }
  }

  return count;
}

export interface AnalyzeOptions extends ProviderOptions {
  lang?: Lang;
}

export async function analyzeUrl(
  rawUrl: string,
  options: AnalyzeOptions = {},
): Promise<ScanResponse> {
  const lang: Lang = options.lang ?? "fr";
  const input = normalizeInput(rawUrl);

  if (isPrivateHost(input.host)) {
    // normalizeInput يرفض ذلك أصلًا؛ هذا حزام أمان إضافي.
    throw new Error("private_host");
  }

  const evidence = await collectLiveEvidence(input, options);

  const collector = new Collector();

  // لا نتبع العنوان الداخلي أبدًا (حماية SSRF)، لكننا لا نُسقط الفحص كله:
  // نطاق عام يحوّل الزائر إلى 127.0.0.1 أو شبكة داخلية يفعل ذلك غالبًا
  // لإخفاء الصفحة عن الفاحصين، وهو بذاته مؤشر يستحق التسجيل.
  if (evidence.http?.error && /داخلي|خاص/.test(evidence.http.error)) {
    collector.add(
      "private_redirect",
      "transport",
      "high",
      20,
      "الموقع يوجّه الفحص إلى عنوان داخلي أو خاص بدل عرض الصفحة، وهو سلوك يُستخدم لإخفاء المحتوى عن الفحص.",
    );
  }

  let finalSignals: ReturnType<typeof collectUrlSignals> | null = null;

  if (
    evidence.http?.finalUrl &&
    evidence.http.finalDomain &&
    evidence.http.finalDomain !== input.domain
  ) {
    try {
      const finalUrl = new URL(evidence.http.finalUrl);
      finalSignals = collectUrlSignals(
        {
          url: finalUrl,
          normalized: finalUrl.toString(),
          host: finalUrl.hostname.toLowerCase().replace(/\.$/, ""),
          domain: evidence.http.finalDomain,
          raw: evidence.http.finalUrl,
        },
        collector,
      );
    } catch {
      finalSignals = null;
    }
  }

  const originalSignals = collectUrlSignals(input, collector);
  const nested = originalSignals.nested ?? finalSignals?.nested;
  const lookalike = originalSignals.lookalike ?? finalSignals?.lookalike;
  const nestedDomain = originalSignals.nested
    ? input.domain
    : finalSignals?.nested
      ? evidence.http?.finalDomain
      : undefined;
  const unicode = finalSignals
    ? {
        ...originalSignals.unicode,
        mixedScript:
          originalSignals.unicode.mixedScript ||
          finalSignals.unicode.mixedScript,
        bidiControl:
          originalSignals.unicode.bidiControl ||
          finalSignals.unicode.bidiControl,
        zeroWidth:
          originalSignals.unicode.zeroWidth ||
          finalSignals.unicode.zeroWidth,
      }
    : originalSignals.unicode;
  const hasCredentialsFromPage = collectContentSignals(evidence, collector);
  const hasCredentials = hasCredentialsFromPage.hasCredentials;
  const age = collectInfrastructureSignals(evidence, collector, hasCredentials);

  collectTransportSignals(evidence, collector);
  collectCloakingSignals(evidence, collector, hasCredentials);

  for (const check of evidence.threats) {
    if (check.source.status !== "hit" || check.score <= 0) continue;

    collector.add(
      `threat_${check.source.name}`,
      "threat",
      check.score >= 75 ? "critical" : "high",
      check.score,
      `${check.source.label}: ${check.summary ?? check.source.detail ?? "إشارة تهديد"}`,
    );
  }

  collectCombos(evidence, collector, {
    nested,
    unicode,
    age,
    hasCredentials,
    passwordForm: (evidence.page?.passwordInputs ?? 0) > 0,
    lookalike,
  });

  const threatMax = evidence.threats.reduce(
    (max, check) =>
      check.source.status === "hit" ? Math.max(max, check.score) : max,
    0,
  );

  const trust = collectTrust(evidence, age);
  const evidenceCount = countEvidence(evidence);

  const base = collector.baseScore();
  const trustPoints = threatMax >= 75 ? 0 : trust.points;
  let score = Math.max(0, Math.min(100, base + trustPoints));

  const floor = criticalFloor(evidence, {
    nested,
    unicode,
    hasCredentials,
    passwordForm: (evidence.page?.passwordInputs ?? 0) > 0,
    threatMax,
    signals: collector.signals,
    lookalike,
  });

  if (floor.floor > score) {
    score = floor.floor;
    if (floor.reason) {
      collector.signals.push({
        code: "critical_override",
        category: "combo",
        severity: "critical",
        weight: 0,
        text: `حكم حاسم: ${floor.reason}`,
      });
    }
  }

  const hasHighSeverity = collector.signals.some(
    (signal) => signal.severity === "high" || signal.severity === "critical",
  );

  if (hasHighSeverity && score < 35) {
    score = 35;
  }

  const challengeOnly =
    Boolean(evidence.page?.challengePage) &&
    threatMax === 0 &&
    collector.signals.length === 0;

  let verdict: Verdict;

  if (challengeOnly) {
    // لم نرَ الموقع الحقيقي؛ صفحة الحماية وحدها لا تكفي للحكم عليه.
    score = 0;
    verdict = "unknown";
  } else if (evidenceCount === 0 && collector.signals.length === 0) {
    verdict = "unknown";
  } else if (score >= 70) {
    verdict = "high_risk";
  } else if (score >= 35) {
    verdict = "suspicious";
  } else {
    verdict = "no_indicators";
  }

  let confidence: Confidence;

  if (threatMax >= 75) {
    confidence = "high";
  } else if (evidenceCount >= 6) {
    confidence = "high";
  } else if (evidenceCount >= 3) {
    confidence = "medium";
  } else {
    confidence = "low";
  }

  if (verdict === "unknown") confidence = "low";

  if (!evidence.http?.ok && confidence === "high") {
    confidence = "medium";
  }

  const notes = [...evidence.notes];

  if (nested) {
    notes.push(
      `النطاق الحقيقي هو ${nestedDomain ?? input.domain}، و${nested} مجرد جزء من اسم المضيف وليس نطاقًا يملكه الموقع.`,
    );
  }

  if (age.source === "archive" && age.days !== undefined) {
    notes.push(
      "عمر النطاق مبني على أول أرشفة في Wayback لأن سجل RDAP غير متاح لهذا الامتداد.",
    );
  }

  if (age.reregistered) {
    notes.push(
      "تاريخ التسجيل الحالي أحدث من أقدم أرشفة؛ قد يكون النطاق تغيّر مالكه بعد انتهاء صلاحيته.",
    );
  }

  if (evidence.page?.challengePage) {
    notes.push("الصفحة ظهرت كتحدٍّ أمني (WAF) وليست المحتوى الفعلي.");
  }

  if (evidence.cloaking?.result === "blocked") {
    notes.push("الموقع يحجب زاحف Googlebot؛ قد يكون ذلك حماية مشروعة أو تمويهًا.");
  }

  notes.push(
    "لم نخزّن الرابط كاملًا؛ أعيدت لك بصمة SHA-256 فقط، وسجلّ الفحص يبقى في متصفحك.",
  );

  if (verdict === "no_indicators") {
    notes.push(
      "النتيجة تعني غياب مؤشرات خطر في الأدلة المتاحة، وليست ضمانًا للأمان.",
    );
  }

  if (evidence.page?.challengePage) {
    collector.signals.push({
      code: "waf_challenge",
      category: "combo",
      severity: "info",
      weight: 0,
      text: "الموقع رد بتحدٍّ أمني (WAF) ولم نتمكن من فحص الصفحة الحقيقية.",
    });
  }

  const reasons = [...collector.signals]
    .sort((left, right) => {
      const rank: Record<SignalSeverity, number> = {
        critical: 5,
        high: 4,
        medium: 3,
        low: 2,
        info: 1,
      };
      return rank[right.severity] - rank[left.severity] || right.weight - left.weight;
    })
    .slice(0, 9);

  const response: ScanResponse = {
    lang,
    verdict,
    score,
    confidence,
    reasons,
    actions: buildActions(
      verdict,
      evidence,
      nested,
      nestedDomain,
      hasCredentials,
      lookalike,
    ),
    lessonId: pickLesson(verdict, evidence, nested),
    sources: buildSources(evidence, age, collector),
    domain: input.domain,
    urlHash: await sha256(input.normalized),
    checkedAt: new Date().toISOString(),
    notes: [...new Set(notes)].slice(0, 9),
    disclaimer:
      "دِرع يفحص الموقع حيًا من DNS والشهادات والسجل والمحتوى ومصادر تهديد عامة. النتيجة استرشادية ولا تضمن الأمان بنسبة 100%، وقد تمنع بعض المواقع الفحص الآلي.",
    method: "live",
    breakdown: collector.breakdown(),
    trust: {
      points: trustPoints,
      reasons: trust.reasons,
    },
    details: buildDetails(evidence, age),
  };

  return localizeScanResponse(response, lang);
}
