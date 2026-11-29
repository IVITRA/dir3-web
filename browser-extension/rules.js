/**
 * دِرع — قواعد مشتركة بين الخلفية وصفحات الإضافة.
 * هذا الملف نقي (بدون chrome APIs) لتسهيل الاختبار.
 */

export const SCAN_API = "https://dir3-web.vercel.app/api/scan";

export const GATE_RULE_ID = 1;
export const USER_ALLOW_RULE_BASE = 100;
export const USER_ALLOW_RULE_MAX = 299;
export const FIXED_ALLOW_RULE_BASE = 900;
export const TEMP_ALLOW_RULE_BASE = 1000;
export const TEMP_ALLOW_RULE_MAX = 4999;
export const GATE_PRIORITY = 1;
export const ALLOW_PRIORITY = 1000;
export const TEMP_ALLOW_PRIORITY = 900;

// نطاقات محلية لا تحتاج بوابة. لا نضيف IPv6 لأن صيغة urlFilter في DNR
// لا تدعم الأقواس المربعة، ما قد يترك التنقل عالقًا بلا حالة pending.
export const FIXED_ALLOW_DOMAINS = [
  "dir3-web.vercel.app",
  "localhost",
  "127.0.0.1",
];

export const DEFAULT_SETTINGS = {
  protectionEnabled: true,
  blockSuspicious: true,
  failMode: "ask",
  allowlist: [],
};

const VERDICTS = new Set(["high_risk", "suspicious", "no_indicators", "unknown"]);
const CONFIDENCES = new Set(["high", "medium", "low"]);
const CATEGORIES = new Set([
  "threat",
  "identity",
  "infrastructure",
  "content",
  "transport",
  "combo",
]);
const SEVERITIES = new Set(["critical", "high", "medium", "low", "info"]);

const PUBLIC_SUFFIXES = new Set([
  "com", "net", "org", "io", "co", "fr", "de", "es", "it", "nl", "be", "ch",
  "uk", "co.uk", "ac.uk", "gov.uk", "com.br", "co.jp", "com.au", "com.mx",
  "com.tr", "com.sa", "com.eg", "com.ma", "com.dz", "com.tn", "com.lb",
  "com.jo", "com.kw", "com.qa", "com.bh", "com.om", "co.ae", "co.il",
]);

const SENSITIVE_QUERY_KEYS = new Set([
  "access_token", "id_token", "refresh_token", "token", "auth",
  "authorization", "api_key", "apikey", "secret", "password",
  "passwd", "pwd", "otp", "session", "sessionid", "sid", "signature", "sig",
  "ticket", "invite", "invitation", "magic", "recovery", "unlock", "reset",
  "verify", "verification", "confirm", "confirmation", "activate",
  "activation", "unsubscribe", "optout", "opt-out", "jwt", "saml",
  "oauth_token", "oauth_verifier", "x-amz-signature", "x-amz-credential",
  "x-amz-security-token", "googleaccessid", "policy",
]);

