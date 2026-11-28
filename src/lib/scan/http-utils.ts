export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 5000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(500, timeoutMs));

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function readTextLimited(
  response: Response,
  maxBytes: number,
): Promise<string> {
  if (!response.body) return "";

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: false });
  let received = 0;
  let text = "";

  try {
    while (received < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      received += value.byteLength;
      text += decoder.decode(value, { stream: true });

      if (received >= maxBytes) break;
    }

    text += decoder.decode();
  } finally {
    try {
      await reader.cancel();
    } catch {
      // القارئ قد يكون مغلقًا بالفعل
    }
  }

  return text.slice(0, maxBytes);
}

export function headerMap(response: Response): Record<string, string> {
  const headers: Record<string, string> = {};

  response.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });

  return headers;
}

export function getSetCookies(response: Response): string[] {
  const headers = response.headers as Headers & {
    getSetCookie?: () => string[];
  };

  if (typeof headers.getSetCookie === "function") {
    try {
      return headers.getSetCookie();
    } catch {
      // نكمل بالطريقة الاحتياطية
    }
  }

  const combined = response.headers.get("set-cookie");
  return combined ? [combined] : [];
}

export function safeJsonParse<T>(value: string): T | null {
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export function normalizeHost(value: string): string {
  return value.toLowerCase().replace(/\.$/, "");
}
