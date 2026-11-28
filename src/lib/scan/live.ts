import { getDomain } from "tldts";
import { ScanInputError } from "./errors";
import { analyzeHtml, type PageAnalysis } from "./html";
import {
  fetchWithTimeout,
  getSetCookies,
  headerMap,
  readTextLimited,
  safeJsonParse,
} from "./http-utils";
import {
  isIpLiteral,
  isPrivateHost,
  isPrivateIp,
  type NormalizedInput,
} from "./net";
import {
  collectThreats,
  type ProviderOptions,
  type ThreatCheck,
} from "./providers";
import type {
  RedirectHop,
  SecurityHeader,
} from "./types";

export { ScanInputError };

const BROWSER_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Dir3Scanner/2.0",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "ar,en-US;q=0.9,en;q=0.8",
  "Cache-Control": "no-cache",
  Pragma: "no-cache",
  "Upgrade-Insecure-Requests": "1",
};

const GOOGLEBOT_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
};

const MAX_HTML_BYTES = 150_000;
const MAX_REDIRECTS = 4;
const ALLOWED_PORTS = new Set(["", "80", "443", "8080", "8443"]);

type DohProvider = "cloudflare" | "google";

interface DohAnswer {
  name: string;
  type: number;
  TTL: number;
  data: string;
}

interface DohResult {
  status: number;
  ad: boolean;
  answers: DohAnswer[];
  provider: DohProvider;
}

export interface DnsIntel {
  ok: boolean;
  nxdomain: boolean;
  addresses: string[];
  nameservers: string[];
  mx: string[];
  spf: boolean;
  dmarc: boolean;
  dnssec: boolean;
  provider: DohProvider | "none";
  queryCount: number;
}

export interface RdapIntel {
  ok: boolean;
  available: boolean;
  createdAt?: string;
  expiresAt?: string;
  updatedAt?: string;
  registrar?: string;
  statuses: string[];
  nameservers: string[];
  dnssec?: boolean;
}

export interface ArchiveIntel {
  ok: boolean;
  firstSeen?: string;
  ageDays?: number;
}

export interface CertIntel {
  ok: boolean;
  count: number;
  oldestAt?: string;
  newestAt?: string;
  revoked: number;
  rateLimited?: boolean;
}

export interface IpIntel {
  ok: boolean;
  ip?: string;
  asn?: string;
  holder?: string;
  country?: string;
  hostingLike: boolean;
}

export interface HttpIntel {
  ok: boolean;
  finalUrl: string;
  finalDomain: string;
  status: number;
  headers: Record<string, string>;
  setCookies: string[];
  body: string;
  contentType: string;
  bytes: number;
  redirects: RedirectHop[];
  tlsOk: boolean;
  tlsError?: string;
  blocked: boolean;
  server?: string;
  poweredBy?: string;
  securityHeaders: SecurityHeader[];
  headerGrade: string;
  cookiesInsecure: number;
  probeCount: number;
  error?: string;
}

export interface CloakIntel {
  ok: boolean;
  result: "same" | "different" | "blocked" | "unknown";
  detail?: string;
  botStatus?: number;
  titleChanged?: boolean;
  passwordChanged?: boolean;
  contentChanged?: boolean;
  botOnly?: boolean;
}

export interface LiveEvidence {
  input: NormalizedInput;
  dns: DnsIntel | null;
  rdap: RdapIntel | null;
  archive: ArchiveIntel | null;
  certs: CertIntel | null;
  ip: IpIntel | null;
  http: HttpIntel | null;
  page: PageAnalysis | null;
  cloaking: CloakIntel | null;
  threats: ThreatCheck[];
  notes: string[];
  durationMs: number;
  probeCount: number;
}

function errorText(error: unknown): string {
  if (error instanceof Error) {
    const cause = (error as Error & { cause?: unknown }).cause;
    if (cause instanceof Error) return `${error.message}: ${cause.message}`;
    if (typeof cause === "string") return `${error.message}: ${cause}`;
    return error.message;
  }
  return String(error);
}

function looksLikeTlsError(message: string): boolean {
  return /cert|tls|ssl|self[- ]signed|unable to verify|handshake|altname|expired/i.test(
    message,
  );
}

async function dohQuery(
  provider: DohProvider,
  name: string,
  type: string,
): Promise<DohResult | null> {
  const endpoint =
    provider === "cloudflare"
      ? `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`
      : `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`;

  try {
    const response = await fetchWithTimeout(
      endpoint,
      { headers: { Accept: "application/dns-json" } },
      3500,
    );

    if (!response.ok) return null;

    const text = await readTextLimited(response, 120_000);
    const data = safeJsonParse<{
      Status?: number;
      AD?: boolean;
      Answer?: DohAnswer[];
    }>(text);

    if (!data) return null;

    return {
      status: typeof data.Status === "number" ? data.Status : -1,
      ad: data.AD === true,
      answers: Array.isArray(data.Answer) ? data.Answer : [],
      provider,
    };
  } catch {
    return null;
  }
}

