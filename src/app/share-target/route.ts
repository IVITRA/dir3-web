import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const params = new URLSearchParams();

    for (const field of ["url", "text", "title"]) {
      const value = formData.get(field);
      if (typeof value === "string" && value.trim()) {
        params.set(field, value.slice(0, 4096));
      }
    }

    if (params.toString()) {
      return NextResponse.redirect(
        new URL(`/scan?${params.toString()}`, request.url),
        303,
      );
    }

    for (const entry of formData.values()) {
      if (entry instanceof File && entry.size > 0) {
        return NextResponse.redirect(
          new URL("/guard?shared=retry", request.url),
          303,
        );
      }
    }
  } catch {
    // ignore malformed share payload
  }

  return NextResponse.redirect(new URL("/scan", request.url), 303);
}
