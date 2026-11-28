import { getDomain, parse } from "tldts";
import { ScanInputError } from "./errors";

export interface NormalizedInput {
  url: URL;
  normalized: string;
  host: string;
  domain: string;
  raw: string;
}

const MAX_INPUT_LENGTH = 4096;

export function isIpLiteral(host: string): boolean {
  const value = host.replace(/^\[|\]$/g, "").trim();
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(value) || value.includes(":");
}

export function isPrivateIp(input: string): boolean {
  const ip = input.trim().toLowerCase().replace(/^\[|\]$/g, "");

  if (ip.includes(":")) {
    if (ip === "::" || ip === "::1") return true;
    if (ip.startsWith("fc") || ip.startsWith("fd")) return true;
    if (
      ip.startsWith("fe8") ||
      ip.startsWith("fe9") ||
      ip.startsWith("fea") ||
      ip.startsWith("feb")
    ) {
      return true;
    }
    if (ip.startsWith("ff")) return true;
    if (ip.startsWith("2001:db8")) return true;
    if (ip.startsWith("64:ff9b:")) return true;
    if (ip.startsWith("::ffff:")) {
      const rest = ip.slice(7);

      if (rest.includes(".")) return isPrivateIp(rest);

      const groups = rest.split(":");
      if (
        groups.length === 2 &&
        groups.every((group) => /^[0-9a-f]{1,4}$/.test(group))
      ) {
        const high = Number.parseInt(groups[0], 16);
        const low = Number.parseInt(groups[1], 16);
        return isPrivateIp(
          `${(high >> 8) & 255}.${high & 255}.${(low >> 8) & 255}.${low & 255}`,
        );
      }

      return true;
    }
    return false;
  }

  const parts = ip.split(".");
  if (parts.length !== 4) return false;

  const numbers = parts.map(Number);
  if (
    numbers.some(
      (value) => !Number.isInteger(value) || value < 0 || value > 255,
    )
  ) {
    return false;
  }

  const [a, b] = numbers;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;

  return false;
}

export function isPrivateHost(host: string): boolean {
  const value = host.replace(/^\[|\]$/g, "").toLowerCase().replace(/\.$/, "");

  if (!value) return true;
  if (value === "localhost" || value.endsWith(".localhost")) return true;
  if (value === "0.0.0.0" || value === "::1" || value === "::") return true;
  if (
    value.endsWith(".local") ||
    value.endsWith(".internal") ||
    value.endsWith(".home") ||
    value.endsWith(".lan") ||
    value.endsWith(".test") ||
    value.endsWith(".invalid")
  ) {
    return true;
  }
  if (value.startsWith("metadata.") || value === "instance-data") return true;

  if (isIpLiteral(value)) return isPrivateIp(value);

  return false;
}

export function normalizeInput(raw: string): NormalizedInput {
  const trimmed = raw.trim();

  if (!trimmed) {
    throw new ScanInputError("empty", "أدخل رابطًا أولًا.");
  }

  if (trimmed.length > MAX_INPUT_LENGTH) {
    throw new ScanInputError("too_long", "الرابط طويل جدًا.");
  }

  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new ScanInputError(
      "invalid_url",
      "الرابط غير صالح. تأكد من كتابته بشكل صحيح.",
    );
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

  if (host.endsWith(".")) {
    url.hostname = host;
  }

  url.hash = "";

  const normalized = url.toString();
  const domain = getDomain(host) ?? host;

  return { url, normalized, host, domain, raw: trimmed };
}

/**
 * يكتشف نطاقًا مسجلًا مدسوسًا داخل اسم المضيف، مثل:
 * example.com.verify-login.xyz
 * example.org.evil.xyz
 * لا يعتمد على أي قائمة علامات تجارية.
 */
export function findNestedDomain(host: string): string | null {
  const clean = host.toLowerCase().replace(/\.$/, "");

  if (isIpLiteral(clean)) return null;

  const labels = clean.split(".").filter(Boolean);
  if (labels.length < 4) return null;

  const actual = getDomain(clean);
  if (!actual) return null;

  for (let index = 1; index <= labels.length - 2; index += 1) {
    const prefix = labels.slice(0, index).join(".");
    const rest = labels.slice(index).join(".");
    const prefixDomain = getDomain(prefix);
    const restDomain = getDomain(rest);

    if (
      prefixDomain === prefix &&
      restDomain === rest &&
      prefix !== actual
    ) {
      return prefix;
    }
  }

  return null;
}