function answerData(result: DohResult | null, type: number): string[] {
  if (!result) return [];
  return result.answers
    .filter((answer) => answer.type === type)
    .map((answer) => answer.data)
    .filter((value): value is string => typeof value === "string" && value.length > 0);
}

export async function collectDns(
  host: string,
  domain: string,
): Promise<DnsIntel> {
  let queryCount = 0;

  const query = async (
    provider: DohProvider,
    name: string,
    type: string,
  ): Promise<DohResult | null> => {
    queryCount += 1;
    return dohQuery(provider, name, type);
  };

  let a = await query("cloudflare", host, "A");
  let provider: DohProvider = "cloudflare";

  if (!a) {
    a = await query("google", host, "A");
    provider = "google";
  }

  if (!a) {
    return {
      ok: false,
      nxdomain: false,
      addresses: [],
      nameservers: [],
      mx: [],
      spf: false,
      dmarc: false,
      dnssec: false,
      provider: "none",
      queryCount,
    };
  }

  const [aaaa, ns, mx, txt, dmarcTxt] = await Promise.all([
    query(provider, host, "AAAA"),
    query(provider, domain, "NS"),
    query(provider, domain, "MX"),
    query(provider, domain, "TXT"),
    query(provider, `_dmarc.${domain}`, "TXT"),
  ]);

  const addresses = [...answerData(a, 1), ...answerData(aaaa, 28)];
  const nameservers = answerData(ns, 2).map((value) =>
    value.toLowerCase().replace(/\.$/, ""),
  );
  const mxRecords = answerData(mx, 15)
    .map((value) => value.split(/\s+/).pop() ?? value)
    .map((value) => value.toLowerCase().replace(/\.$/, ""))
    .filter(Boolean);
  const txtRecords = answerData(txt, 16).map((value) =>
    value.replace(/^"|"$/g, ""),
  );
  const dmarcRecords = answerData(dmarcTxt, 16).map((value) =>
    value.replace(/^"|"$/g, ""),
  );

  return {
    ok: a.status === 0 || a.status === 3 || ns?.status === 0,
    nxdomain: a.status === 3,
    addresses: [...new Set(addresses)],
    nameservers: [...new Set(nameservers)],
    mx: [...new Set(mxRecords)],
    spf: txtRecords.some((value) => /^v=spf1\b/i.test(value)),
    dmarc: dmarcRecords.some((value) => /^v=DMARC1\b/i.test(value)),
    dnssec: a.ad === true,
    provider,
    queryCount,
  };
}

interface RdapEntity {
  roles?: string[];
  vcardArray?: unknown[];
}

interface RdapJson {
  events?: Array<{ eventAction?: string; eventDate?: string }>;
  status?: string[];
  nameservers?: Array<{ ldhName?: string }>;
  secureDNS?: { delegationSigned?: boolean };
  entities?: RdapEntity[];
}

function vcardName(entity: RdapEntity): string | undefined {
  const vcard = entity.vcardArray;
  if (!Array.isArray(vcard) || !Array.isArray(vcard[1])) return undefined;

  for (const entry of vcard[1]) {
    if (
      Array.isArray(entry) &&
      entry[0] === "fn" &&
      typeof entry[3] === "string"
    ) {
      return entry[3];
    }
  }

  return undefined;
}

interface RdapBootstrap {
  services?: Array<[string[], string[]]>;
}

let rdapBootstrapCache: {
  at: number;
  services: Array<[string[], string[]]>;
} | null = null;

async function rdapBaseFor(domain: string): Promise<string | null> {
  const now = Date.now();

  if (!rdapBootstrapCache || now - rdapBootstrapCache.at > 6 * 3_600_000) {
    const response = await fetchWithTimeout(
      "https://data.iana.org/rdap/dns.json",
      {
        headers: {
          Accept: "application/json",
          "User-Agent": BROWSER_HEADERS["User-Agent"],
        },
      },
      4000,
    );

    if (!response.ok) return null;

    const text = await readTextLimited(response, 600_000);
    const data = safeJsonParse<RdapBootstrap>(text);

    if (!data || !Array.isArray(data.services)) return null;

    rdapBootstrapCache = { at: now, services: data.services };
  }

  const lower = domain.toLowerCase();
  let best: { tld: string; base: string } | null = null;

  for (const service of rdapBootstrapCache.services) {
    if (!Array.isArray(service) || service.length < 2) continue;

    const [tlds, urls] = service;
    if (!Array.isArray(tlds) || !Array.isArray(urls)) continue;

    for (const tld of tlds) {
      const suffix = String(tld).toLowerCase();
      if (lower !== suffix && !lower.endsWith(`.${suffix}`)) continue;
      if (best && suffix.length <= best.tld.length) continue;

      const base =
        urls.find(
          (value) => typeof value === "string" && value.startsWith("https://"),
        ) ??
        urls.find((value) => typeof value === "string");

      if (base) best = { tld: suffix, base };
    }
  }

  return best?.base ?? null;
}

