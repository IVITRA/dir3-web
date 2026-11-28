import {
  fetchWithTimeout,
  readTextLimited,
  safeJsonParse,
} from "./http-utils";
import type { ScanSource } from "./types";

const URLHAUS_ENDPOINT = "https://urlhaus-api.abuse.ch/v1/url/";
const GOOGLE_TRANSPARENCY_ENDPOINT =
  "https://transparencyreport.google.com/transparencyreport/api/v3/safebrowsing/status";
const OTX_ENDPOINT = "https://otx.alienvault.com/api/v1/indicators/domain";

export interface ProviderOptions {
  urlhausAuthKey?: string;
  urlhausDisabled?: boolean;
  safeBrowsingKey?: string;
}

export interface ThreatCheck {
  source: ScanSource;
  hit: boolean;
  score: number;
  summary?: string;
  flags: string[];
  available: boolean;
}

function result(
  name: string,
  label: string,
  status: ScanSource["status"],
  detail: string,
  options: {
    hit?: boolean;
    score?: number;
    summary?: string;
    flags?: string[];
    available?: boolean;
  } = {},
): ThreatCheck {
  return {
    source: { name, label, status, detail },
    hit: options.hit ?? false,
    score: options.score ?? 0,
    summary: options.summary ?? detail,
    flags: options.flags ?? [],
    available: options.available ?? status !== "skipped",
  };
}

/**
 * يستخدم واجهة تقرير الشفافية العامة من Google (بدون مفتاح).
 * تعيد حالة الموقع كاملًا، وليس الرابط فقط.
 */
export async function checkGoogleTransparency(
  domain: string,
): Promise<ThreatCheck> {
  const name = "google_sb";
  const label = "Google Safe Browsing";

  try {
    const response = await fetchWithTimeout(
      `${GOOGLE_TRANSPARENCY_ENDPOINT}?site=${encodeURIComponent(domain)}`,
      { headers: { Accept: "application/json" } },
      5000,
    );

    if (!response.ok) {
      return result(name, label, "error", `HTTP ${response.status}`, {
        available: false,
      });
    }

    const text = await readTextLimited(response, 24_000);
    if (text.trim().startsWith("<") || /captcha/i.test(text.slice(0, 500))) {
      return result(name, label, "error", "حجب Google الطلب الآلي", {
        available: false,
      });
    }

    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const lastLine = lines[lines.length - 1] ?? "";
    const jsonText = lastLine.replace(/^\)\]\}'\s*/, "");
    const parsed = safeJsonParse<unknown[][]>(jsonText);
    const row = Array.isArray(parsed) ? parsed[0] : null;

    if (!Array.isArray(row) || row[0] !== "sb.ssr") {
      return result(name, label, "error", "استجابة غير متوقعة", {
        available: false,
      });
    }

    const status = Number(row[1]);
    const harmfulRedirects = Boolean(row[2]);
    const installsMalware = Boolean(row[3]);
    const phishing = Boolean(row[4]);
    const hostsMalware = Boolean(row[5]);
    const uncommonDownloads = Boolean(row[6]);

    const flags: string[] = [];
    if (harmfulRedirects) flags.push("تحويلات ضارة");
    if (installsMalware) flags.push("تثبيت برمجيات");
    if (phishing) flags.push("تصيّد");
    if (hostsMalware) flags.push("استضافة برمجيات خبيثة");
    if (uncommonDownloads) flags.push("تنزيلات غير شائعة");

    let hit = false;
    let score = 0;
    let detail = "لا محتوى غير آمن معروف.";

    if (status === 2) {
      hit = true;
      score = 90;
      detail = "الموقع مصنّف كموقع غير آمن.";
    } else if (status === 3) {
      hit = true;
      score = 55;
      detail = "بعض صفحات الموقع مصنّفة غير آمنة.";
    } else if (status === 5) {
      hit = true;
      score = 20;
      detail = "الموقع يستضيف ملفات تنزيل غير شائعة.";
    } else if (status === 4) {
      detail = "موقع كبير بمحتوى مختلط؛ لا حكم قاطع.";
    } else if (status === 6 || status === 0) {
      return result(name, label, "skipped", "لا بيانات كافية", {
        available: false,
      });
    }

    if (phishing) {
      hit = true;
      score = Math.max(score, 80);
      detail += " توجد إشارة تصيّد.";
    }
    if (installsMalware || hostsMalware) {
      hit = true;
      score = Math.max(score, 75);
      detail += " توجد إشارة برمجيات خبيثة.";
    }
    if (harmfulRedirects) {
      hit = true;
      score = Math.max(score, 50);
      detail += " توجد تحويلات ضارة.";
    }
    if (uncommonDownloads && !hit) {
      hit = true;
      score = 20;
      detail += " توجد تنزيلات غير شائعة.";
    }

    return result(name, label, hit ? "hit" : "clean", detail, {
      hit,
      score,
      summary: detail,
      flags,
      available: true,
    });
  } catch {
    return result(name, label, "error", "تعذّر الوصول إلى Google", {
      available: false,
    });
  }
}