const PUNYCODE_BASE = 36;
const PUNYCODE_TMIN = 1;
const PUNYCODE_TMAX = 26;
const PUNYCODE_SKEW = 38;
const PUNYCODE_DAMP = 700;
const PUNYCODE_INITIAL_BIAS = 72;
const PUNYCODE_INITIAL_N = 128;

function punycodeAdapt(
  delta: number,
  numPoints: number,
  firstTime: boolean,
): number {
  let value = firstTime
    ? Math.floor(delta / PUNYCODE_DAMP)
    : Math.floor(delta / 2);
  value += Math.floor(value / numPoints);

  let k = 0;
  while (
    value >
    Math.floor(((PUNYCODE_BASE - PUNYCODE_TMIN) * PUNYCODE_TMAX) / 2)
  ) {
    value = Math.floor(value / (PUNYCODE_BASE - PUNYCODE_TMIN));
    k += PUNYCODE_BASE;
  }

  return (
    k +
    Math.floor(
      ((PUNYCODE_BASE - PUNYCODE_TMIN + 1) * value) /
        (value + PUNYCODE_SKEW),
    )
  );
}

export function decodePunycodeLabel(input: string): string {
  const label = input.toLowerCase();
  const output: number[] = [];
  let basic = label.lastIndexOf("-");

  if (basic < 0) basic = 0;

  for (let index = 0; index < basic; index += 1) {
    const code = label.charCodeAt(index);
    if (code >= 0x80) return input;
    output.push(code);
  }

  let index = basic > 0 ? basic + 1 : 0;
  let n = PUNYCODE_INITIAL_N;
  let i = 0;
  let bias = PUNYCODE_INITIAL_BIAS;

  while (index < label.length) {
    const oldi = i;
    let w = 1;

    for (let k = PUNYCODE_BASE; ; k += PUNYCODE_BASE) {
      if (index >= label.length) return input;

      const code = label.charCodeAt(index);
      index += 1;

      let digit: number;
      if (code >= 48 && code <= 57) digit = code - 22;
      else if (code >= 65 && code <= 90) digit = code - 65;
      else if (code >= 97 && code <= 122) digit = code - 97;
      else return input;

      if (digit >= PUNYCODE_BASE) return input;

      i += digit * w;
      const threshold =
        k <= bias
          ? PUNYCODE_TMIN
          : k >= bias + PUNYCODE_TMAX
            ? PUNYCODE_TMAX
            : k - bias;

      if (digit < threshold) break;
      w *= PUNYCODE_BASE - threshold;
    }

    const length = output.length + 1;
    bias = punycodeAdapt(i - oldi, length, oldi === 0);
    n += Math.floor(i / length);
    i %= length;
    output.splice(i, 0, n);
    i += 1;
  }

  try {
    return String.fromCodePoint(...output);
  } catch {
    return input;
  }
}

export interface UnicodeHostAnalysis {
  unicodeHost: string;
  hasPunycode: boolean;
  mixedScript: boolean;
  bidiControl: boolean;
  zeroWidth: boolean;
  scripts: string[];
}

type ScriptName =
  | "latin"
  | "cyrillic"
  | "greek"
  | "arabic"
  | "hebrew"
  | "han"
  | "kana"
  | "hangul"
  | "thai"
  | "devanagari"
  | "other";

function scriptOf(codePoint: number): ScriptName | null {
  if (
    (codePoint >= 0x41 && codePoint <= 0x5a) ||
    (codePoint >= 0x61 && codePoint <= 0x7a) ||
    (codePoint >= 0x00c0 && codePoint <= 0x024f) ||
    (codePoint >= 0x1e00 && codePoint <= 0x1eff)
  ) {
    return "latin";
  }
  if (codePoint >= 0x0400 && codePoint <= 0x04ff) return "cyrillic";
  if (codePoint >= 0x0370 && codePoint <= 0x03ff) return "greek";
  if (codePoint >= 0x0600 && codePoint <= 0x06ff) return "arabic";
  if (codePoint >= 0x0590 && codePoint <= 0x05ff) return "hebrew";
  if (codePoint >= 0x4e00 && codePoint <= 0x9fff) return "han";
  if (codePoint >= 0x3040 && codePoint <= 0x30ff) return "kana";
  if (codePoint >= 0xac00 && codePoint <= 0xd7af) return "hangul";
  if (codePoint >= 0x0e00 && codePoint <= 0x0e7f) return "thai";
  if (codePoint >= 0x0900 && codePoint <= 0x097f) return "devanagari";
  return null;
}

