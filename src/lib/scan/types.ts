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

export const verdictLabels: Record<Verdict, string> = {
  high_risk: "خطر مرتفع",
  suspicious: "مشبوه",
  no_indicators: "لم نجد مؤشرات خطر",
  unknown: "تعذّر التحقق",
};

export const confidenceLabels: Record<Confidence, string> = {
  high: "ثقة عالية",
  medium: "ثقة متوسطة",
  low: "ثقة منخفضة",
};

export const categoryLabels: Record<RiskCategoryKey, string> = {
  threat: "استخبارات التهديد",
  identity: "الهوية والانتحال",
  infrastructure: "البنية التحتية",
  content: "المحتوى والنماذج",
  transport: "النقل والترويسات",
  combo: "تقاطع الإشارات",
};

export const severityLabels: Record<SignalSeverity, string> = {
  critical: "حرج",
  high: "مرتفع",
  medium: "متوسط",
  low: "منخفض",
  info: "معلومة",
};
