import { normalizeForMatch } from "./heuristics";

/**
 * لقطات موقع دِرع نفسه ليست محتوى خارجيًا يستحق التحليل.
 * عند مشاركة الشاشة كاملة قد تظهر صفحة دِرع أو تنبيهه الأحمر،
 * فيقرأ OCR نصوصًا أمنية من الموقع نفسه ويعيد التنبيه بلا سبب.
 * نتجاهل اللقطة إذا رأينا نطاق دِرع، أو اجتمعت فيها علامات واضحة
 * من واجهة الموقع. نطابق العلامات بعد حذف المسافات لأن OCR يدمج
 * الكلمات العربية أحيانًا.
 */

const OWN_HOSTS = [
  "dir3-web.vercel.app",
  "dir3-web-ivitras-projects.vercel.app",
  "dir3-web-git-main-ivitras-projects.vercel.app",
  "dir3.vercel.app",
  "localhost:3000",
  "127.0.0.1:3000",
];

/**
 * مجموعات علامات من أقسام مختلفة في واجهة دِرع.
 * نطلب ثلاث مجموعات مختلفة، لا ثلاث عبارات من القسم نفسه.
 */
const MARKER_GROUPS: string[][] = [
  [
    "شارك شاشتك",
    "دِرع يشاهد معك",
    "شارك نافذة أو شاشة كاملة",
  ],
  [
    "فحص محلي",
    "لا تُحفظ اللقطات",
    "لا اللقطات",
    "ميزة تجريبية",
    "قد تخطئ · راجع دائمًا",
  ],
  [
    "المراقبة المباشرة",
    "ملخص الجلسة",
    "آخر اللقطات",
    "الفاصل بين اللقطات",
    "الحساسية المحلية",
  ],
  [
    "حماية الشاشة | دِرع",
    "دِرع — الرئيسية",
    "افحص رابطًا",
    "DIR3",
  ],
];

/** عبارات لا تظهر إلا في نافذة التنبيه الحمراء الخاصة بدِرع. */
const OVERLAY_MARKERS = [
  "توقف! رصدنا احتمال احتيال",
  "لماذا نحذّرك؟",
  "ماذا تفعل الآن؟",
  "اللقطة المرصودة",
  "متابعة المراقبة",
  "كتم 5 دقائق",
];

function compact(value: string): string {
  // نحذف المسافات وعلامات الترقيم لأن OCR يغيّرها كثيرًا،
  // فتبقى الحروف والأرقام وحدها هي ما نطابقه.
  return normalizeForMatch(value).replace(/[^\p{L}\p{N}]+/gu, "");
}

export function isOwnSiteText(raw: string): boolean {
  const text = normalizeForMatch(raw);
  if (!text) return false;

  const compactText = compact(text);

  const hasOwnHost =
    OWN_HOSTS.some(
      (host) => text.includes(host) || compactText.includes(compact(host)),
    ) || /dir3web[a-z0-9]*vercelapp/.test(compactText);

  if (hasOwnHost) return true;

  const groups = MARKER_GROUPS.filter((group) =>
    group.some((marker) => compactText.includes(compact(marker))),
  ).length;

  if (groups >= 3) return true;

  const overlayHits = OVERLAY_MARKERS.filter((marker) =>
    compactText.includes(compact(marker)),
  ).length;

  return overlayHits >= 2;
}