/**
 * استخبارات مجتمعية حية من AlienVault OTX بدون مفتاح.
 * عدد "pulses" مؤشر على ظهور النطاق في تقارير تهديد.
 */
export async function checkOtx(domain: string): Promise<ThreatCheck> {
  const name = "otx";
  const label = "AlienVault OTX";

  try {
    const response = await fetchWithTimeout(
      `${OTX_ENDPOINT}/${encodeURIComponent(domain)}/general`,
      { headers: { Accept: "application/json" } },
      5000,
    );

    if (response.status === 429) {
      return result(name, label, "error", "حد الطلبات مؤقتًا", {
        available: false,
      });
    }

    if (!response.ok) {
      return result(name, label, "error", `HTTP ${response.status}`, {
        available: false,
      });
    }

    const text = await readTextLimited(response, 350_000);
    const data = safeJsonParse<{
      pulse_info?: { count?: number; pulses?: Array<{ name?: string }> };
      validation?: Array<{ name?: string }>;
    }>(text);

    if (!data) {
      return result(name, label, "error", "استجابة غير متوقعة", {
        available: false,
      });
    }

    const pulses = Number(data.pulse_info?.count ?? 0);
    const pulseNames = (data.pulse_info?.pulses ?? [])
      .slice(0, 3)
      .map((pulse) => pulse.name)
      .filter((value): value is string => Boolean(value));

    const validations = (data.validation ?? [])
      .map((validation) => validation.name)
      .filter((value): value is string => Boolean(value));

    const whitelisted = validations.some((value) =>
      /whitelist|false positive|known good|safe/i.test(value),
    );

    if (whitelisted) {
      return result(name, label, "clean", "مدرج كمجال موثوق في OTX", {
        available: true,
      });
    }

    if (pulses > 0) {
      const names = pulseNames.join("، ");
      const phishingHit = pulseNames.some((pulse) =>
        /phish|credential|scam|fraud|stealer/i.test(pulse),
      );

      if (pulses >= 5 || (pulses >= 2 && phishingHit)) {
        const score = Math.min(20, 4 + pulses * 2);
        return result(
          name,
          label,
          "hit",
          `${pulses} تقريرًا استخباراتيًا${names ? `: ${names}` : ""}`,
          {
            hit: true,
            score,
            summary: `${pulses} تقريرًا في OTX`,
            flags: pulseNames,
            available: true,
          },
        );
      }

      return result(
        name,
        label,
        "clean",
        `${pulses} إشارة غير حاسمة في OTX`,
        { available: true },
      );
    }

    return result(name, label, "clean", "لا تقارير تهديد", {
      available: true,
    });
  } catch {
    return result(name, label, "error", "تعذّر الوصول إلى OTX", {
      available: false,
    });
  }
}

export async function checkSafeBrowsing(
  url: string,
  options: ProviderOptions = {},
): Promise<ThreatCheck> {
  const name = "safe_browsing";
  const label = "Google Safe Browsing API";
  const key = options.safeBrowsingKey;

  if (!key) {
    return result(name, label, "skipped", "غير مفعّل (يتطلب مفتاحًا اختياريًا)", {
      available: false,
    });
  }

  try {
    const response = await fetchWithTimeout(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client: {
            clientId: "dir3-web",
            clientVersion: "2.0.0",
          },
          threatInfo: {
            threatTypes: [
              "MALWARE",
              "SOCIAL_ENGINEERING",
              "UNWANTED_SOFTWARE",
              "POTENTIALLY_HARMFUL_APPLICATION",
            ],
            platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"],
            threatEntries: [{ url }],
          },
        }),
      },
      5000,
    );

    if (!response.ok) {
      return result(name, label, "error", `HTTP ${response.status}`, {
        available: false,
      });
    }

    const text = await readTextLimited(response, 100_000);
    const data = safeJsonParse<{
      matches?: Array<{ threatType?: string }>;
    }>(text);

    if (!data) {
      return result(name, label, "error", "استجابة غير متوقعة", {
        available: false,
      });
    }

    if (Array.isArray(data.matches) && data.matches.length > 0) {
      const threat = data.matches[0]?.threatType ?? "تهديد معروف";
      return result(name, label, "hit", threat, {
        hit: true,
        score: 90,
        summary: threat,
        flags: [threat],
        available: true,
      });
    }

    return result(name, label, "clean", "لا نتائج", { available: true });
  } catch {
    return result(name, label, "error", "انتهت المهلة أو فشل الاتصال", {
      available: false,
    });
  }
}