export async function collectRdap(
  domain: string,
): Promise<RdapIntel | null> {
  try {
    const base = await rdapBaseFor(domain);

    if (!base) {
      return {
        ok: true,
        available: false,
        statuses: [],
        nameservers: [],
      };
    }

    const response = await fetchWithTimeout(
      `${base.replace(/\/+$/, "")}/domain/${encodeURIComponent(domain)}`,
      {
        headers: {
          Accept: "application/rdap+json",
          "User-Agent": BROWSER_HEADERS["User-Agent"],
        },
        redirect: "follow",
      },
      5000,
    );

    if (response.status === 404) {
      return {
        ok: true,
        available: false,
        statuses: [],
        nameservers: [],
      };
    }

    if (!response.ok) return null;

    const text = await readTextLimited(response, 500_000);
    const data = safeJsonParse<RdapJson>(text);

    if (!data) return null;

    const events = Array.isArray(data.events) ? data.events : [];
    const eventDate = (action: string) =>
      events.find((event) => event.eventAction === action)?.eventDate;

    let registrar: string | undefined;
    for (const entity of data.entities ?? []) {
      if (entity.roles?.includes("registrar")) {
        registrar = vcardName(entity) ?? registrar;
        if (registrar) break;
      }
    }

    return {
      ok: true,
      available: true,
      createdAt: eventDate("registration"),
      expiresAt: eventDate("expiration"),
      updatedAt: eventDate("last changed"),
      registrar,
      statuses: Array.isArray(data.status) ? data.status : [],
      nameservers: (data.nameservers ?? [])
        .map((server) => server.ldhName?.toLowerCase())
        .filter((value): value is string => Boolean(value)),
      dnssec: data.secureDNS?.delegationSigned,
    };
  } catch {
    return null;
  }
}

export async function collectArchive(
  domain: string,
): Promise<ArchiveIntel | null> {
  try {
    const response = await fetchWithTimeout(
      `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(domain)}&output=json&limit=1&fl=timestamp&filter=statuscode:200&collapse=timestamp:4`,
      {
        headers: {
          Accept: "application/json",
          "User-Agent": BROWSER_HEADERS["User-Agent"],
        },
      },
      5000,
    );

    if (!response.ok) return null;

    const text = await readTextLimited(response, 30_000);
    const rows = safeJsonParse<unknown>(text);

    if (!Array.isArray(rows)) return { ok: true };

    const firstRow = rows[1];
    const timestamp =
      Array.isArray(firstRow) && typeof firstRow[0] === "string"
        ? firstRow[0]
        : null;

    if (!timestamp || !/^\d{14}$/.test(timestamp)) {
      return { ok: true };
    }

    const year = Number(timestamp.slice(0, 4));
    const month = Number(timestamp.slice(4, 6));
    const day = Number(timestamp.slice(6, 8));
    const hour = Number(timestamp.slice(8, 10));
    const minute = Number(timestamp.slice(10, 12));
    const second = Number(timestamp.slice(12, 14));
    const date = new Date(
      Date.UTC(year, month - 1, day, hour, minute, second),
    );

    if (Number.isNaN(date.getTime())) return { ok: true };

    return {
      ok: true,
      firstSeen: date.toISOString(),
      ageDays: Math.max(
        0,
        Math.floor((Date.now() - date.getTime()) / 86_400_000),
      ),
    };
  } catch {
    return null;
  }
}

interface CertSpotterEntry {
  not_before?: string;
  not_after?: string;
  revoked?: boolean;
  dns_names?: string[];
}

export async function collectCerts(
  host: string,
): Promise<CertIntel | null> {
  try {
    const response = await fetchWithTimeout(
      `https://api.certspotter.com/v1/issuances?domain=${encodeURIComponent(host)}&include_subdomains=false&expand=dns_names`,
      { headers: { Accept: "application/json" } },
      5000,
    );

    if (response.status === 429) {
      return { ok: false, count: 0, revoked: 0, rateLimited: true };
    }

    if (!response.ok) return null;

    const text = await readTextLimited(response, 600_000);
    const entries = safeJsonParse<CertSpotterEntry[]>(text);

    if (!Array.isArray(entries)) return null;

    const dates = entries
      .map((entry) => entry.not_before)
      .filter((value): value is string => typeof value === "string")
      .map((value) => ({ value, time: Date.parse(value) }))
      .filter((item) => Number.isFinite(item.time));

    const oldest = dates.reduce<{ value: string; time: number } | null>(
      (current, item) => (!current || item.time < current.time ? item : current),
      null,
    );
    const newest = dates.reduce<{ value: string; time: number } | null>(
      (current, item) => (!current || item.time > current.time ? item : current),
      null,
    );

    return {
      ok: true,
      count: entries.length,
      oldestAt: oldest?.value,
      newestAt: newest?.value,
      revoked: entries.filter((entry) => entry.revoked === true).length,
    };
  } catch {
    return null;
  }
}

