export type Verdict = "high_risk" | "suspicious" | "no_indicators" | "unknown";
export type Confidence = "high" | "medium" | "low";
export type SourceStatus = "hit" | "clean" | "error" | "skipped";

export interface ScanReason {
  code: string;
  text: string;
  weight: number;
}

export interface ScanSource {
  name: string;
  label: string;
  status: SourceStatus;
  detail?: string;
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
  officialDomain: boolean;
  checkedAt: string;
  notes: string[];
  disclaimer: string;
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
