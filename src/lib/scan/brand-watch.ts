import { getDomain } from "tldts";
import { findNestedDomain, isIpLiteral, leetNormalize, normalizeBrand } from "./net";
import { COMPOUND_WORDS } from "./compound-words";

export type BrandLookalikeKind = "typosquat" | "compound" | "subdomain";

export interface BrandLookalike {
  brand: string;
  official: string;
  kind: BrandLookalikeKind;
}

/**
 * علامات عالية القيمة فقط، مع نطاقاتها الرسمية.
 *
 * هذه ليست قائمة حجب: لا نرفع الخطر لأن النطاق «في القائمة»، بل لأن اسمه
 * يشبه علامة معروفة دون أن يكون نطاقها الرسمي. القائمة مرجع صغير قابل
 * للتحديث، والفحص الحي يبقى المصدر الأساسي للحكم.
 */
const BRANDS: Array<{ name: string; official: string[] }> = [
  {
    name: "Facebook",
    official: ["facebook.com", "fb.com", "facebook.net", "facebookmail.com"],
  },
  { name: "Instagram", official: ["instagram.com"] },
  { name: "WhatsApp", official: ["whatsapp.com", "wa.me"] },
  { name: "Messenger", official: ["messenger.com"] },
  {
    name: "Google",
    official: [
      "google.com",
      "google.co.uk",
      "google.de",
      "google.fr",
      "google.es",
      "google.it",
      "google.ca",
      "google.com.au",
      "google.co.jp",
      "google.com.br",
      "google.co.in",
      "google.ae",
      "google.com.sa",
      "google.com.eg",
      "googlemail.com",
    ],
  },
  { name: "Gmail", official: ["gmail.com", "googlemail.com"] },
  { name: "YouTube", official: ["youtube.com", "youtu.be"] },
  { name: "Android", official: ["android.com"] },
  { name: "Apple", official: ["apple.com"] },
  { name: "iCloud", official: ["icloud.com"] },
  {
    name: "Microsoft",
    official: [
      "microsoft.com",
      "live.com",
      "outlook.com",
      "office.com",
      "microsoftonline.com",
      "azure.com",
      "xbox.com",
    ],
  },
  { name: "Outlook", official: ["outlook.com"] },
  {
    name: "Amazon",
    official: [
      "amazon.com",
      "amazon.sa",
      "amazon.ae",
      "amazon.co.uk",
      "amazon.de",
      "amazon.fr",
      "amazon.es",
      "amazon.it",
      "amazon.ca",
      "amazon.com.au",
      "amazon.in",
      "amazon.co.jp",
    ],
  },
  { name: "Netflix", official: ["netflix.com"] },
  { name: "PayPal", official: ["paypal.com", "paypal.me"] },
  { name: "Binance", official: ["binance.com"] },
  { name: "Coinbase", official: ["coinbase.com"] },
  { name: "Telegram", official: ["telegram.org", "t.me"] },
  { name: "TikTok", official: ["tiktok.com"] },
  { name: "Snapchat", official: ["snapchat.com"] },
  { name: "LinkedIn", official: ["linkedin.com"] },
  { name: "Dropbox", official: ["dropbox.com"] },
  { name: "Roblox", official: ["roblox.com"] },
  { name: "PlayStation", official: ["playstation.com"] },
  { name: "Nintendo", official: ["nintendo.com"] },
  { name: "DHL", official: ["dhl.com"] },
  { name: "FedEx", official: ["fedex.com"] },
  { name: "Aramex", official: ["aramex.com"] },
  { name: "Mastercard", official: ["mastercard.com"] },
  { name: "Twitter", official: ["twitter.com", "x.com"] },
  { name: "Reddit", official: ["reddit.com"] },
  { name: "Pinterest", official: ["pinterest.com"] },
  { name: "Twitch", official: ["twitch.tv"] },
  { name: "Discord", official: ["discord.com", "discord.gg"] },
  { name: "Spotify", official: ["spotify.com"] },
  { name: "Adobe", official: ["adobe.com"] },
  { name: "eBay", official: ["ebay.com"] },
  { name: "Alibaba", official: ["alibaba.com"] },
  { name: "AliExpress", official: ["aliexpress.com"] },
  { name: "Airbnb", official: ["airbnb.com"] },
  { name: "Stripe", official: ["stripe.com"] },
  { name: "Shopify", official: ["shopify.com"] },
  { name: "Temu", official: ["temu.com"] },
  { name: "Shein", official: ["shein.com"] },
  { name: "STC", official: ["stc.com.sa", "stcpay.com.sa"] },
  { name: "Mobily", official: ["mobily.com.sa"] },
  { name: "Zain", official: ["zain.com"] },
  { name: "Al Rajhi Bank", official: ["alrajhibank.com.sa"] },
  { name: "Alinma Bank", official: ["alinma.com"] },
  { name: "Riyad Bank", official: ["riyadbank.com"] },
  { name: "AlAhli Bank", official: ["alahli.com", "snb.com"] },
  { name: "Bank Albilad", official: ["bankalbilad.com"] },
  { name: "SAB Bank", official: ["sab.com"] },
  { name: "Sadad", official: ["sadad.com"] },
  { name: "Noon", official: ["noon.com"] },
  { name: "Careem", official: ["careem.com"] },
  { name: "Uber", official: ["uber.com"] },
];