const BIDI_CONTROLS = new Set([
  0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2066, 0x2067, 0x2068, 0x2069,
  0x200e, 0x200f,
]);

const ZERO_WIDTH = new Set([0x200b, 0x200c, 0x200d, 0xfeff]);

export function analyzeUnicodeHost(host: string): UnicodeHostAnalysis {
  const labels = host.toLowerCase().split(".").filter(Boolean);
  const decoded: string[] = [];
  const scripts = new Set<ScriptName>();
  let hasPunycode = false;
  let mixedScript = false;
  let bidiControl = false;
  let zeroWidth = false;

  for (const label of labels) {
    let value = label;
    if (label.startsWith("xn--")) {
      hasPunycode = true;
      value = decodePunycodeLabel(label.slice(4));
    }

    decoded.push(value);

    const labelScripts = new Set<ScriptName>();
    for (const character of value) {
      const codePoint = character.codePointAt(0) ?? 0;
      if (BIDI_CONTROLS.has(codePoint)) bidiControl = true;
      if (ZERO_WIDTH.has(codePoint)) zeroWidth = true;

      const script = scriptOf(codePoint);
      if (script) {
        labelScripts.add(script);
        scripts.add(script);
      }
    }

    if (
      labelScripts.has("latin") &&
      [...labelScripts].some((script) => script !== "latin")
    ) {
      mixedScript = true;
    }
  }

  return {
    unicodeHost: decoded.join("."),
    hasPunycode,
    mixedScript,
    bidiControl,
    zeroWidth,
    scripts: [...scripts],
  };
}

export function leetNormalize(value: string): string {
  const mapped = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[а-яё]/g, (character) => {
      const map: Record<string, string> = {
        а: "a",
        в: "b",
        е: "e",
        к: "k",
        м: "m",
        н: "h",
        о: "o",
        р: "p",
        с: "c",
        т: "t",
        у: "y",
        х: "x",
        і: "i",
        ј: "j",
        ѕ: "s",
        һ: "h",
        ԁ: "d",
        ӏ: "l",
      };
      return map[character] ?? character;
    })
    .replace(/[α-ω]/g, (character) => {
      const map: Record<string, string> = {
        α: "a",
        β: "b",
        γ: "y",
        ε: "e",
        ι: "i",
        κ: "k",
        μ: "m",
        ν: "v",
        ο: "o",
        ρ: "p",
        τ: "t",
        υ: "u",
        χ: "x",
      };
      return map[character] ?? character;
    })
    .replace(/0/g, "o")
    .replace(/1/g, "l")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/6/g, "g")
    .replace(/7/g, "t")
    .replace(/8/g, "b")
    .replace(/9/g, "g")
    .replace(/@/g, "a")
    .replace(/\$/g, "s")
    .replace(/!/g, "i")
    .replace(/\|/g, "l")
    .replace(/\+/g, "t")
    .replace(/[^a-z0-9]/g, "");

  return mapped;
}

export function normalizeBrand(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function levenshtein(left: string, right: string): number {
  const a = left.slice(0, 60);
  const b = right.slice(0, 60);

  if (!a.length) return b.length;
  if (!b.length) return a.length;

  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);

  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + cost,
      );
    }
    previous = current;
  }

  return previous[b.length];
}

const CREDENTIAL_PATH_WORDS = [
  "login",
  "signin",
  "sign-in",
  "sign_in",
  "auth",
  "account",
  "verify",
  "verification",
  "password",
  "otp",
  "secure",
  "update",
  "wallet",
  "payment",
  "billing",
  "invoice",
  "unlock",
  "confirm",
  "reset",
  "recover",
];

export function isLikelyCredentialPath(pathname: string): boolean {
  const value = pathname.toLowerCase();
  return CREDENTIAL_PATH_WORDS.some((word) => value.includes(word));
}

export function findEmbeddedDomainInPath(
  pathname: string,
  actualDomain: string,
): string | null {
  let value = pathname;
  try {
    value = decodeURIComponent(pathname);
  } catch {
    // نستخدم المسار كما هو
  }

  if (value.length > 2000) value = value.slice(0, 2000);

  const matches = value.match(/[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi) ?? [];

  for (const match of matches) {
    const candidate = match.replace(/[.,;:!?]+$/, "").toLowerCase();
    const parsed = parse(candidate);

    if (!parsed.domain || parsed.domain !== candidate) continue;
    if (!parsed.isIcann && !parsed.isPrivate) continue;
    if (parsed.domain === actualDomain) continue;

    return parsed.domain;
  }

  return null;
}
