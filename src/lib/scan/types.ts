import type { Lang } from "../i18n";

export type Verdict = "high_risk" | "suspicious" | "no_indicators" | "unknown";
export type Confidence = "high" | "medium" | "low";
export type SourceStatus = "hit" | "clean" | "error" | "skipped";

export type RiskCategoryKey =
  | "threat"
  | "identity"
  | "infrastructure"
  | "content"
  | "transport"
  | "combo";

export type SignalSeverity = "critical" | "high" | "medium" | "low" | "info";

export interface ScanReason {
  code: string;
  text: string;
  weight: number;
  category: RiskCategoryKey;
  severity: SignalSeverity;
}

export interface ScanSource {
  name: string;
  label: string;
  status: SourceStatus;
  detail?: string;
}

export interface RiskCategory {
  key: RiskCategoryKey;
  label: string;
  points: number;
  max: number;
}

export interface RedirectHop {
  from: string;
  to: string;
  status: number;
}

export interface SecurityHeader {
  name: string;
  present: boolean;
}

export type BrandMatch =
  | "match"
  | "mismatch"
  | "compound"
  | "typosquat"
  | "unknown";

export interface ScanDetails {
  finalUrl?: string;
  finalDomain?: string;
  httpStatus?: number;
  redirects: RedirectHop[];
  ip?: string;
  ipCountry?: string;
  asn?: string;
  asnHolder?: string;
  hostingLike?: boolean;
  registrar?: string;
  domainCreatedAt?: string;
  domainExpiresAt?: string;
  domainAgeDays?: number;
  domainAgeSource?: "rdap" | "archive" | "both" | "unknown";
  archiveFirstSeen?: string;
  archiveAgeDays?: number;
  reregistered?: boolean;
  dnssec?: boolean;
  nameservers: string[];
  mx: string[];
  spf?: boolean;
  dmarc?: boolean;
  certCount?: number;
  certOldestAt?: string;
  certNewestAt?: string;
  certRevoked?: number;
  tlsOk?: boolean;
  tlsError?: string;
  server?: string;
  poweredBy?: string;
  title?: string;
  description?: string;
  siteName?: string;
  language?: string;
  pageBytes?: number;
  contentType?: string;
  pageWords?: number;
  forms: number;
  passwordForms: number;
  cardForms: number;
  otpForms: number;
  seedForms: number;
  crossOriginForms: number;
  hiddenIframes: number;
  externalScripts: number;
  obfuscation: string[];
  cloaking?: "same" | "different" | "blocked" | "unknown";
  cloakingDetail?: string;
  securityHeaders: SecurityHeader[];
  headerGrade?: string;
  cookiesInsecure?: number;
  canonicalDomain?: string;
  claimedBrand?: string;
  brandMatch?: BrandMatch;
  parked?: boolean;
  downloadLinks: number;
  challengePage?: boolean;
  scanDurationMs?: number;
  probeCount?: number;
}

export interface TrustBreakdown {
  points: number;
  reasons: string[];
}

export interface ScanResponse {
  lang?: Lang;
  /** Langue dans laquelle les textes générés ont déjà été traduits. */
  localized?: Lang;
  verdict: Verdict;
  score: number;
  confidence: Confidence;
  reasons: ScanReason[];
  actions: string[];
  lessonId: string;
  sources: ScanSource[];
  domain: string;
  urlHash: string;
  checkedAt: string;
  notes: string[];
  disclaimer: string;
  method: "live";
  breakdown: RiskCategory[];
  trust: TrustBreakdown;
  details: ScanDetails;
}

export interface ScanErrorResponse {
  error: string;
  message: string;
}

export type ScanApiResponse = ScanResponse | ScanErrorResponse;

export const verdictLabelsByLang: Record<Lang, Record<Verdict, string>> = {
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

export const confidenceLabelsByLang: Record<Lang, Record<Confidence, string>> = {
  fr: {
    high: "Confiance élevée",
    medium: "Confiance moyenne",
    low: "Confiance faible",
  },
  ar: {
    high: "ثقة عالية",
    medium: "ثقة متوسطة",
    low: "ثقة منخفضة",
  },
};

export const categoryLabelsByLang: Record<Lang, Record<RiskCategoryKey, string>> = {
  fr: {
    threat: "Renseignement menaces",
    identity: "Identité & usurpation",
    infrastructure: "Infrastructure",
    content: "Contenu & formulaires",
    transport: "Transport & en-têtes",
    combo: "Signaux croisés",
  },
  ar: {
    threat: "استخبارات التهديد",
    identity: "الهوية والانتحال",
    infrastructure: "البنية التحتية",
    content: "المحتوى والنماذج",
    transport: "النقل والترويسات",
    combo: "تقاطع الإشارات",
  },
};

export const severityLabelsByLang: Record<Lang, Record<SignalSeverity, string>> = {
  fr: {
    critical: "Critique",
    high: "Élevé",
    medium: "Moyen",
    low: "Faible",
    info: "Info",
  },
  ar: {
    critical: "حرج",
    high: "مرتفع",
    medium: "متوسط",
    low: "منخفض",
    info: "معلومة",
  },
};

export function getVerdictLabel(verdict: Verdict, lang: Lang = "fr"): string {
  return verdictLabelsByLang[lang][verdict];
}

export function getConfidenceLabel(confidence: Confidence, lang: Lang = "fr"): string {
  return confidenceLabelsByLang[lang][confidence];
}

export function getCategoryLabel(key: RiskCategoryKey, lang: Lang = "fr"): string {
  return categoryLabelsByLang[lang][key];
}

export function getSeverityLabel(severity: SignalSeverity, lang: Lang = "fr"): string {
  return severityLabelsByLang[lang][severity];
}

export const verdictLabels = verdictLabelsByLang.fr;
export const confidenceLabels = confidenceLabelsByLang.fr;
export const categoryLabels = categoryLabelsByLang.fr;
export const severityLabels = severityLabelsByLang.fr;