export async function collectIpIntel(
  addresses: string[],
): Promise<IpIntel | null> {
  const ip =
    addresses.find(
      (value) => !value.includes(":") && !isPrivateIp(value),
    ) ?? addresses[0];

  if (!ip) return null;

  try {
    const [ripeResponse, ipinfoResponse] = await Promise.all([
      fetchWithTimeout(
        `https://stat.ripe.net/data/prefix-overview/data.json?resource=${encodeURIComponent(ip)}`,
        { headers: { Accept: "application/json" } },
        4000,
      ).catch(() => null),
      fetchWithTimeout(
        `https://ipinfo.io/${encodeURIComponent(ip)}/json`,
        { headers: { Accept: "application/json" } },
        4000,
      ).catch(() => null),
    ]);

    const ripeText = ripeResponse?.ok
      ? await readTextLimited(ripeResponse, 120_000)
      : "";
    const ipinfoText = ipinfoResponse?.ok
      ? await readTextLimited(ipinfoResponse, 40_000)
      : "";

    const ripe = safeJsonParse<{
      data?: {
        asns?: Array<{ asn?: number; holder?: string }>;
      };
    }>(ripeText);

    const info = safeJsonParse<{
      country?: string;
      org?: string;
      hostname?: string;
    }>(ipinfoText);

    const asnRecord = ripe?.data?.asns?.[0];
    const asn = asnRecord?.asn ? `AS${asnRecord.asn}` : undefined;
    const holder = asnRecord?.holder ?? info?.org;
    const country = info?.country;

    if (!asn && !holder && !country) return null;

    return {
      ok: true,
      ip,
      asn,
      holder,
      country,
      hostingLike: /hosting|cloud|server|datacenter|data center|vps|colo|dedicated|virtual|compute|infrastructure|platform/i.test(
        holder ?? "",
      ),
    };
  } catch {
    return null;
  }
}

function buildSecurityHeaders(
  headers: Record<string, string>,
): SecurityHeader[] {
  const csp =
    headers["content-security-policy"] ??
    headers["content-security-policy-report-only"] ??
    "";
  const hsts = headers["strict-transport-security"] ?? "";
  const hstsMaxAge = Number(hsts.match(/max-age\s*=\s*(\d+)/i)?.[1] ?? 0);
  const frame = headers["x-frame-options"] ?? "";

  return [
    { name: "HSTS", present: hstsMaxAge >= 15_552_000 },
    { name: "CSP", present: Boolean(csp) },
    {
      name: "X-Content-Type-Options",
      present:
        (headers["x-content-type-options"] ?? "").toLowerCase() === "nosniff",
    },
    {
      name: "X-Frame-Options",
      present: /deny|sameorigin/i.test(frame) || /frame-ancestors/i.test(csp),
    },
    {
      name: "Referrer-Policy",
      present: Boolean(headers["referrer-policy"]),
    },
    {
      name: "Permissions-Policy",
      present: Boolean(headers["permissions-policy"]),
    },
    {
      name: "COOP",
      present: Boolean(headers["cross-origin-opener-policy"]),
    },
    {
      name: "CORP",
      present: Boolean(headers["cross-origin-resource-policy"]),
    },
  ];
}

function gradeHeaders(headers: SecurityHeader[]): string {
  const present = new Map(headers.map((header) => [header.name, header.present]));
  let score = 100;

  if (!present.get("HSTS")) score -= 20;
  if (!present.get("CSP")) score -= 25;
  if (!present.get("X-Content-Type-Options")) score -= 10;
  if (!present.get("X-Frame-Options")) score -= 15;
  if (!present.get("Referrer-Policy")) score -= 10;
  if (!present.get("Permissions-Policy")) score -= 10;
  if (!present.get("COOP")) score -= 5;
  if (!present.get("CORP")) score -= 5;

  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  if (score >= 40) return "D";
  if (score >= 20) return "E";
  return "F";
}

function countInsecureCookies(
  cookies: string[],
  isHttps: boolean,
): number {
  if (!isHttps) return 0;

  return cookies.filter((cookie) => {
    const name = cookie.split("=")[0]?.trim().toLowerCase() ?? "";
    const isSessionCookie =
      /(?:^|[-_.])(sess|session|sid|auth|token|login|jwt|csrf|remember|wordpress_logged_in)(?:$|[-_.])/.test(
        name,
      ) || /^(?:__host-|__secure-)/.test(name);

    if (!isSessionCookie) return false;

    return !/(?:^|;)\s*secure\s*(?:;|$)/i.test(cookie);
  }).length;
}

function emptyHttp(input: NormalizedInput, error: string): HttpIntel {
  return {
    ok: false,
    finalUrl: input.normalized,
    finalDomain: input.domain,
    status: 0,
    headers: {},
    setCookies: [],
    body: "",
    contentType: "",
    bytes: 0,
    redirects: [],
    tlsOk: false,
    blocked: false,
    securityHeaders: [],
    headerGrade: "—",
    cookiesInsecure: 0,
    probeCount: 0,
    error,
  };
}

