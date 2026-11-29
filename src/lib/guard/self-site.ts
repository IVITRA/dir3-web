import { normalizeForMatch } from "./heuristics";

/**
 * لقطات موقع دِرع نفسه أو تنبيهه الأحمر ليست محتوى خارجيًا يستحق التحليل.
 *
 * لا نعتمد على عبارات الصفحة العادية مثل «شارك شاشتك» أو «المراقبة
 * المباشرة»، لأن واجهة دِرع قد تكون ظاهرة على الشاشة بجانب نافذة أخرى.
 * الاعتماد عليها كان يجعل كل لقطة تُتجاهل لمجرد أن صفحة دِرع مرئية.
 *
 * نعتمد فقط على إشارتين قويتين:
 *  - نطاق دِرع نفسه (عند مشاركة الشاشة كاملة مع شريط العنوان).
 *  - عبارات نافذة التنبيه الحمراء، التي لا تظهر إلا بعد رصد خطر.
 */

const OWN_HOSTS = [
  "dir3-web.vercel.app",
  "dir3-web-ivitras-projects.vercel.app",
  "dir3-web-git-main-ivitras-projects.vercel.app",
  "dir3.vercel.app",
  "localhost:3000",
  "127.0.0.1:3000",
];

/** عبارات لا تظهر إلا في نافذة التنبيه الحمراء الخاصة بدِرع. */
const OVERLAY_MARKERS = [
  "توقف! رصدنا احتمال احتيال",
  "لماذا نحذّرك؟",
  "ماذا تفعل الآن؟",
  "اللقطة المرصودة",
  "متابعة المراقبة",
  "كتم 5 دقائق",
  "Stop ! Risque d'arnaque détecté",
  "Pourquoi cette alerte ?",
  "Que faire maintenant ?",
  "Capture détectée",
  "Continuer la surveillance",
  "Muet 5 min",
];

export type OwnSiteReason = "host" | "overlay";

function compact(value: string): string {
  // نحذف المسافات وعلامات الترقيم لأن OCR يغيّرها كثيرًا،
  // فتبقى الحروف والأرقام وحدها هي ما نطابقه.
  return normalizeForMatch(value).replace(/[^\p{L}\p{N}]+/gu, "");
}

/**
 * يعيد سبب اعتبار النص من موقع دِرع، أو null إن كان نصًا خارجيًا.
 * نفحص التنبيه أولًا لأنه أقوى من مجرد ظهور النطاق.
 */
export function detectOwnSite(raw: string): OwnSiteReason | null {
  const text = normalizeForMatch(raw);
  if (!text) return null;

  const compactText = compact(text);

  const overlayHits = OVERLAY_MARKERS.filter((marker) =>
    compactText.includes(compact(marker)),
  ).length;

  if (overlayHits >= 2) return "overlay";

  const hasOwnHost =
    OWN_HOSTS.some(
      (host) => text.includes(host) || compactText.includes(compact(host)),
    ) || /dir3web[a-z0-9]*vercelapp/.test(compactText);

  return hasOwnHost ? "host" : null;
}

/** للتوافق مع أي استدعاء قديم. */
export function isOwnSiteText(raw: string): boolean {
  return detectOwnSite(raw) !== null;
}
