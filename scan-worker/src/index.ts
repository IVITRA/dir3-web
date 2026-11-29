import { analyzeUrl, ScanInputError } from "../../src/lib/scan/engine";
import { localizeScanError } from "../../src/lib/scan/localize";
import { ENGINE_VERSION } from "../../src/lib/scan/version";

interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

interface Env {
  URLHAUS_AUTH_KEY?: string;
  URLHAUS_DISABLED?: string;
  SAFE_BROWSING_API_KEY?: string;
  ALLOWED_ORIGIN?: string;
  SCAN_RATE_LIMITER?: RateLimiter;
}

interface ExecutionContextLike {
  waitUntil(promise: Promise<unknown>): void;
}

const MAX_BODY_BYTES = 8192;

/**
 * كاش الحافة: نفس الرابط يُفحص مرة كل عشر دقائق فقط. المفتاح بصمة SHA-256
 * للرابط مع نسخة المحرك واللغة، فلا يُخزَّن الرابط الكامل في أي مكان،
 * ولا تُعاد نتيجة قديمة بعد نشر محرك جديد.
 */
const CACHE_TTL_SECONDS = 600;
const CACHE_ORIGIN = "https://scan-cache.bouclier.internal";

interface EdgeCache {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
}

/** كاش الحافة في Workers؛ نصل إليه عبر نوع محلي حتى لا يعتمد على DOM lib. */
function edgeCache(): EdgeCache {
  return (caches as unknown as { default: EdgeCache }).default;
}

function corsHeaders(env: Env): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
  };
}

function json(
  data: unknown,
  status: number,
  env: Env,
  extra: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Dir3-Engine": "cloudflare-worker",
      "X-Bouclier-Engine-Version": ENGINE_VERSION,
      ...corsHeaders(env),
      ...extra,
    },
  });
}

async function cacheKeyFor(url: string, lang: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${ENGINE_VERSION}|${lang}|${url}`),
  );

  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

const worker = {
  async fetch(
    request: Request,
    env: Env,
    ctx?: ExecutionContextLike,
  ): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }

    if (url.pathname === "/health") {
      return json(
        { ok: true, service: "dir3-scan-api", engineVersion: ENGINE_VERSION },
        200,
        env,
      );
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

    // حدّ المعدّل: نستخدم عنوان الاتصال (يرسله Cloudflare) كمفتاح عدّ فقط،
    // ولا نسجّله. الحدّ تقريبي ولكل موقع Cloudflare، وهو كافٍ لمنع الحلقات
    // الآلية من استنزاف حصة الفحص.
    if (env.SCAN_RATE_LIMITER) {
      const key = request.headers.get("cf-connecting-ip") ?? "anonymous";
      let allowed = true;

      try {
        allowed = (await env.SCAN_RATE_LIMITER.limit({ key: `scan:${key}` }))
          .success;
      } catch (error) {
        // لا نُسقط الفحص إن تعطّل العدّاد.
        console.error("rate_limiter_failed", error);
      }

      if (!allowed) {
        return json(
          {
            error: "rate_limited",
            message: localizeScanError(
              "rate_limited",
              "طلبات كثيرة في وقت قصير. انتظر دقيقة ثم حاول مرة أخرى.",
              lang,
            ),
          },
          429,
          env,
          { "Retry-After": "60" },
        );
      }
    }

    let cacheRequest: Request | null = null;
    let cacheKey: string | null = null;

    try {
      cacheKey = await cacheKeyFor(rawUrl.trim(), lang);
      cacheRequest = new Request(`${CACHE_ORIGIN}/${cacheKey}`, {
        method: "GET",
      });

      const cached = await edgeCache().match(cacheRequest);
      if (cached) {
        return new Response(await cached.text(), {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Dir3-Engine": "cloudflare-worker",
            "X-Bouclier-Engine-Version": ENGINE_VERSION,
            "X-Bouclier-Cache": "HIT",
            ...corsHeaders(env),
          },
        });
      }
    } catch (error) {
      console.error("scan_cache_lookup_failed", error);
    }

    try {
      const result = await analyzeUrl(rawUrl, {
        urlhausAuthKey: env.URLHAUS_AUTH_KEY,
        urlhausDisabled: env.URLHAUS_DISABLED === "1",
        safeBrowsingKey: env.SAFE_BROWSING_API_KEY,
        lang,
      });

      if (cacheKey && cacheRequest) {
        const stored = new Response(JSON.stringify(result), {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}`,
          },
        });

        // waitUntil يضمن إتمام الكتابة بعد إرسال الاستجابة.
        const put = edgeCache()
          .put(cacheRequest, stored)
          .catch((error) => console.error("scan_cache_store_failed", error));

        if (ctx?.waitUntil) {
          ctx.waitUntil(put);
        } else {
          void put;
        }
      }

      return json(result, 200, env, { "X-Bouclier-Cache": "MISS" });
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
