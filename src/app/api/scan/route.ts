import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeUrl, ScanInputError } from "@/lib/scan/engine";
import { localizeScanError, localizeScanResponse } from "@/lib/scan/localize";
import { ENGINE_VERSION } from "@/lib/scan/version";
import type { ScanResponse } from "@/lib/scan/types";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const requestSchema = z.object({
  url: z.string().trim().min(1).max(4096),
  lang: z.enum(["fr", "ar"]).optional().default("fr"),
});

const noStore = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_json", message: localizeScanError("invalid_json", "طلب غير صالح.", "fr") },
      { status: 400, headers: noStore },
    );
  }

  const parsed = requestSchema.safeParse(body);
  const lang =
    body && typeof body === "object" && (body as { lang?: unknown }).lang === "ar"
      ? "ar"
      : "fr";

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "invalid_url",
        message: localizeScanError(
          "invalid_url",
          "أدخل رابطًا صالحًا (حتى 4096 حرفًا).",
          lang,
        ),
      },
      { status: 400, headers: noStore },
    );
  }

  // الخادم الأساسي للفحص هو Cloudflare Worker مستقل.
  // إن لم يكن مضبوطًا أو تعذّر الوصول إليه، نعود للمحرك المحلي.
  const scanApiUrl = process.env.SCAN_API_URL?.replace(/\/+$/, "");

  if (scanApiUrl) {
    try {
      const response = await fetch(scanApiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: parsed.data.url, lang: parsed.data.lang }),
        signal: AbortSignal.timeout(25000),
        cache: "no-store",
      });

      const text = await response.text();
      let data: unknown = null;

      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }

      if (data && typeof data === "object") {
        const engine = response.headers.get("x-dir3-engine");
        const workerVersion = response.headers.get("x-bouclier-engine-version");
        const cacheStatus = response.headers.get("x-bouclier-cache");
        const versionMismatch =
          Boolean(workerVersion) && workerVersion !== ENGINE_VERSION;

        if (versionMismatch) {
          // المحرك يعمل في مكانين؛ الاختلاف يعني أن الـWorker لم يُنشر بعد.
          console.warn("scan_engine_version_mismatch", {
            workerVersion,
            appVersion: ENGINE_VERSION,
          });
        }

        const headers: Record<string, string> = {
          ...noStore,
          ...(engine ? { "X-Dir3-Engine": engine } : {}),
          ...(workerVersion ? { "X-Bouclier-Engine-Version": workerVersion } : {}),
          ...(cacheStatus ? { "X-Bouclier-Cache": cacheStatus } : {}),
          ...(versionMismatch ? { "X-Bouclier-Engine-Mismatch": "1" } : {}),
        };

        if (response.ok && "verdict" in data) {
          return NextResponse.json(
            localizeScanResponse(data as ScanResponse, parsed.data.lang),
            { status: response.status, headers },
          );
        }

        if (response.status >= 400 && response.status < 500 && "error" in data) {
          const err = data as { error?: string; message?: string };
          return NextResponse.json(
            {
              error: err.error ?? "invalid_url",
              message: localizeScanError(
                err.error,
                err.message ?? "تعذّر إكمال الفحص.",
                parsed.data.lang,
              ),
            },
            { status: response.status, headers },
          );
        }
      }

      console.error("scan_worker_error", response.status, text.slice(0, 300));
    } catch (error) {
      console.error("scan_worker_unreachable", error);
    }
  }

  try {
    const result = await analyzeUrl(parsed.data.url, {
      urlhausAuthKey: process.env.URLHAUS_AUTH_KEY,
      urlhausDisabled: process.env.URLHAUS_DISABLED === "1",
      safeBrowsingKey: process.env.SAFE_BROWSING_API_KEY,
      lang: parsed.data.lang,
    });

    return NextResponse.json(result, { headers: noStore });
  } catch (error) {
    if (error instanceof ScanInputError) {
      return NextResponse.json(
        {
          error: error.code,
          message: localizeScanError(error.code, error.message, parsed.data.lang),
        },
        { status: 400, headers: noStore },
      );
    }

    console.error("scan_failed", error);

    return NextResponse.json(
      {
        error: "scan_failed",
        message: localizeScanError(
          "scan_failed",
          "تعذّر إكمال الفحص الآن. حاول مرة أخرى بعد قليل.",
          parsed.data.lang,
        ),
      },
      { status: 500, headers: noStore },
    );
  }
}