const SENSITIVE_HASH_RE =
  /(?:^|[&#?])(access_token|id_token|refresh_token|token|code|auth|authorization|key|api_key|apikey|secret|password|passwd|pwd|otp|session|sessionid|sid|signature|sig|ticket|invite|invitation|magic|recovery|unlock|reset|verify|verification|confirm|confirmation|activate|activation|unsubscribe|optout|opt-out|jwt|saml|oauth_token|oauth_verifier|x-amz-signature|x-amz-credential|x-amz-security-token|googleaccessid|policy)=/i;

const SENSITIVE_PATH_RE =
  /(?:^|\/)(reset|password|passwd|verify|verification|confirm|confirmation|activate|activation|invite|invitation|magic|unlock|recovery|unsubscribe|optout|opt-out|auth\/callback|oauth\/callback)(?:[-/]|$)/i;

export function isHttpUrl(value) {
  if (typeof value !== "string" || !value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function originOf(value) {
  if (!isHttpUrl(value)) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function hostOf(value) {
  const origin = originOf(value);
  if (!origin) return null;
  try {
    return new URL(origin).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * الروابط التي قد تحمل رمزًا لمرة واحدة (إعادة تعيين كلمة المرور،
 * تأكيد البريد، دعوة، OAuth...) لا نفحصها كاملة حتى لا يستهلكها
 * خادم الفحص. نفحص أصل الموقع فقط ثم نفتح الرابط الأصلي كما هو.
 */
export function looksSensitiveUrl(value) {
  if (!isHttpUrl(value)) return false;
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }

  if (url.username || url.password) return true;

  const queryKeys = new Set(
    [...url.searchParams.keys()].map((key) => key.toLowerCase()),
  );
  for (const key of queryKeys) {
    if (SENSITIVE_QUERY_KEYS.has(key)) return true;
  }
  // رمز OAuth وحده قد يكون رمز لغة عاديًا؛ نتحقق من سياق التدفق.
  if (
    queryKeys.has("code") &&
    (queryKeys.has("state") || /callback|oauth|auth|sso/i.test(url.pathname))
  ) {
    return true;
  }

  if (url.hash && SENSITIVE_HASH_RE.test(url.hash)) return true;
  if (SENSITIVE_PATH_RE.test(url.pathname)) return true;

  return false;
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isDnrHost(host) {
  if (typeof host !== "string") return false;
  const value = host.trim().toLowerCase();
  if (!value || value.length > 253) return false;
  if (value.startsWith(".") || value.endsWith(".") || value.includes("..")) {
    return false;
  }
  return /^[a-z0-9.-]+$/.test(value);
}

export function buildGateRule(gateUrl = "") {
  if (typeof gateUrl === "string" && gateUrl) {
    return {
      id: GATE_RULE_ID,
      priority: GATE_PRIORITY,
      action: {
        type: "redirect",
        redirect: { regexSubstitution: `${gateUrl}#\\0` },
      },
      condition: {
        regexFilter: "^https?://.*",
        resourceTypes: ["main_frame"],
        // لا نعترض طلبات POST حتى لا نفقد بيانات النماذج.
        requestMethods: ["get"],
      },
    };
  }

  return {
    id: GATE_RULE_ID,
    priority: GATE_PRIORITY,
    action: {
      type: "redirect",
      redirect: { extensionPath: "/gate.html" },
    },
    condition: {
      regexFilter: "^https?://",
      resourceTypes: ["main_frame"],
      // لا نعترض طلبات POST حتى لا نفقد بيانات النماذج.
      requestMethods: ["get"],
    },
  };
}

export function buildAllowRule(id, domain) {
  return {
    id,
    priority: ALLOW_PRIORITY,
    action: { type: "allow" },
    condition: {
      urlFilter: `||${domain}^`,
      resourceTypes: ["main_frame"],
    },
  };
}

export function buildFixedAllowRules() {
  return FIXED_ALLOW_DOMAINS.filter(isDnrHost).map((domain, index) =>
    buildAllowRule(FIXED_ALLOW_RULE_BASE + index, domain),
  );
}

export function buildTempAllowRule(id, tabId, host) {
  if (isDnrHost(host)) {
    return {
      id,
      priority: TEMP_ALLOW_PRIORITY,
      action: { type: "allow" },
      condition: {
        urlFilter: `||${host}^`,
        resourceTypes: ["main_frame"],
        tabIds: [tabId],
      },
    };
  }

  return {
    id,
    priority: TEMP_ALLOW_PRIORITY,
    action: { type: "allow" },
    condition: {
      regexFilter: `^https?://${escapeRegex(host)}([:/?#]|$)`,
      resourceTypes: ["main_frame"],
      tabIds: [tabId],
    },
  };
}

export function normalizeDomain(input) {
  let value = String(input ?? "").trim().toLowerCase();
  if (!value) return null;

  value = value.replace(/^https?:\/\//, "");
  value = value.split("/")[0].split("?")[0].split("#")[0];
  value = value.replace(/:\d+$/, "");
  value = value.replace(/^\*\./, "").replace(/^\./, "");

  let host;
  try {
    const url = new URL(`https://${value}`);
    host = url.hostname.toLowerCase();
  } catch {
    return null;
  }

  host = host.replace(/^www\./, "");
  if (!host) return null;
  if (host === "localhost") return host;
  if (host.startsWith("[") && host.endsWith("]")) return host;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return host;
  if (!host.includes(".")) return null;
  if (!/^[a-z0-9.-]+$/.test(host)) return null;
  if (host.startsWith(".") || host.endsWith(".") || host.includes("..")) return null;
  if (PUBLIC_SUFFIXES.has(host)) return null;
  return host;
}

export function normalizeAllowlist(input) {
  const source = Array.isArray(input) ? input : String(input ?? "").split(/[\s,]+/);
  const seen = new Set();
  const result = [];
  for (const item of source) {
    const domain = normalizeDomain(item);
    if (!domain || seen.has(domain)) continue;
    seen.add(domain);
    result.push(domain);
    if (result.length >= 200) break;
  }
  return result;
}

export function normalizeSettings(raw) {
  const value = raw && typeof raw === "object" ? raw : {};
  return {
    protectionEnabled:
      typeof value.protectionEnabled === "boolean"
        ? value.protectionEnabled
        : DEFAULT_SETTINGS.protectionEnabled,
    blockSuspicious:
      typeof value.blockSuspicious === "boolean"
        ? value.blockSuspicious
        : DEFAULT_SETTINGS.blockSuspicious,
    failMode: ["ask", "block", "allow"].includes(value.failMode)
      ? value.failMode
      : DEFAULT_SETTINGS.failMode,
    allowlist: normalizeAllowlist(value.allowlist),
  };
}

export function isAllowlistedHost(host, allowlist) {
  if (!host) return false;
  const normalized = host.toLowerCase();
  const domains = [...FIXED_ALLOW_DOMAINS, ...(allowlist ?? [])];
  return domains.some(
    (domain) => normalized === domain || normalized.endsWith(`.${domain}`),
  );
}

export function decisionFor(result, settings) {
  const value = settings ?? DEFAULT_SETTINGS;
  if (!value.protectionEnabled) return "open";
  if (result?.allowlisted) return "open";

  switch (result?.verdict) {
    case "no_indicators":
      return "open";
    case "high_risk":
      return "block";
    case "suspicious":
      return value.blockSuspicious ? "block" : "open";
    default:
      if (value.failMode === "allow") return "open";
      if (value.failMode === "block") return "block";
      return "ask";
  }
}

export function verdictLabel(verdict, lang = "fr") {
  const labels = {
    fr: {
      high_risk: "Risque élevé",
      suspicious: "Suspect",
      no_indicators: "Aucun indicateur de risque",
      unknown: "Vérification impossible",
    },
    ar: {
      high_risk: "خطر مرتفع",
      suspicious: "مشبوه",
      no_indicators: "لم نجد مؤشرات خطر",
      unknown: "تعذّر التحقق",
    },
  };
  const table = labels[lang === "ar" ? "ar" : "fr"];
  return table[verdict] ?? table.unknown;
}

export function confidenceLabel(confidence, lang = "fr") {
  const labels = {
    fr: { high: "Confiance élevée", medium: "Confiance moyenne", low: "Confiance faible" },
    ar: { high: "ثقة عالية", medium: "ثقة متوسطة", low: "ثقة منخفضة" },
  };
  const table = labels[lang === "ar" ? "ar" : "fr"];
  return table[confidence] ?? "";
}

export function cacheTtl(verdict, scope = "url") {
  let ttl;
  switch (verdict) {
    case "high_risk":
      ttl = 6 * 60 * 60 * 1000;
      break;
    case "suspicious":
      ttl = 60 * 60 * 1000;
      break;
    case "no_indicators":
      ttl = 15 * 60 * 1000;
      break;
    default:
      ttl = 2 * 60 * 1000;
  }
  // نتيجة فحص النطاق فقط أضعف من فحص الرابط كاملًا.
  return scope === "origin" ? Math.min(ttl, 10 * 60 * 1000) : ttl;
}

export function cacheKey(lang, origin) {
  return `cache_${lang === "fr" ? "fr" : "ar"}_${origin}`;
}

function cleanDomain(value) {
  const raw = String(value ?? "").trim().toLowerCase();
  if (!raw) return "";
  if (raw.includes("://")) return hostOf(raw) ?? "";
  if (raw.includes("/") || raw.includes("?") || raw.includes("#") || raw.includes("@")) {
    return "";
  }
  if (!/^[a-z0-9.-]+$/.test(raw)) return "";
  return raw.replace(/^\.+|\.+$/g, "");
}

function safeText(value, lang) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return "";
  if (lang === "fr" && /[\u0600-\u06FF]/.test(text)) return "";
  return text.slice(0, 400);
}

/**
 * يحوّل استجابة API إلى شكل مختصر لا يحتوي على أي عنوان URL كامل.
 * لا نحفظ finalUrl ولا redirects.from/to، بل أسماء المضيفين فقط.
 */
export function summarizeScan(data, { scope = "url", sensitive = false, host = "", lang = "ar" } = {}) {
  const source = data && typeof data === "object" ? data : {};
  const verdict = VERDICTS.has(source.verdict) ? source.verdict : "unknown";
  const confidence = CONFIDENCES.has(source.confidence) ? source.confidence : "low";
  const score = Math.max(0, Math.min(100, Math.round(Number(source.score) || 0)));

  const rawReasons = Array.isArray(source.reasons) ? source.reasons : [];
  const reasons = rawReasons
    .map((reason) => {
      const text = safeText(reason?.text, lang);
      if (!text) return null;
      return {
        code: typeof reason?.code === "string" ? reason.code.slice(0, 80) : "",
        text,
        weight: Number(reason?.weight) || 0,
        category: CATEGORIES.has(reason?.category) ? reason.category : "combo",
        severity: SEVERITIES.has(reason?.severity) ? reason.severity : "info",
      };
    })
    .filter(Boolean)
    .slice(0, 5);

  if (lang === "fr" && rawReasons.length > 0 && reasons.length === 0) {
    reasons.push({
      code: "localized_fallback",
      text: "Des signaux de risque ont été détectés.",
      weight: 0,
      category: "combo",
      severity: "info",
    });
  }

  const actions = (Array.isArray(source.actions) ? source.actions : [])
    .map((action) => safeText(action, lang))
    .filter(Boolean)
    .slice(0, 3);

  let finalHost = "";
  if (typeof source?.details?.finalUrl === "string") {
    finalHost = hostOf(source.details.finalUrl) ?? "";
  }
  if (!finalHost && typeof source?.details?.finalDomain === "string") {
    finalHost = cleanDomain(source.details.finalDomain);
  }

  const redirectHosts = [];
  const redirects = Array.isArray(source?.details?.redirects)
    ? source.details.redirects
    : [];
  for (const hop of redirects.slice(0, 12)) {
    const hopHost = hostOf(hop?.to);
    if (hopHost && !redirectHosts.includes(hopHost)) redirectHosts.push(hopHost);
    if (redirectHosts.length >= 8) break;
  }

  const checkedAt =
    typeof source.checkedAt === "string" && !Number.isNaN(Date.parse(source.checkedAt))
      ? source.checkedAt
      : new Date().toISOString();

  return {
    verdict,
    score,
    confidence,
    reasons,
    actions,
    domain: cleanDomain(source.domain) || cleanDomain(host) || host || "",
    finalHost,
    redirectHosts,
    checkedAt,
    scope,
    sensitive: Boolean(sensitive),
  };
}

export function syntheticResult(host, reason = "allowlisted") {
  return {
    verdict: "no_indicators",
    score: 0,
    confidence: "high",
    reasons: [],
    actions: [],
    domain: cleanDomain(host) || host || "",
    finalHost: "",
    redirectHosts: [],
    checkedAt: new Date().toISOString(),
    scope: "origin",
    sensitive: false,
    allowlisted: reason === "allowlisted",
    skipped: reason,
  };
}

export function hostsForResult(result, originalUrl) {
  const hosts = [];
  const add = (host) => {
    const value = typeof host === "string" ? host.trim().toLowerCase() : "";
    if (!value) return;
    if (!isDnrHost(value) && !(value.startsWith("[") && value.endsWith("]"))) {
      return;
    }
    if (!hosts.includes(value)) hosts.push(value);
  };
  add(hostOf(originalUrl));
  if (hosts.length === 0) add(result?.domain);
  add(result?.finalHost);
  for (const host of result?.redirectHosts ?? []) add(host);
  return hosts.slice(0, 8);
}