export async function collectHttp(
  input: NormalizedInput,
  dns: DnsIntel | null,
): Promise<HttpIntel> {
  const provider: DohProvider =
    dns?.provider === "google" ? "google" : "cloudflare";
  const dnsCache = new Map<string, string[] | null>();

  if (dns?.addresses.length) {
    dnsCache.set(input.host, dns.addresses);
  }

  const resolveHost = async (host: string): Promise<string[] | null> => {
    const normalized = host.toLowerCase().replace(/\.$/, "");

    if (isIpLiteral(normalized)) return [normalized];

    if (dnsCache.has(normalized)) {
      return dnsCache.get(normalized) ?? null;
    }

    let result = await dohQuery(provider, normalized, "A");
    if (!result && provider !== "google") {
      result = await dohQuery("google", normalized, "A");
    }

    const addresses = result
      ? [...answerData(result, 1), ...answerData(result, 28)]
      : [];

    const value = addresses.length > 0 ? [...new Set(addresses)] : null;
    dnsCache.set(normalized, value);
    return value;
  };

  const validateTarget = async (
    url: URL,
  ): Promise<{ ok: true; addresses: string[] } | { ok: false; error: string }> => {
    if (!["http:", "https:"].includes(url.protocol)) {
      return { ok: false, error: "بروتوكول غير مدعوم" };
    }

    if (!ALLOWED_PORTS.has(url.port)) {
      return {
        ok: false,
        error: `منفذ ${url.port} غير مدعوم للفحص الحي`,
      };
    }

    if (isPrivateHost(url.hostname)) {
      return { ok: false, error: "هدف داخلي أو خاص" };
    }

    const addresses = await resolveHost(url.hostname);

    if (!addresses) {
      return { ok: false, error: "تعذّر حل اسم النطاق" };
    }

    if (addresses.some((address) => isPrivateIp(address))) {
      return { ok: false, error: "النطاق يحل إلى عنوان داخلي" };
    }

    return { ok: true, addresses };
  };

  const startUrl = new URL(input.url.toString());
  startUrl.username = "";
  startUrl.password = "";

  const initialCheck = await validateTarget(startUrl);
  if (!initialCheck.ok) {
    return emptyHttp(input, initialCheck.error);
  }

  let current = startUrl;
  let response: Response | null = null;
  let tlsError: string | undefined;
  let probeCount = 0;
  const redirects: RedirectHop[] = [];
  const visited = new Set<string>();
  const deadline = Date.now() + 12_000;

  const timeoutFor = (cap: number) =>
    Math.max(700, Math.min(cap, deadline - Date.now()));

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    if (Date.now() >= deadline - 400) {
      return {
        ...emptyHttp(input, "انتهت مهلة الفحص قبل اكتمال السلسلة"),
        redirects,
        probeCount,
        tlsError,
      };
    }

    if (visited.has(current.toString())) {
      return {
        ...emptyHttp(input, "حلقة تحويلات"),
        redirects,
        probeCount,
        tlsError,
      };
    }
    visited.add(current.toString());

    try {
      probeCount += 1;
      response = await fetchWithTimeout(
        current.toString(),
        {
          method: "GET",
          redirect: "manual",
          headers: BROWSER_HEADERS,
        },
        timeoutFor(5000),
      );
    } catch (error) {
      const message = errorText(error);
      if (looksLikeTlsError(message)) tlsError = message;

      if (hop === 0 && current.protocol === "https:") {
        const httpUrl = new URL(current.toString());
        httpUrl.protocol = "http:";

        try {
          probeCount += 1;
          const httpResponse = await fetchWithTimeout(
            httpUrl.toString(),
            {
              method: "GET",
              redirect: "manual",
              headers: BROWSER_HEADERS,
            },
            timeoutFor(4000),
          );
          current = httpUrl;
          response = httpResponse;
          tlsError = tlsError ?? "فشل اتصال HTTPS";
        } catch {
          return {
            ...emptyHttp(
              input,
              tlsError ? "فشل التحقق من شهادة TLS" : "فشل الاتصال بالموقع",
            ),
            redirects,
            probeCount,
            tlsError,
          };
        }
      } else {
        return {
          ...emptyHttp(
            input,
            tlsError ? "فشل التحقق من شهادة TLS" : "فشل الاتصال بالموقع",
          ),
          redirects,
          probeCount,
          tlsError,
        };
      }
    }

    if (!response) break;

    if (response.type === "opaqueredirect" || response.status === 0) {
      try {
        probeCount += 1;
        response = await fetchWithTimeout(
          current.toString(),
          {
            method: "GET",
            redirect: "follow",
            headers: BROWSER_HEADERS,
          },
          timeoutFor(5000),
        );
      } catch (error) {
        return {
          ...emptyHttp(input, errorText(error)),
          redirects,
          probeCount,
          tlsError,
        };
      }
      break;
    }

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");

      if (!location) break;

      let next: URL;
      try {
        next = new URL(location, current);
      } catch {
        return {
          ...emptyHttp(input, "عنوان تحويل غير صالح"),
          redirects,
          probeCount,
          tlsError,
        };
      }

      next.username = "";
      next.password = "";

      const check = await validateTarget(next);
      if (!check.ok) {
        return {
          ...emptyHttp(input, `تحويل مرفوض: ${check.error}`),
          redirects,
          probeCount,
          tlsError,
        };
      }

      redirects.push({
        from: current.toString(),
        to: next.toString(),
        status: response.status,
      });

      current = next;
      continue;
    }

    break;
  }

  if (!response) {
    return {
      ...emptyHttp(input, "لم نستلم استجابة"),
      redirects,
      probeCount,
      tlsError,
    };
  }

  const headers = headerMap(response);
  const contentType = headers["content-type"] ?? "";
  const setCookies = getSetCookies(response);

  // Cloudflare يعيد 526 عندما تكون شهادة الأصل غير صالحة، و525 عند فشل
  // المصافحة. نعتبرهما خطأ TLS حتى لو وصلت الاستجابة من حافة الشبكة.
  if (response.status === 526) {
    tlsError = tlsError ?? "شهادة TLS غير صالحة (HTTP 526)";
  } else if (response.status === 525) {
    tlsError = tlsError ?? "فشل مصافحة TLS (HTTP 525)";
  }

  let body = "";
  if (
    /html|xhtml/i.test(contentType) ||
    !contentType ||
    /text\/plain/i.test(contentType)
  ) {
    body = await readTextLimited(
      response,
      /text\/plain/i.test(contentType) ? 20_000 : MAX_HTML_BYTES,
    );
  }

  const finalUrl = response.url || current.toString();
  let finalDomain = input.domain;

  try {
    const final = new URL(finalUrl);
    finalDomain = getDomain(final.hostname) ?? final.hostname;
  } catch {
    // نستخدم نطاق الإدخال
  }

  const securityHeaders = buildSecurityHeaders(headers);

  return {
    ok: true,
    finalUrl,
    finalDomain,
    status: response.status,
    headers,
    setCookies,
    body,
    contentType,
    bytes: body.length,
    redirects,
    tlsOk: finalUrl.startsWith("https:") && !tlsError,
    tlsError,
    blocked: [401, 403, 429, 503].includes(response.status),
    server: headers.server,
    poweredBy: headers["x-powered-by"],
    securityHeaders,
    headerGrade: gradeHeaders(securityHeaders),
    cookiesInsecure: countInsecureCookies(
      setCookies,
      finalUrl.startsWith("https:"),
    ),
    probeCount,
  };
}