export async function checkUrlhaus(
  url: string,
  options: ProviderOptions = {},
): Promise<ThreatCheck> {
  const name = "urlhaus";
  const label = "URLhaus";

  if (options.urlhausDisabled || !options.urlhausAuthKey) {
    return result(name, label, "skipped", "غير مفعّل (يتطلب مفتاحًا اختياريًا)", {
      available: false,
    });
  }

  try {
    const response = await fetchWithTimeout(
      URLHAUS_ENDPOINT,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Auth-Key": options.urlhausAuthKey,
        },
        body: new URLSearchParams({ url }).toString(),
      },
      5000,
    );

    if (!response.ok) {
      return result(name, label, "error", `HTTP ${response.status}`, {
        available: false,
      });
    }

    const text = await readTextLimited(response, 100_000);
    const data = safeJsonParse<{
      query_status?: string;
      threat?: string;
      url_status?: string;
      date_added?: string;
      last_online?: string | null;
      urlhaus_reference?: string;
      tags?: string[] | null;
    }>(text);

    if (!data) {
      return result(name, label, "error", "استجابة غير متوقعة", {
        available: false,
      });
    }

    if (data.query_status === "ok") {
      const threat = data.threat ?? "تهديد معروف";
      const added = data.date_added?.trim().split(/\s+/)[0];
      const lastOnline = data.last_online?.trim().split(/\s+/)[0];
      const online = data.url_status === "online";
      const statusLabel =
        data.url_status === "online"
          ? "نشط"
          : data.url_status === "offline"
            ? "غير نشط"
            : undefined;
      const detail = [
        threat,
        statusLabel,
        added ? `أضيف ${added}` : undefined,
        lastOnline ? `آخر ظهور ${lastOnline}` : undefined,
      ]
        .filter(Boolean)
        .join(" · ");

      // إدخال غير نشط بلا تاريخ آخر ظهور لم يُثبت أنه استضاف شيئًا فعلًا.
      // نعرضه للشفافية لكن لا نرفع به درجة الخطر.
      if (!online && !lastOnline) {
        return result(
          name,
          label,
          "clean",
          `إدخال تاريخي غير مؤكد (${detail})`,
          { available: true },
        );
      }

      return result(name, label, "hit", detail, {
        hit: true,
        score: online ? 80 : 45,
        summary: detail,
        flags: [threat, ...(data.url_status ? [data.url_status] : [])],
        available: true,
      });
    }

    if (data.query_status === "no_results") {
      return result(name, label, "clean", "لا نتائج", { available: true });
    }

    return result(name, label, "error", data.query_status ?? "استجابة غير متوقعة", {
      available: false,
    });
  } catch {
    return result(name, label, "error", "انتهت المهلة أو فشل الاتصال", {
      available: false,
    });
  }
}

export interface ThreatCollection {
  checks: ThreatCheck[];
  notes: string[];
  probeCount: number;
}

export async function collectThreats(
  domain: string,
  url: string,
  options: ProviderOptions = {},
): Promise<ThreatCollection> {
  const [google, otx, safeBrowsing, urlhaus] = await Promise.all([
    checkGoogleTransparency(domain),
    checkOtx(domain),
    checkSafeBrowsing(url, options),
    checkUrlhaus(url, options),
  ]);

  const checks = [google, otx, safeBrowsing, urlhaus];
  const notes: string[] = [];

  if (google.source.status === "error") {
    notes.push("تعذّر استعلام Google Safe Browsing الآن؛ قد تكون الثقة أقل.");
  }
  if (otx.source.status === "error") {
    notes.push("تعذّر استعلام OTX الآن؛ قد تكون الثقة أقل.");
  }

  return {
    checks,
    notes,
    probeCount: checks.filter((check) => check.source.status !== "skipped")
      .length,
  };
}
