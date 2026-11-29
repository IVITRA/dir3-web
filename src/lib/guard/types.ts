export type GuardRisk = "high" | "medium" | "low" | "none";

export type GuardSource = "gemini" | "local";

export interface GuardSignal {
  category: string;
  phrase: string;
  weight: number;
  /** النص الفعلي الذي طابق القاعدة، ويُستخدم لاختيار الجملة المعروضة. */
  match?: string;
}

export interface GuardLocalResult {
  score: number;
  signals: GuardSignal[];
  sentence: string;
  shouldEscalate: boolean;
  strong: boolean;
}

export interface GuardAnalysis {
  risk: GuardRisk;
  scam: boolean;
  sentence: string;
  reason: string;
  action: string;
  confidence: number;
  source: GuardSource;
}

export interface GuardAlert extends GuardAnalysis {
  id: string;
  image: string;
  at: number;
}

export interface GuardApiResponse {
  ok?: boolean;
  analysis?: GuardAnalysis;
  error?: string;
  message?: string;
}