function normalizeTitle(value: string | undefined): string {
  return (value ?? "").toLowerCase().replace(/\s+/g, " ").trim();
}

export async function collectCloaking(
  http: HttpIntel,
  page: PageAnalysis,
): Promise<CloakIntel> {
  try {
    let target: URL;
    try {
      target = new URL(http.finalUrl);
    } catch {
      return { ok: false, result: "unknown", detail: "وجهة غير صالحة" };
    }

    if (
      !["http:", "https:"].includes(target.protocol) ||
      isPrivateHost(target.hostname)
    ) {
      return {
        ok: false,
        result: "unknown",
        detail: "وجهة غير مسموحة للفحص",
      };
    }

    const response = await fetchWithTimeout(
      target.toString(),
      {
        method: "GET",
        redirect: "manual",
        headers: GOOGLEBOT_HEADERS,
      },
      5000,
    );

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      let crossDomain = false;

      if (location) {
        try {
          const next = new URL(location, target);
          const nextDomain = getDomain(next.hostname) ?? next.hostname;
          crossDomain = nextDomain !== http.finalDomain;
        } catch {
          crossDomain = true;
        }
      }

      return {
        ok: true,
        result: "different",
        detail: crossDomain
          ? "زاحف Googlebot يُحوَّل إلى نطاق مختلف عن الزائر العادي."
          : "زاحف Googlebot يُحوَّل إلى مسار مختلف عن الزائر العادي.",
        botStatus: response.status,
        titleChanged: false,
        passwordChanged: false,
        contentChanged: true,
      };
    }

    if (response.status === 403 || response.status === 429 || response.status === 503) {
      if (http.status >= 200 && http.status < 400) {
        return {
          ok: true,
          result: "blocked",
          detail: "الموقع يحجب زاحف Googlebot.",
          botStatus: response.status,
        };
      }

      return {
        ok: true,
        result: "unknown",
        detail: "تعذّر فحص نسخة الزاحف.",
        botStatus: response.status,
      };
    }

    if (http.status >= 400 && response.status === 200) {
      return {
        ok: true,
        result: "different",
        detail: "الموقع يسمح للزاحف ويمنع الطلب العادي.",
        botStatus: response.status,
        botOnly: true,
      };
    }

    if (!response.ok) {
      return {
        ok: true,
        result: "unknown",
        detail: `استجابة الزاحف: HTTP ${response.status}`,
        botStatus: response.status,
      };
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (contentType && !/html|xhtml/i.test(contentType)) {
      return {
        ok: true,
        result: "unknown",
        detail: "استجابة الزاحف ليست صفحة HTML.",
        botStatus: response.status,
      };
    }

    const body = await readTextLimited(response, 120_000);
    if (!body) {
      return {
        ok: true,
        result: "unknown",
        detail: "استجابة الزاحف فارغة.",
        botStatus: response.status,
      };
    }

    const botPage = analyzeHtml(body, http.finalUrl, http.finalDomain);
    const normalTitle = normalizeTitle(page.title);
    const botTitle = normalizeTitle(botPage.title);

    const titleChanged = Boolean(
      normalTitle && botTitle && normalTitle !== botTitle,
    );
    const passwordChanged =
      (page.passwordInputs > 0) !== (botPage.passwordInputs > 0);
    const wordsRatio =
      page.words > 0 ? botPage.words / page.words : 1;

    const wordSet = (value: string) =>
      new Set(value.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []);
    const normalWords = wordSet(page.textSample);
    const botWords = wordSet(botPage.textSample);
    let shared = 0;

    for (const word of normalWords) {
      if (botWords.has(word)) shared += 1;
    }

    const containment =
      normalWords.size > 0 && botWords.size > 0
        ? shared / Math.min(normalWords.size, botWords.size)
        : 1;

    const wordsDiffer =
      page.words > 80 &&
      (wordsRatio < 0.5 || wordsRatio > 2) &&
      containment < 0.4;
    const titleAndContentDiffer = titleChanged && containment < 0.5;

    const securitySensitive =
      page.passwordInputs +
        page.cardInputs +
        page.otpInputs +
        page.seedInputs +
        botPage.passwordInputs +
        botPage.cardInputs +
        botPage.otpInputs +
        botPage.seedInputs >
      0;
    const downloadsChanged =
      (page.downloadLinks.length > 0) !== (botPage.downloadLinks.length > 0);
    const iframesChanged =
      (page.hiddenIframes > 0) !== (botPage.hiddenIframes > 0);
    const sensitiveDifference =
      passwordChanged || downloadsChanged || iframesChanged;
    const contentChanged =
      sensitiveDifference ||
      ((wordsDiffer || titleAndContentDiffer) && securitySensitive);
    const uncertainDifference =
      !contentChanged && (wordsDiffer || titleAndContentDiffer);

    let detail = "المحتوى مطابق تقريبًا.";
    if (passwordChanged) {
      detail = page.passwordInputs > 0
        ? "الزاحف لا يرى نموذج كلمة المرور الذي يراه المستخدم."
        : "الزاحف يرى نموذج كلمة مرور لا يراه المستخدم العادي.";
    } else if (downloadsChanged) {
      detail = "روابط التنزيل تختلف حسب هوية الزاحف.";
    } else if (iframesChanged) {
      detail = "الإطارات المخفية تختلف حسب هوية الزاحف.";
    } else if (wordsDiffer && securitySensitive) {
      detail = "المحتوى يختلف بشكل كبير حسب هوية الزاحف، مع وجود نموذج بيانات.";
    } else if (titleAndContentDiffer && securitySensitive) {
      detail = "العنوان والمحتوى يختلفان حسب هوية الزاحف، مع وجود نموذج بيانات.";
    } else if (uncertainDifference) {
      detail = "اختلاف محتوى غير حاسم؛ قد يكون عرضًا ديناميكيًا وليس تمويهًا.";
    }

    return {
      ok: true,
      result: contentChanged
        ? "different"
        : uncertainDifference
          ? "unknown"
          : "same",
      detail,
      botStatus: response.status,
      titleChanged,
      passwordChanged,
      contentChanged,
    };
  } catch (error) {
    return {
      ok: false,
      result: "unknown",
      detail: errorText(error),
    };
  }
}

