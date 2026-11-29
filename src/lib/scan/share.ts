/**
 * استخراج رابط من محتوى مشاركة أندرويد (Web Share Target).
 *
 * قد يصل الرابط في حقل url، أو مدفونًا داخل نص رسالة من واتساب/تيليجرام،
 * أو مكتوبًا بصيغة مُفكَّكة مثل hxxps://example[.]com. نطبّع النص أولًا،
 * ثم نجرّب الروابط الصريحة، ثم www، ثم النطاقات المجردة.
 *
 * الدالة نقية وتعمل على الخادم والمتصفح، ولا تحتفظ بأي نص.
 */

const MAX_SHARE_TEXT = 8192;
const MAX_URL_LENGTH = 2048;

/** امتدادات ملفات شائعة لا نريد اعتبارها نطاقات عند مشاركة نص عادي. */
const FILE_EXTENSIONS = new Set([
  "apk",
  "avi",
  "css",
  "csv",
  "doc",
  "docx",
  "exe",
  "gif",
  "htm",
  "html",
  "jpeg",
  "jpg",
  "js",
  "json",
  "mkv",
  "mov",
  "mp3",
  "mp4",
  "pdf",
  "png",
  "ppt",
  "pptx",
  "rar",
  "svg",
  "txt",
  "webp",
  "xls",
  "xlsx",
  "xml",
  "zip",
  "7z",
]);

const EXPLICIT_URL_RE = /\bhttps?:\/\/[^\s<>"'`]+/gi;
const WWW_URL_RE = /\bwww\.[^\s<>"'`]+/gi;
const BARE_URL_RE =
  /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,24}|xn--[a-z0-9-]{2,59})(?::\d{2,5})?(?:\/[^\s<>"'`]*)?/gi;

/** يعيد الروابط المُفكَّكة إلى صيغتها العادية قبل الاستخراج. */
function refang(value: string): string {
  return value
    .replace(/\bhxxps?:\/\//gi, (match) =>
      match.toLowerCase().startsWith("hxxps") ? "https://" : "http://",
    )
    .replace(/\[\.\]|\(\.\)|\{\.\}/g, ".")
    .replace(/\[:\]/g, ":")
    .replace(/\[\/\]/g, "/");
}

function countChar(value: string, char: string): number {
  let count = 0;
  for (const current of value) {
    if (current === char) count += 1;
  }
  return count;
}

/**
 * يزيل علامات الترقيم والأقواس المحيطة بالرابط، مع الحفاظ على الأقواس
 * المتوازنة التي قد تكون جزءًا من مسار URL مثل /a(b).
 */
function trimWrapping(value: string): string {
  let result = value.trim();
  result = result.replace(/^[([{<«"'“”‘’]+/u, "");

  for (let index = 0; index < 12; index += 1) {
    const last = result.slice(-1);
    if (!last) break;

    if (last === ")" && countChar(result, "(") >= countChar(result, ")")) {
      break;
    }
    if (last === "]" && countChar(result, "[") >= countChar(result, "]")) {
      break;
    }
    if (last === "}" && countChar(result, "{") >= countChar(result, "}")) {
      break;
    }

    if (/[)\]}>»"'“”‘’]/u.test(last)) {
      result = result.slice(0, -1);
      continue;
    }

    if (/[.,;:!?…،؛]/u.test(last)) {
      result = result.slice(0, -1);
      continue;
    }

    break;
  }

  return result;
}

function normalizeCandidate(raw: string, bare: boolean): string | null {
  let value = trimWrapping(raw);
  if (!value || value.length > MAX_URL_LENGTH) return null;

  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    value = `https://${value}`;
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (!["http:", "https:"].includes(url.protocol)) return null;

  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host || host.length > 253) return null;
  if (!host.includes(".") || host.startsWith(".") || host.endsWith(".")) {
    return null;
  }
  if (host.includes("..")) return null;

  if (bare) {
    const lastLabel = host.split(".").pop() ?? "";
    const isRootPath = url.pathname === "" || url.pathname === "/";
    if (isRootPath && FILE_EXTENSIONS.has(lastLabel)) return null;
  }

  if (url.hostname !== host) {
    url.hostname = host;
  }

  const normalized = url.toString();
  return normalized.length > MAX_URL_LENGTH ? null : normalized;
}

function findValid(
  text: string,
  pattern: RegExp,
  bare: boolean,
): string | null {
  pattern.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    // لا نعتبر example.com داخل بريد user@example.com رابطًا.
    if (match.index > 0 && text[match.index - 1] === "@") continue;

    const candidate = normalizeCandidate(match[0], bare);
    if (candidate) return candidate;
  }

  return null;
}

function extractFromSource(source: string): string | null {
  const text = refang(source.slice(0, MAX_SHARE_TEXT));

  return (
    findValid(text, EXPLICIT_URL_RE, false) ??
    findValid(text, WWW_URL_RE, false) ??
    findValid(text, BARE_URL_RE, true)
  );
}

export interface SharedContent {
  url?: string;
  text?: string;
  title?: string;
}

/**
 * يعيد أول رابط صالح من محتوى المشاركة، أو null إذا لم يوجد رابط.
 * نفضّل حقل url لأنه الرابط الذي شاركه النظام صراحةً.
 */
export function extractSharedUrl(input: SharedContent): string | null {
  const direct = input.url?.trim();
  if (direct) {
    const normalized = normalizeCandidate(refang(direct), false);
    if (normalized) return normalized;
  }

  for (const source of [input.url, input.text, input.title]) {
    if (!source?.trim()) continue;
    const extracted = extractFromSource(source);
    if (extracted) return extracted;
  }

  return null;
}
