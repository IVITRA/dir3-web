# دِرع — Dir3

منصة عربية أولًا لفحص الروابط المشبوهة، شرح أسباب الخطر، وتعليم الشباب (13+) كيف يحمون حساباتهم.

> **الواجهة:** Next.js على Vercel — <https://dir3-web.vercel.app>  
> **الكود:** مستودع خاص — <https://github.com/IVITRA/dir3-web>  
> **محرك الفحص:** Cloudflare Worker مستقل — `dir3-scan-api`

## المعمارية

```
المتصفح
  ↓
Next.js على Vercel  (/api/scan وكيل خفيف)
  ↓  SCAN_API_URL
Cloudflare Worker  (dir3-scan-api)
  ├─ تحليل بنية الرابط والنطاق (tldts)
  ├─ مطابقة دليل النطاقات الرسمية
  ├─ كشف انتحال العلامات وPunycode و@
  └─ URLhaus مفعّل + Google Safe Browsing اختياري
```

- الموقع كامل (الصفحات، الدروس، مسار الإنقاذ) على **Vercel**.
- الـWorker يحتوي **فقط** على محرك الفحص في الخلفية، ولا يقدّم صفحات الموقع.
- مسار `/api/scan` في Vercel يمرّر الطلب إلى الـWorker. إذا تعذّر الوصول إليه، يعمل المحرك محليًا كخطة بديلة حتى لا تتعطل التجربة.
- لا يُفتح الرابط المفحوص ولا يُحفظ كاملًا. تُعاد بصمة SHA-256 فقط، وسجل الفحوصات يبقى في `localStorage`.

## التشغيل المحلي

```bash
npm install
npm run dev
```

يعمل الفحص محليًا حتى بدون Worker. لتجربة الوكيل مع الـWorker:

```bash
# .env.local
SCAN_API_URL=https://dir3-scan-api.hackxxdhiaahh.workers.dev
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

لتشغيل الـWorker محليًا:

```bash
npm run dev:scan
# ثم ضع SCAN_API_URL=http://localhost:8787
```

## متغيرات البيئة

| المتغير | مكانه | الوصف |
|---|---|---|
| `SCAN_API_URL` | Vercel | رابط Cloudflare Worker للفحص |
| `NEXT_PUBLIC_SITE_URL` | Vercel | رابط الموقع النهائي (metadata / sitemap) |
| `URLHAUS_AUTH_KEY` | Worker secret | **مضبوط** لتفعيل URLhaus — لا يوضع في Vercel أو الكود |
| `SAFE_BROWSING_API_KEY` | Worker secret | اختياري، غير مضبوط حاليًا |
| `URLHAUS_DISABLED` | Worker var | `1` لتعطيل URLhaus |
| `ALLOWED_ORIGIN` | Worker var | أصل الموقع المسموح له بـCORS |

أسرار الـWorker:

```bash
npx wrangler secret put URLHAUS_AUTH_KEY --config scan-worker/wrangler.jsonc
npx wrangler secret put SAFE_BROWSING_API_KEY --config scan-worker/wrangler.jsonc
```

> **أمان:** مفتاح URLhaus مكانه الوحيد هو Cloudflare Worker secret. لا تضعه في
> `.env` أو المستودع أو متغيرات Vercel. المسار البديل في Vercel لا يملك المفتاح،
> لذلك يظهر URLhaus «غير مفعّل» فقط عند تعذّر الـWorker.

## النشر

المستودع مرتبط بمشروع Vercel، فأي دفع إلى `main` ينشر الموقع تلقائيًا.

**الموقع (Vercel):**

```bash
git push origin main   # نشر تلقائي عبر GitHub
# أو يدويًا:
vercel --prod
```

**الـWorker (Cloudflare):**

```bash
npm run deploy:scan
```

> **مهم:** محرك الفحص مشترك بين الموقع والـWorker. أي تعديل في `src/lib/scan/` يجب أن يُنشر للطرفين:
>
> ```bash
> git push origin main   # الموقع
> npm run deploy:scan    # الـWorker
> ```

## البنية

```
src/app/            صفحات Next.js (App Router)
src/app/api/scan/   وكيل الفحص → Cloudflare Worker
src/components/     واجهة المستخدم (RTL)
src/lib/scan/       محرك الفحص المشترك
src/lib/lessons.ts  الدروس الثلاثة
scan-worker/        Cloudflare Worker المستقل
public/             PWA manifest والأيقونات
```

## الحدود

- لا تسجيل ولا قاعدة بيانات في هذه النسخة (MVP).
- لا يوجد rate limiting مخصص بعد؛ يعتمد الـWorker على حماية Cloudflare الأساسية.
- URLhaus مفعّل في الـWorker عبر secret؛ Google Safe Browsing اختياري وغير مفعّل حاليًا.
- المسار البديل في Vercel لا يملك مفتاح URLhaus؛ عند تعذّر الـWorker تظهر النتيجة بثقة أقل.
- النتيجة استرشادية، ولا نضمن أن أي رابط آمن بنسبة 100%.
- لا نفحص العناوين المحلية أو الخاصة (حماية من SSRF).
- دِرع مبادرة تعليمية مستقلة وليست جهة حكومية.

## الترخيص

© 2026 دِرع. جميع الحقوق محفوظة.
