import { getDomain } from "tldts";
import type { BrandMatch } from "./types";
import {
  isIpLiteral,
  leetNormalize,
  levenshtein,
  normalizeBrand,
} from "./net";

export type FormActionKind =
  | "same"
  | "cross"
  | "mailto"
  | "javascript"
  | "data"
  | "ip"
  | "invalid";

export interface FormInfo {
  action: string;
  method: string;
  actionKind: FormActionKind;
  insecure: boolean;
  password: boolean;
  email: boolean;
  card: boolean;
  otp: boolean;
  seed: boolean;
}

export interface PageAnalysis {
  title?: string;
  description?: string;
  siteName?: string;
  canonicalUrl?: string;
  canonicalDomain?: string;
  ogUrl?: string;
  language?: string;
  words: number;
  textSample: string;
  forms: FormInfo[];
  passwordInputs: number;
  emailInputs: number;
  cardInputs: number;
  otpInputs: number;
  seedInputs: number;
  hiddenIframes: number;
  iframeCount: number;
  externalScripts: string[];
  inlineScriptCount: number;
  obfuscation: string[];
  metaRefreshUrl?: string;
  metaRefreshCrossDomain: boolean;
  jsRedirectUrl?: string;
  jsRedirectCrossDomain: boolean;
  downloadLinks: string[];
  hasAbout: boolean;
  hasPrivacy: boolean;
  hasContact: boolean;
  copyrightYear?: number;
  parked: boolean;
  underConstruction: boolean;
  challengePage: boolean;
  claimedBrand?: string;
  brandLabel?: string;
  brandMatch: BrandMatch;
}

const ENTITY_MAP: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  sol: "/",
  colon: ":",
  quest: "?",
  equals: "=",
  period: ".",
  comma: ",",
  hyphen: "-",
  underscore: "_",
  percnt: "%",
  num: "#",
  copy: "©",
  reg: "®",
};

export function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&#(\d+);/g, (_, decimal: string) => {
      const code = Number.parseInt(decimal, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&([a-z][a-z0-9]+);/gi, (match, name: string) => {
      return ENTITY_MAP[name.toLowerCase()] ?? match;
    });
}