function mergeThreatChecks(
  first: ThreatCheck[],
  second: ThreatCheck[],
): ThreatCheck[] {
  const rank: Record<string, number> = {
    hit: 3,
    clean: 2,
    error: 1,
    skipped: 0,
  };
  const merged = new Map<string, ThreatCheck>();

  for (const check of [...first, ...second]) {
    const existing = merged.get(check.source.name);
    if (!existing) {
      merged.set(check.source.name, {
        ...check,
        source: { ...check.source },
        flags: [...check.flags],
      });
      continue;
    }

    const bothHit = existing.hit && check.hit;
    const best =
      (rank[check.source.status] ?? 0) > (rank[existing.source.status] ?? 0)
        ? check
        : existing;
    const details = [...new Set(
      [existing.source.detail, check.source.detail].filter(Boolean),
    )];
    const summaries = [...new Set(
      [existing.summary, check.summary].filter(
        (value): value is string => Boolean(value),
      ),
    )];

    merged.set(check.source.name, {
      source: {
        ...best.source,
        detail: bothHit ? details.join(" · ") : best.source.detail,
      },
      hit: existing.hit || check.hit,
      score: Math.max(existing.score, check.score),
      summary: bothHit ? summaries.join(" · ") : best.summary,
      flags: [...new Set([...existing.flags, ...check.flags])],
      available: existing.available || check.available,
    });
  }

  return [...merged.values()];
}

