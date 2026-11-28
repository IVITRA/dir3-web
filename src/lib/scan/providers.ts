import type { ScanSource } from "./types";

const URLHAUS_ENDPOINT = "https://urlhaus-api.abuse.ch/v1/url/";

export interface ProviderOptions {
  urlhausAuthKey?: string;
  urlhausDisabled?: boolean;
  safeBrowsingKey?: string;
}

export async function checkUrlhaus(
  url: string,
  options: ProviderOptions = {},
): Promise<ScanSource> {
  if (options.urlhausDisabled || !options.urlhausAuthKey) {
    return {
      name: "urlhaus",
      label: "URLhaus",
      status: "skipped",
      detail: "غير مفعّل",
    };
  }

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/x-www-form-urlencoded",
      "Auth-Key": options.urlhausAuthKey,
    };

    const response = await fetch(URLHAUS_ENDPOINT, {
      method: "POST",
      headers,
      body: new URLSearchParams({ url }).toString(),
      signal: AbortSignal.timeout(2500),
    });

    if (!response.ok) {
      return {
        name: "urlhaus",
        label: "URLhaus",
        status: "error",
        detail: `HTTP ${response.status}`,
      };
    }

    const data = (await response.json()) as {
      query_status?: string;
      threat?: string;
      url_status?: string;
    };

    if (data.query_status === "ok") {
      return {
        name: "urlhaus",
        label: "URLhaus",
        status: "hit",
        detail: data.threat ?? data.url_status ?? "تهديد معروف",
      };
    }

    if (data.query_status === "no_results") {
      return {
        name: "urlhaus",
        label: "URLhaus",
        status: "clean",
        detail: "لا نتائج",
      };
    }

    return {
      name: "urlhaus",
      label: "URLhaus",
      status: "error",
      detail: data.query_status ?? "استجابة غير متوقعة",
    };
  } catch {
    return {
      name: "urlhaus",
      label: "URLhaus",
      status: "error",
      detail: "انتهت المهلة أو فشل الاتصال",
    };
  }
}

export async function checkSafeBrowsing(
  url: string,
  options: ProviderOptions = {},
): Promise<ScanSource> {
  const key = options.safeBrowsingKey;
  if (!key) {
    return {
      name: "safe_browsing",
      label: "Google Safe Browsing",
      status: "skipped",
      detail: "غير مفعّل",
    };
  }

  try {
    const response = await fetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client: {
            clientId: "dir3-web",
            clientVersion: "1.0.0",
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
        signal: AbortSignal.timeout(2500),
      },
    );

    if (!response.ok) {
      return {
        name: "safe_browsing",
        label: "Google Safe Browsing",
        status: "error",
        detail: `HTTP ${response.status}`,
      };
    }

    const data = (await response.json()) as {
      matches?: Array<{ threatType?: string }>;
    };

    if (Array.isArray(data.matches) && data.matches.length > 0) {
      return {
        name: "safe_browsing",
        label: "Google Safe Browsing",
        status: "hit",
        detail: data.matches[0]?.threatType ?? "تهديد معروف",
      };
    }

    return {
      name: "safe_browsing",
      label: "Google Safe Browsing",
      status: "clean",
      detail: "لا نتائج",
    };
  } catch {
    return {
      name: "safe_browsing",
      label: "Google Safe Browsing",
      status: "error",
      detail: "انتهت المهلة أو فشل الاتصال",
    };
  }
}