const OFFICIAL_DOMAINS = new Set(BRANDS.flatMap((brand) => brand.official));

function isRepeatedInsertion(longer: string, shorter: string): boolean {
  if (longer.length !== shorter.length + 1) return false;

  for (let index = 1; index < longer.length; index += 1) {
    if (
      longer[index] === longer[index - 1] &&
      longer.slice(0, index) + longer.slice(index + 1) === shorter
    ) {
      return true;
    }
  }

  return false;
}

/**
 * نمط "facboook": حرف محذوف + حرف مكرر في الموضع نفسه.
 * مسافة ليفنشتاين هنا = 2، لذا لا تكفي المقارنة البسيطة.
 */
function isDeletionPlusRepeatedInsertion(label: string, brand: string): boolean {
  if (label.length !== brand.length) return false;

  for (let index = 0; index < brand.length; index += 1) {
    // الحرف المحذوف يجب ألا يكون مكررًا أصلًا في العلامة، وإلا التبس
    // النمط بكلمات حقيقية مثل goggle مقابل google.
    const repeated =
      brand[index - 1] === brand[index] || brand[index + 1] === brand[index];
    if (repeated) continue;

    const shortened = brand.slice(0, index) + brand.slice(index + 1);
    if (isRepeatedInsertion(label, shortened)) return true;
  }

  return false;
}

function isSingleDeletion(label: string, brand: string): boolean {
  if (brand.length !== label.length + 1) return false;

  for (let index = 0; index < brand.length; index += 1) {
    if (brand.slice(0, index) + brand.slice(index + 1) === label) return true;
  }

  return false;
}

function isAdjacentTransposition(label: string, brand: string): boolean {
  if (label.length !== brand.length) return false;

  for (let index = 0; index < label.length - 1; index += 1) {
    const swapped =
      label.slice(0, index) +
      label[index + 1] +
      label[index] +
      label.slice(index + 2);

    if (swapped === brand) return true;
  }

  return false;
}

function matchesTypo(label: string, brand: string): boolean {
  if (label.length < 4 || label === brand) return false;

  return (
    isRepeatedInsertion(label, brand) ||
    isDeletionPlusRepeatedInsertion(label, brand) ||
    isSingleDeletion(label, brand) ||
    isAdjacentTransposition(label, brand)
  );
}

/**
 * يكتشف اسم نطاق يوحي بعلامة تجارية معروفة دون أن يكون نطاقها الرسمي.
 * يعمل من اسم النطاق وحده، حتى لو كانت الصفحة معطّلة أو معروضة للبيع
 * أو لم نتمكن من فتحها.
 *
 * لا يعالج النطاقات المدسوسة (example.com.evil.xyz) لأن
 * findNestedDomain يتكفل بها بإشارة أقوى.
 */
export function detectBrandLookalike(host: string): BrandLookalike | null {
  const cleanHost = host.toLowerCase().replace(/\.$/, "");

  if (!cleanHost || isIpLiteral(cleanHost)) return null;
  if (findNestedDomain(cleanHost)) return null;

  const domain = getDomain(cleanHost) ?? cleanHost;
  if (!domain || OFFICIAL_DOMAINS.has(domain)) return null;

  const labels = cleanHost.split(".").filter(Boolean);
  if (labels.length < 2) return null;

  const domainLabelCount = domain.split(".").length;
  const sldIndex = Math.max(0, labels.length - domainLabelCount);
  const sld = labels[sldIndex] ?? "";
  const subLabels = labels.slice(0, sldIndex);

  for (const brand of BRANDS) {
    const brandNorm = normalizeBrand(brand.name);
    if (!brandNorm) continue;

    const result = (kind: BrandLookalikeKind): BrandLookalike => ({
      brand: brand.name,
      official: brand.official[0],
      kind,
    });

    for (const subLabel of subLabels) {
      if (
        normalizeBrand(subLabel) === brandNorm ||
        matchesTypo(leetNormalize(subLabel), brandNorm)
      ) {
        return result("subdomain");
      }
    }

    const sldNorm = normalizeBrand(sld);
    const sldLeet = leetNormalize(sld);

    if (sldNorm === brandNorm) {
      // face-book.com: العلامة نفسها مقسومة بشرطة.
      if (/[-_]/.test(sld)) return result("typosquat");
      // العلامة على امتداد آخر (facebook.co.uk) قد تكون نسخة قطرية رسمية؛
      // لا نرفع الخطر بمطابقة تامة وحدها.
      continue;
    }

    if (sldNorm.includes(brandNorm)) {
      const remainder = sldNorm.replace(brandNorm, "");
      if (COMPOUND_WORDS.has(remainder)) return result("compound");
    }

    if (sldLeet.includes(brandNorm)) {
      const remainder = sldLeet.replace(brandNorm, "");
      if (COMPOUND_WORDS.has(remainder)) return result("compound");
    }

    if (sldLeet === brandNorm || matchesTypo(sldLeet, brandNorm)) {
      return result("typosquat");
    }
  }

  return null;
}