export async function collectLiveEvidence(
  input: NormalizedInput,
  options: ProviderOptions = {},
): Promise<LiveEvidence> {
  const started = Date.now();
  const notes: string[] = [];

  const dns = await collectDns(input.host, input.domain);
  if (!dns?.ok) {
    notes.push("تعذّر استعلام DNS؛ قد تكون الثقة أقل.");
  }

  const [rdap, archive, certs, http, ip, threat] = await Promise.all([
    collectRdap(input.domain),
    collectArchive(input.domain),
    collectCerts(input.host),
    collectHttp(input, dns),
    collectIpIntel(dns?.addresses ?? []),
    collectThreats(input.domain, input.normalized, options),
  ]);

  let effectiveDns = dns;
  let effectiveRdap = rdap;
  let effectiveArchive = archive;
  let effectiveCerts = certs;
  let effectiveIp = ip;
  let effectiveThreat = threat;
  let extraProbeCount = 0;

  if (
    http.ok &&
    http.finalDomain &&
    http.finalDomain !== input.domain
  ) {
    const finalUrl = new URL(http.finalUrl);
    const finalInput: NormalizedInput = {
      url: finalUrl,
      normalized: finalUrl.toString(),
      host: finalUrl.hostname.toLowerCase().replace(/\.$/, ""),
      domain: http.finalDomain,
      raw: http.finalUrl,
    };

    const finalDns = await collectDns(finalInput.host, finalInput.domain);
    const [finalRdap, finalArchive, finalCerts, finalIp, finalThreat] =
      await Promise.all([
        collectRdap(finalInput.domain),
        collectArchive(finalInput.domain),
        collectCerts(finalInput.host),
        collectIpIntel(finalDns?.addresses ?? []),
        collectThreats(finalInput.domain, finalInput.normalized, options),
      ]);

    effectiveDns = finalDns;
    effectiveRdap = finalRdap;
    effectiveArchive = finalArchive;
    effectiveCerts = finalCerts;
    effectiveIp = finalIp;
    effectiveThreat = {
      checks: mergeThreatChecks(threat.checks, finalThreat.checks),
      notes: [...new Set([...threat.notes, ...finalThreat.notes])],
      probeCount: threat.probeCount + finalThreat.probeCount,
    };
    extraProbeCount =
      finalDns.queryCount +
      1 +
      1 +
      1 +
      (finalIp ? 2 : 0) +
      finalThreat.probeCount;

    notes.push(
      `الرابط يحوّل إلى نطاق آخر (${http.finalDomain})؛ حللنا النطاق الأصلي والوجهة النهائية معًا.`,
    );
  }

  let page: PageAnalysis | null = null;
  if (http.ok && http.body) {
    page = analyzeHtml(http.body, http.finalUrl, http.finalDomain);
  }

  let cloaking: CloakIntel | null = null;
  if (
    http.ok &&
    http.status === 200 &&
    page &&
    !page.challengePage
  ) {
    cloaking = await collectCloaking(http, page);
  }

  if (effectiveRdap && !effectiveRdap.available) {
    notes.push(
      "لا يوفر امتداد النطاق سجل RDAP؛ استخدمنا أرشيف الويب وشواهد أخرى لعمر النطاق.",
    );
  }
  if (effectiveCerts?.rateLimited) {
    notes.push("حد طلبات شفافية الشهادات مؤقتًا؛ قد تكون الثقة أقل.");
  }
  if (!http.ok) {
    if (http.tlsError && !/فشل اتصال HTTPS/.test(http.tlsError)) {
      notes.push(
        "تعذّر إكمال فتح الصفحة بسبب شهادة TLS غير سليمة؛ الحكم مبني على الشهادة والبنية والمصادر العامة.",
      );
    } else if (http.tlsError) {
      notes.push(
        "الموقع لا يدعم HTTPS ولم نتمكن من فتح نسخة HTTP؛ الحكم مبني على البنية والمصادر العامة.",
      );
    } else {
      notes.push(
        "تعذّر فتح الصفحة حيًا؛ الحكم مبني على البنية والمصادر العامة فقط.",
      );
    }
  } else if (http.blocked) {
    notes.push(
      "الموقع رد برمز حماية (قد يمنع الفحص الآلي)؛ لم نتمكن من تحليل المحتوى كاملًا.",
    );
  }
  if (page?.challengePage) {
    notes.push("الصفحة ظهرت كتحدٍّ أمني (WAF) وليست المحتوى الفعلي.");
  }

  const probeCount =
    (dns?.queryCount ?? 0) +
    (rdap ? 1 : 0) +
    (archive ? 1 : 0) +
    (certs ? 1 : 0) +
    http.probeCount +
    (ip ? 2 : 0) +
    threat.probeCount +
    (cloaking ? 1 : 0) +
    extraProbeCount;

  return {
    input,
    dns: effectiveDns,
    rdap: effectiveRdap,
    archive: effectiveArchive,
    certs: effectiveCerts,
    ip: effectiveIp,
    http,
    page,
    cloaking,
    threats: effectiveThreat.checks,
    notes: [...notes, ...effectiveThreat.notes],
    durationMs: Date.now() - started,
    probeCount,
  };
}
