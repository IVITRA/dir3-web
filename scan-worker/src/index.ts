import { analyzeUrl, ScanInputError } from "../../src/lib/scan/engine";
import { localizeScanError } from "../../src/lib/scan/localize";

interface Env {
  URLHAUS_AUTH_KEY?: string;
  URLHAUS_DISABLED?: string;
  SAFE_BROWSING_API_KEY?: string;
  ALLOWED_ORIGIN?: string;
}

const MAX_BODY_BYTES = 8192;

function corsHeaders(env: Env): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
  };
}

function json(data: unknown, status: number, env: Env): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Dir3-Engine": "cloudflare-worker",
      ...corsHeaders(env),
    },
  });
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }

    if (url.pathname === "/health") {
      return json({ ok: true, service: "dir3-scan-api" }, 200, env);
    }

    if (url.pathname !== "/" && url.pathname !== "/scan") {
      return json(
        { error: "not_found", message: "المسار غير موجود." },
        404,
        env,
      );
    }

    if (request.method !== "POST") {
      return json(
        { error: "method_not_allowed", message: "استخدم POST فقط." },
        405,
        env,
      );
    }

    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return json(
        { error: "payload_too_large", message: "حجم الطلب كبير جدًا." },
        413,
        env,
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return json(
        { error: "invalid_json", message: "طلب غير صالح." },
        400,
        env,
      );
    }

    const payload = body as { url?: unknown; lang?: unknown } | null;
    const rawUrl = payload?.url;
    const lang = payload?.lang === "ar" ? "ar" : "fr";

    if (typeof rawUrl !== "string" || !rawUrl.trim() || rawUrl.length > 4096) {
      return json(
        {
          error: "invalid_url",
          message: localizeScanError(
            "invalid_url",
            "أدخل رابطًا صالحًا (حتى 4096 حرفًا).",
            lang,
          ),
        },
        400,
        env,
      );
    }

    try {
      const result = await analyzeUrl(rawUrl, {
        urlhausAuthKey: env.URLHAUS_AUTH_KEY,
        urlhausDisabled: env.URLHAUS_DISABLED === "1",
        safeBrowsingKey: env.SAFE_BROWSING_API_KEY,
        lang,
      });

      return json(result, 200, env);
    } catch (error) {
      if (error instanceof ScanInputError) {
        return json(
          {
            error: error.code,
            message: localizeScanError(error.code, error.message, lang),
          },
          400,
          env,
        );
      }

      console.error("scan_failed", error);

      return json(
        {
          error: "scan_failed",
          message: localizeScanError(
            "scan_failed",
            "تعذّر إكمال الفحص الآن. حاول مرة أخرى بعد قليل.",
            lang,
          ),
        },
        500,
        env,
      );
    }
  },
};

export default worker;
