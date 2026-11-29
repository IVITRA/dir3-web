const CACHE = "bouclier-v9";
const SHARE_CACHE = "bouclier-share-tmp";
const SHARE_IMAGE_KEY = "/_shared-image";
const PRECACHE = [
  "/",
  "/learn",
  "/rescue",
  "/alerts",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE && key !== SHARE_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function handleShareTarget(request) {
  try {
    const formData = await request.formData();

    let imageFile = null;
    const direct = formData.get("media");
    if (direct instanceof File && direct.size > 0 && direct.type.startsWith("image/")) {
      imageFile = direct;
    } else {
      for (const entry of formData.values()) {
        if (entry instanceof File && entry.size > 0 && entry.type.startsWith("image/")) {
          imageFile = entry;
          break;
        }
      }
    }

    if (imageFile) {
      const shareCache = await caches.open(SHARE_CACHE);
      await shareCache.put(
        SHARE_IMAGE_KEY,
        new Response(imageFile, {
          headers: { "Content-Type": imageFile.type || "image/png" },
        }),
      );
      return Response.redirect("/guard?shared=image", 303);
    }

    const params = new URLSearchParams();
    for (const field of ["url", "text", "title"]) {
      const value = formData.get(field);
      if (typeof value === "string" && value.trim()) {
        params.set(field, value.slice(0, 4096));
      }
    }

    const query = params.toString();
    return Response.redirect(query ? `/scan?${query}` : "/scan", 303);
  } catch {
    return Response.redirect("/scan", 303);
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  if (url.pathname === "/share-target" && request.method === "POST") {
    event.respondWith(handleShareTarget(request));
    return;
  }

  if (request.method !== "GET") return;
  if (url.pathname.startsWith("/api/")) return;
  if (url.pathname === "/sw.js" || url.pathname === SHARE_IMAGE_KEY) return;

  // طلبات RSC تحمل لغة الصفحة من الكوكيز. لا نخزّنها أبدًا،
  // وإلا عادت النسخة القديمة بعد تبديل اللغة أو تغيير الجلسة.
  const isRsc =
    request.headers.get("RSC") === "1" ||
    request.headers.has("Next-Router-State-Tree") ||
    request.headers.has("Next-Router-Prefetch") ||
    url.searchParams.has("_rsc");
  if (isRsc) return;

  if (request.mode === "navigate") {
    // لا نخزّن صفحات تحمل نص مشاركة أو رابطًا في العنوان،
    // حتى لا يبقى محتوى الرسائل في كاش المتصفح.
    if (url.search) return;

    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) => cached || caches.match("/")),
        ),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});