function getAttribute(tag: string, name: string): string | undefined {
  const expression = new RegExp(
    `(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,
    "i",
  );
  const match = tag.match(expression);
  if (!match) return undefined;
  return decodeEntities(match[1] ?? match[2] ?? match[3] ?? "").trim();
}

function stripTags(value: string): string {
  return decodeEntities(value.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function resolveHttpUrl(
  value: string,
  base: string,
): { url: URL; domain: string } | null {
  try {
    const url = new URL(decodeEntities(value).trim(), base);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    return { url, domain: getDomain(url.hostname) ?? url.hostname };
  } catch {
    return null;
  }
}

function resolveFormAction(
  action: string,
  pageUrl: string,
  pageDomain: string,
): { kind: FormActionKind; insecure: boolean } {
  const raw = decodeEntities(action).trim();
  const lower = raw.toLowerCase();

  if (!raw || raw === "#" || lower.startsWith("#")) {
    return { kind: "same", insecure: false };
  }
  if (lower.startsWith("mailto:")) return { kind: "mailto", insecure: false };
  if (lower.startsWith("javascript:")) {
    return { kind: "javascript", insecure: false };
  }
  if (lower.startsWith("data:")) return { kind: "data", insecure: false };

  try {
    const url = new URL(raw, pageUrl);
    if (!["http:", "https:"].includes(url.protocol)) {
      return { kind: "invalid", insecure: false };
    }

    const insecure =
      url.protocol === "http:" || pageUrl.toLowerCase().startsWith("http:");

    if (isIpLiteral(url.hostname)) {
      return { kind: "ip", insecure };
    }

    const domain = getDomain(url.hostname) ?? url.hostname;
    return {
      kind: domain === pageDomain ? "same" : "cross",
      insecure,
    };
  } catch {
    return { kind: "invalid", insecure: false };
  }
}

function isHiddenIframe(tag: string): boolean {
  const style = (getAttribute(tag, "style") ?? "").toLowerCase().replace(/\s/g, "");
  const width = (getAttribute(tag, "width") ?? "").trim();
  const height = (getAttribute(tag, "height") ?? "").trim();
  const hidden = getAttribute(tag, "hidden");
  const ariaHidden = getAttribute(tag, "aria-hidden");

  if (style.includes("display:none") || style.includes("visibility:hidden")) {
    return true;
  }
  if (style.includes("width:0") || style.includes("height:0")) return true;
  if (style.includes("opacity:0")) return true;
  if (width === "0" || width === "1" || height === "0" || height === "1") {
    return true;
  }
  if (hidden !== undefined) return true;
  if (ariaHidden === "true" && (!width || !height)) return true;

  return false;
}

const DOWNLOAD_EXTENSIONS =
  /\.(exe|msi|apk|scr|bat|cmd|ps1|vbs|jar|zip|rar|7z|iso|dmg|pkg|deb|hta|lnk|docm|xlsm|pptm|reg|msix|appx)(?:$|[?#])/i;

const OBFUSCATION_PATTERNS: Array<{ label: string; expression: RegExp }> = [
  {
    label: "packer",
    expression:
      /eval\s*\(\s*function\s*\(\s*p\s*,\s*a\s*,\s*c\s*,\s*k\s*,\s*e\s*\)/i,
  },
  {
    label: "atob",
    expression: /\batob\s*\(\s*["'][A-Za-z0-9+/=]{120,}["']/i,
  },
  {
    label: "fromCharCode",
    expression: /String\.fromCharCode\s*\(\s*(?:\d+\s*,\s*){20,}/i,
  },
  {
    label: "unescape",
    expression: /\bunescape\s*\(\s*["'][^"']{80,}["']/i,
  },
  {
    label: "document.write",
    expression:
      /document\.write\s*\(\s*(?:atob|unescape|String\.fromCharCode|decodeURIComponent)/i,
  },
  {
    label: "base64-blob",
    expression: /["'][A-Za-z0-9+/=]{600,}["']/,
  },
];

const GENERIC_BRAND_WORDS = new Set([
  "login",
  "signin",
  "signinaccount",
  "signup",
  "account",
  "official",
  "website",
  "site",
  "home",
  "homepage",
  "welcome",
  "portal",
  "secure",
  "security",
  "online",
  "banking",
  "bank",
  "payment",
  "pay",
  "my",
  "page",
  "service",
  "services",
  "customer",
  "support",
  "help",
  "error",
  "access",
  "verify",
  "verification",
  "confirm",
  "update",
  "password",
  "dashboard",
  "admin",
  "panel",
  "system",
  "platform",
  "app",
  "mobile",
  "internet",
  "digital",
  "gateway",
  "auth",
  "sso",
  "identity",
  "cloud",
  "email",
  "mail",
  "shop",
  "store",
  "news",
  "blog",
  "article",
  "privacy",
  "policy",
  "terms",
  "contact",
  "about",
  "copyright",
  "allrightsreserved",
  "signinaccount",
  "createaccount",
  "forgotpassword",
  "resetpassword",
  "onlineservices",
  "customerservice",
  "welcomeback",
  "sign",
  "in",
  "to",
  "your",
  "the",
  "and",
  "with",
  "for",
  "create",
  "new",
  "log",
  "into",
  "back",
]);

function isGenericBrand(value: string): boolean {
  const normalized = normalizeBrand(value);
  if (!normalized) return true;
  if (normalized.length < 3 || normalized.length > 32) return true;
  if (GENERIC_BRAND_WORDS.has(normalized)) return true;

  const words = value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  if (
    words.length > 0 &&
    words.every((word) => GENERIC_BRAND_WORDS.has(word))
  ) {
    return true;
  }

  return false;
}

const COMPOUND_WORDS = new Set([
  "login",
  "signin",
  "secure",
  "security",
  "verify",
  "verification",
  "account",
  "accounts",
  "update",
  "auth",
  "support",
  "wallet",
  "billing",
  "invoice",
  "confirm",
  "unlock",
  "reset",
  "recovery",
  "help",
  "customer",
  "access",
  "sso",
  "id",
  "identity",
  "official",
  "portal",
  "service",
  "services",
  "signup",
  "register",
  "payment",
  "password",
]);

function compareBrand(brand: string, domain: string): BrandMatch {
  const brandNorm = normalizeBrand(brand);
  if (!brandNorm) return "unknown";

  const rawLabels = domain
    .toLowerCase()
    .split(".")
    .filter((label) => label.length >= 2);
  const labels = rawLabels
    .map(normalizeBrand)
    .filter((label) => label.length >= 2);

  if (labels.length === 0) return "unknown";

  for (const label of labels) {
    if (label === brandNorm) return "match";
  }

  for (const raw of rawLabels) {
    const parts = raw
      .split(/[-_]+/)
      .map(normalizeBrand)
      .filter((part) => part.length >= 2);

    for (const part of parts) {
      if (part === brandNorm && parts.length > 1) return "compound";
      if (
        part !== brandNorm &&
        part.length >= 4 &&
        leetNormalize(part) === leetNormalize(brandNorm)
      ) {
        return "typosquat";
      }
    }
  }

  for (let index = 0; index < labels.length; index += 1) {
    const label = labels[index];
    const raw = rawLabels[index] ?? label;

    if (label.length > brandNorm.length && label.includes(brandNorm)) {
      const remainder = label.replace(brandNorm, "");
      if (
        raw.includes("-") ||
        raw.includes("_") ||
        COMPOUND_WORDS.has(remainder)
      ) {
        return "compound";
      }
      return "match";
    }
  }

  for (const label of labels) {
    if (
      brandNorm.length > label.length &&
      label.length >= 4 &&
      brandNorm.includes(label)
    ) {
      return "match";
    }
  }

  const brandLeet = leetNormalize(brandNorm);

  for (const label of labels) {
    const labelLeet = leetNormalize(label);
    if (labelLeet === brandLeet && label !== brandNorm) return "typosquat";
    if (
      labelLeet.length > brandLeet.length &&
      labelLeet.includes(brandLeet)
    ) {
      const remainder = labelLeet.replace(brandLeet, "");
      if (COMPOUND_WORDS.has(remainder)) return "compound";
    }
  }

  for (const label of labels) {
    if (label.length < 4 || brandNorm.length < 4) continue;
    if (Math.abs(label.length - brandNorm.length) > 2) continue;
    if (
      levenshtein(leetNormalize(label), brandLeet) <= 1 &&
      label !== brandNorm
    ) {
      return "typosquat";
    }
  }

  return "mismatch";
}

function extractBrand(
  title: string | undefined,
  siteName: string | undefined,
  copyright: string | undefined,
  domain: string,
): { brand?: string; label?: string; match: BrandMatch } {
  const candidates: string[] = [];

  if (siteName) candidates.push(siteName);

  if (title) {
    const segments = title
      .split(/[|•·:–—]+/)
      .map((segment) => segment.trim())
      .filter(Boolean);
    candidates.push(...segments);
  }

  if (copyright) candidates.push(copyright);

  for (const candidate of candidates) {
    if (!candidate || isGenericBrand(candidate)) continue;
    const normalized = normalizeBrand(candidate);
    if (!normalized) continue;
    return {
      brand: normalized,
      label: candidate.slice(0, 80),
      match: compareBrand(candidate, domain),
    };
  }

  return { match: "unknown" };
}

function extractCopyright(text: string): {
  holder?: string;
  year?: number;
} {
  const holderMatch = text.match(
    /(?:©|copyright|حقوق\s+النشر)\s*(?:(?:19|20)\d{2}\s*[-–]\s*(?:19|20)\d{2}|(?:19|20)\d{2})?\s*([A-Za-z][A-Za-z0-9&.'’\- ]{2,48})/i,
  );

  let holder = holderMatch?.[1]?.trim();
  if (holder) {
    holder = holder.replace(/\b(all rights reserved|rights reserved)\b.*$/i, "").trim();
    if (isGenericBrand(holder)) holder = undefined;
  }

  const years = [
    ...text.matchAll(/(?:©|copyright|حقوق\s+النشر)[^\d]{0,30}((?:19|20)\d{2})/gi),
    ...text.matchAll(/((?:19|20)\d{2})\s*©/g),
  ]
    .map((match) => Number.parseInt(match[1] ?? "", 10))
    .filter((year) => Number.isFinite(year) && year >= 1990 && year <= 2100);

  return {
    holder,
    year: years.length > 0 ? Math.max(...years) : undefined,
  };
}

export function analyzeHtml(
  html: string,
  pageUrl: string,
  pageDomain: string,
): PageAnalysis {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]).slice(0, 300) : undefined;

  let description: string | undefined;
  let siteName: string | undefined;
  let ogUrl: string | undefined;
  let canonicalUrl: string | undefined;
  let metaRefreshUrl: string | undefined;

  for (const match of html.matchAll(/<meta\b([^>]*)>/gi)) {
    const tag = match[0];
    const property = (
      getAttribute(tag, "property") ??
      getAttribute(tag, "name") ??
      ""
    ).toLowerCase();
    const content = getAttribute(tag, "content") ?? "";

    if (
      (property === "description" || property === "og:description") &&
      content &&
      !description
    ) {
      description = content.slice(0, 400);
    }
    if (property === "og:site_name" && content && !siteName) {
      siteName = content.slice(0, 120);
    }
    if (property === "og:url" && content && !ogUrl) {
      ogUrl = content.slice(0, 1000);
    }

    const httpEquiv = (getAttribute(tag, "http-equiv") ?? "").toLowerCase();
    if (httpEquiv === "refresh" && content) {
      const refreshUrl = content.match(/url\s*=\s*([^;]+)/i)?.[1]?.trim();
      if (refreshUrl) metaRefreshUrl = refreshUrl.slice(0, 1000);
    }
  }

  for (const match of html.matchAll(/<link\b([^>]*)>/gi)) {
    const tag = match[0];
    const rel = (getAttribute(tag, "rel") ?? "").toLowerCase();
    const href = getAttribute(tag, "href");
    if (rel.includes("canonical") && href && !canonicalUrl) {
      canonicalUrl = href.slice(0, 1000);
    }
  }

  const language =
    html.match(/<html\b[^>]*\blang\s*=\s*["']?([a-zA-Z-]+)/i)?.[1] ?? undefined;

  const iframeTags = [...html.matchAll(/<iframe\b([^>]*)>/gi)].map(
    (match) => match[0],
  );
  const hiddenIframes = iframeTags.filter(isHiddenIframe).length;

  const formBlocks = [
    ...html.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi),
  ].slice(0, 25);

  const forms: FormInfo[] = [];
  let passwordInputs = 0;
  let emailInputs = 0;
  let cardInputs = 0;
  let otpInputs = 0;
  let seedInputs = 0;

  const allInputTags = [...html.matchAll(/<input\b([^>]*)>/gi)].map(
    (match) => match[0],
  );

  const inspectInput = (tag: string) => {
    const type = (getAttribute(tag, "type") ?? "text").toLowerCase();
    const name = getAttribute(tag, "name") ?? "";
    const id = getAttribute(tag, "id") ?? "";
    const autocomplete = (getAttribute(tag, "autocomplete") ?? "").toLowerCase();
    const placeholder = getAttribute(tag, "placeholder") ?? "";
    const maxLength = Number.parseInt(getAttribute(tag, "maxlength") ?? "", 10);
    const haystack =
      `${type} ${name} ${id} ${autocomplete} ${placeholder}`.toLowerCase();

    const isPassword = type === "password";
    const isEmail = type === "email" || haystack.includes("email") || haystack.includes("بريد");
    const isCard =
      autocomplete.startsWith("cc-") ||
      /card\s*number|cardnumber|cc-number|cc-csc|cvv|cvc|expiry|exp-date|بطاقة|رقم\s*البطاقة/.test(
        haystack,
      );
    const isSeed =
      /seed|mnemonic|recovery\s*phrase|private\s*key|secret\s*phrase|عبارة\s*الاسترداد|المفتاح\s*الخاص|كلمات\s*الاسترداد/.test(
        haystack,
      );
    const isOtp =
      !isCard &&
      (/otp|one[-_\s]?time|2fa|mfa|verification\s*code|verify\s*code|security\s*code|رمز\s*التحقق|رمز\s*التأكيد|التحقق/.test(
        haystack,
      ) ||
        (["tel", "number", "text"].includes(type) &&
          Number.isFinite(maxLength) &&
          maxLength > 0 &&
          maxLength <= 8 &&
          /code|token|otp|pin|رمز/.test(haystack)));

    return {
      password: isPassword,
      email: isEmail,
      card: isCard,
      otp: isOtp,
      seed: isSeed,
    };
  };

  for (const tag of allInputTags) {
    const flags = inspectInput(tag);
    if (flags.password) passwordInputs += 1;
    if (flags.email) emailInputs += 1;
    if (flags.card) cardInputs += 1;
    if (flags.otp) otpInputs += 1;
    if (flags.seed) seedInputs += 1;
  }

  for (const match of formBlocks) {
    const openTag = match[0].match(/^<form\b[^>]*>/i)?.[0] ?? "";
    const body = match[2] ?? "";
    const action = getAttribute(openTag, "action") ?? "";
    const method = (getAttribute(openTag, "method") ?? "get").toLowerCase();
    const resolved = resolveFormAction(action, pageUrl, pageDomain);

    const inputFlags = {
      password: false,
      email: false,
      card: false,
      otp: false,
      seed: false,
    };

    for (const input of body.matchAll(/<input\b([^>]*)>/gi)) {
      const flags = inspectInput(input[0]);
      inputFlags.password ||= flags.password;
      inputFlags.email ||= flags.email;
      inputFlags.card ||= flags.card;
      inputFlags.otp ||= flags.otp;
      inputFlags.seed ||= flags.seed;
    }

    if (
      /<button\b[^>]*formaction\s*=\s*["'][^"']+["']/i.test(body) ||
      /<input\b[^>]*formaction\s*=\s*["'][^"']+["']/i.test(body)
    ) {
      const override = body.match(
        /formaction\s*=\s*["']([^"']+)["']/i,
      )?.[1];
      if (override) {
        const overrideResolved = resolveFormAction(
          override,
          pageUrl,
          pageDomain,
        );
        resolved.kind = overrideResolved.kind;
        resolved.insecure = overrideResolved.insecure;
      }
    }

    forms.push({
      action: action.slice(0, 500),
      method,
      actionKind: resolved.kind,
      insecure: resolved.insecure,
      ...inputFlags,
    });
  }

  const scriptTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const externalScripts: string[] = [];
  const inlineScripts: string[] = [];

  for (const match of scriptTags.slice(0, 120)) {
    const openTag = match[0].match(/^<script\b[^>]*>/i)?.[0] ?? "";
    const src = getAttribute(openTag, "src");
    if (src) {
      const resolved = resolveHttpUrl(src, pageUrl);
      if (resolved) externalScripts.push(resolved.url.hostname);
    } else if (match[2]) {
      inlineScripts.push(match[2].slice(0, 60_000));
    }
  }

  const inline = inlineScripts.join("\n").slice(0, 300_000);
  const obfuscation: string[] = [];

  for (const pattern of OBFUSCATION_PATTERNS) {
    if (pattern.expression.test(inline)) obfuscation.push(pattern.label);
  }
  if (!obfuscation.includes("packer") && /\beval\s*\(/i.test(inline)) {
    obfuscation.push("eval");
  }

  let jsRedirectUrl: string | undefined;
  const redirectMatch =
    inline.match(
      /(?:window\.)?location(?:\.href)?\s*=\s*["']([^"']+)["']/i,
    )?.[1] ??
    inline.match(
      /location\.(?:replace|assign)\s*\(\s*["']([^"']+)["']/i,
    )?.[1];

  if (redirectMatch) {
    const resolved = resolveHttpUrl(redirectMatch, pageUrl);
    if (resolved && resolved.domain !== pageDomain) {
      jsRedirectUrl = resolved.url.toString().slice(0, 1000);
    }
  }

  let metaRefreshCrossDomain = false;
  if (metaRefreshUrl) {
    const resolved = resolveHttpUrl(metaRefreshUrl, pageUrl);
    if (resolved && resolved.domain !== pageDomain) {
      metaRefreshCrossDomain = true;
    }
  }

  const downloadLinks: string[] = [];
  for (const match of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const href = getAttribute(match[0], "href");
    if (href && DOWNLOAD_EXTENSIONS.test(href)) {
      downloadLinks.push(href.slice(0, 500));
      if (downloadLinks.length >= 20) break;
    }
  }

  const text = stripTags(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<svg\b[\s\S]*?<\/svg>/gi, " "),
  ).slice(0, 20_000);

  const words = text.split(/\s+/).filter(Boolean).length;
  const lowerText = `${title ?? ""} ${text}`.toLowerCase();

  const parked =
    /domain\s+(?:is|may\s+be)\s+for\s+sale|buy\s+this\s+domain|this\s+domain\s+has\s+been\s+registered|domain\s+parking|parked\s+domain|renew\s+this\s+domain|النطاق\s+للبيع|هذا\s+النطاق\s+للبيع/.test(
      lowerText,
    );

  const underConstruction =
    /coming\s+soon|under\s+construction|site\s+is\s+under\s+construction|قيد\s+الإنشاء|قريبا[ً]?/.test(
      lowerText,
    );

  const challengePage =
    /checking\s+your\s+browser|just\s+a\s+moment|enable\s+javascript\s+and\s+cookies\s+to\s+continue|cf-chl|ddos\s+protection\s+by|attention\s+required.*cloudflare|verify\s+you\s+are\s+human/.test(
      lowerText,
    ) ||
    // صفحات تحدّي WAF غالبًا بلا نص مرئي، لذلك نكشفها من علاماتها داخل HTML.
    /window\.gokuProps|awsWafCookieDomainList|_cf_chl_opt|cf_chl_|challenge-platform\/|captcha-delivery\.com|_Incapsula_Resource|px-captcha/i.test(
      html,
    );

  const hasAbout =
    /about|من\s+نحن|عن\s+الموقع/.test(lowerText) ||
    [...html.matchAll(/<a\b([^>]*)>/gi)].some((match) =>
      /about|من\s+نحن/i.test(getAttribute(match[0], "href") ?? ""),
    );
  const hasPrivacy =
    /privacy|الخصوصية|سياسة\s+الخصوصية/.test(lowerText) ||
    [...html.matchAll(/<a\b([^>]*)>/gi)].some((match) =>
      /privacy|خصوصية/i.test(getAttribute(match[0], "href") ?? ""),
    );
  const hasContact =
    /contact|اتصل|تواصل/.test(lowerText) ||
    [...html.matchAll(/<a\b([^>]*)>/gi)].some((match) =>
      /contact|اتصل|تواصل/i.test(getAttribute(match[0], "href") ?? ""),
    );

  const copyright = extractCopyright(text);
  const brand = extractBrand(title, siteName, copyright.holder, pageDomain);

  const canonicalResolved = canonicalUrl
    ? resolveHttpUrl(canonicalUrl, pageUrl)
    : null;

  return {
    title,
    description,
    siteName,
    canonicalUrl: canonicalResolved?.url.toString().slice(0, 1000),
    canonicalDomain: canonicalResolved?.domain,
    ogUrl,
    language,
    words,
    textSample: text.slice(0, 1200),
    forms,
    passwordInputs,
    emailInputs,
    cardInputs,
    otpInputs,
    seedInputs,
    hiddenIframes,
    iframeCount: iframeTags.length,
    externalScripts: [...new Set(externalScripts)].slice(0, 60),
    inlineScriptCount: inlineScripts.length,
    obfuscation: [...new Set(obfuscation)],
    metaRefreshUrl,
    metaRefreshCrossDomain,
    jsRedirectUrl,
    jsRedirectCrossDomain: Boolean(jsRedirectUrl),
    downloadLinks,
    hasAbout,
    hasPrivacy,
    hasContact,
    copyrightYear: copyright.year,
    parked,
    underConstruction,
    challengePage,
    claimedBrand: brand.brand,
    brandLabel: brand.label,
    brandMatch: brand.match,
  };
}
