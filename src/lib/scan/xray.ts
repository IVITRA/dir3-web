import { getDomain } from "tldts";
import { pick, type Lang } from "../i18n";
import type { ScanResponse } from "./types";

export type XRayTone = "safe" | "warn" | "danger" | "neutral";

export type XRaySegmentKind =
  | "scheme"
  | "userinfo"
  | "subdomain"
  | "domain"
  | "port"
  | "path"
  | "query"
  | "fragment";

export interface XRaySegment {
  id: XRaySegmentKind;
  kind: XRaySegmentKind;
  text: string;
  fullText: string;
  label: string;
  explanation: string;
  tone: XRayTone;
}

export interface XRayHop {
  host: string;
  scheme: string;
  status?: number;
  crossDomain: boolean;
  final: boolean;
}

export interface XRayModel {
  segments: XRaySegment[];
  hops: XRayHop[];
  shortened: boolean;
  destinationHost?: string;
}

const SHORTENERS = new Set([
  "adf.ly",
  "amzn.eu",
  "amzn.to",
  "apple.co",
  "bit.do",
  "bit.ly",
  "buff.ly",
  "clck.ru",
  "cutt.ly",
  "dlvr.it",
  "fb.me",
  "flip.it",
  "forms.gle",
  "g.co",
  "goo.gl",
  "ift.tt",
  "is.gd",
  "kutt.it",
  "lnkd.in",
  "ow.ly",
  "qr.ae",
  "rb.gy",
  "rebrand.ly",
  "s.id",
  "shorte.st",
  "shorturl.at",
  "spoti.fi",
  "surl.li",
  "t.co",
  "t.ly",
  "tiny.cc",
  "tinyurl.com",
  "tmblr.co",
  "tr.im",
  "trib.al",
  "u.to",
  "v.gd",
  "vzt.link",
  "wp.me",
  "x.co",
  "youtu.be",
  "zpr.io",
]);

const CREDENTIAL_PATH =
  /(?:^|[/._-])(login|signin|sign-in|verify|verification|account|secure|update|password|passwd|wallet|recover|recovery|unlock|confirm|payment|billing|bank|otp|auth)(?:[/._-]|$)/i;

const REDIRECT_PARAM =
  /^(url|uri|redirect|redirect_uri|redirect_url|next|continue|return|returnurl|return_url|goto|target|dest|destination|callback|r)$/i;

const SENSITIVE_PARAM =
  /^(token|access_token|id_token|key|api_key|apikey|password|pass|pwd|secret|session|sessionid|auth|code|otp|email|user|login|card|cvv|iban)$/i;

function clip(value: string, max = 180): string {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function cleanHost(hostname: string): string {
  return hostname.toLowerCase().replace(/\.$/, "");
}

function isIpHost(host: string): boolean {
  const value = host.replace(/^\[|\]$/g, "");
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(value) || value.includes(":");
}

function isShortener(host: string): boolean {
  for (const shortener of SHORTENERS) {
    if (host === shortener || host.endsWith(`.${shortener}`)) return true;
  }
  return false;
}

function parseUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (!["http:", "https:"].includes(parsed.protocol)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function resolveOwner(host: string, result: ScanResponse): string {
  const candidates = [result.domain, result.details.finalDomain].filter(
    (value): value is string => Boolean(value),
  );

  for (const candidate of candidates) {
    const clean = cleanHost(candidate);
    if (host === clean || host.endsWith(`.${clean}`)) return clean;
  }

  return getDomain(host, { allowPrivateDomains: true }) ?? host;
}

function ageLabel(days: number, lang: Lang): string {
  if (days < 1) return pick(lang, "moins d'un jour", "أقل من يوم");
  if (days < 30) return pick(lang, `${days} j`, `${days} يومًا`);
  if (days < 365) {
    const months = Math.round(days / 30);
    return pick(lang, `${months} mois`, `${months} شهرًا`);
  }
  const years = Math.floor(days / 365);
  return pick(
    lang,
    `${years} ${years > 1 ? "ans" : "an"}`,
    `${years} سنة`,
  );
}

function maskQuery(search: string): string {
  if (!search) return "";

  const masked = search
    .slice(1)
    .split("&")
    .map((part) => {
      const equals = part.indexOf("=");
      if (equals < 0) return part;

      const key = part.slice(0, equals);
      return SENSITIVE_PARAM.test(safeDecode(key))
        ? `${key}=•••`
        : part;
    })
    .join("&");

  return `?${masked}`;
}

function buildHops(parsed: URL, result: ScanResponse): XRayHop[] {
  const hops: XRayHop[] = [];

  const push = (value: URL | string, status?: number) => {
    const hopUrl = typeof value === "string" ? parseUrl(value) : value;
    if (!hopUrl) return;

    const host = cleanHost(hopUrl.hostname);
    if (!host) return;

    const scheme = hopUrl.protocol.replace(":", "");
    const last = hops[hops.length - 1];
    if (last && last.host === host && last.scheme === scheme) return;

    hops.push({
      host,
      scheme,
      status,
      crossDomain: last
        ? resolveOwner(last.host, result) !== resolveOwner(host, result)
        : false,
      final: false,
    });
  };

  push(parsed);
  for (const hop of result.details.redirects) {
    push(hop.to, hop.status);
  }
  if (result.details.finalUrl) {
    push(result.details.finalUrl);
  }

  hops.forEach((hop, index) => {
    hop.final = index === hops.length - 1;
  });

  return hops;
}

export function buildXRay(
  rawUrl: string,
  result: ScanResponse,
  lang: Lang,
): XRayModel | null {
  const parsed =
    parseUrl(rawUrl) ??
    parseUrl(result.details.finalUrl ?? "") ??
    parseUrl(`https://${result.domain}`);

  if (!parsed) return null;

  const host = cleanHost(parsed.hostname);
  if (!host) return null;

  const ip = isIpHost(host);
  const owner = resolveOwner(host, result);
  const subdomain =
    !ip && host !== owner && host.endsWith(`.${owner}`)
      ? host.slice(0, -(owner.length + 1))
      : "";

  const codes = new Set(result.reasons.map((reason) => reason.code));
  const has = (prefix: string) =>
    [...codes].some((code) => code.startsWith(prefix));

  const threatSource = has("threat_");
  const threat = threatSource || result.verdict === "high_risk";
  const unicodeTrick =
    has("unicode_") ||
    has("bidi_control") ||
    has("mixed_script") ||
    has("zero_width");
  const brandMismatch = has("brand_") || has("combo_brand");
  const nested =
    has("nested_domain") ||
    has("combo_nested_credentials") ||
    has("combo_nested_sensitive");
  const embeddedPath = has("embedded_domain_path");
  const riskyVerdict =
    result.verdict === "suspicious" || result.verdict === "high_risk";
  const unknown = result.verdict === "unknown";
  const ageDays = result.details.domainAgeDays;
  const young = ageDays !== undefined && ageDays < 90;
  const veryYoung = ageDays !== undefined && ageDays < 30;
  const http = parsed.protocol === "http:";
  const finalHttp = result.details.finalUrl?.startsWith("http:") ?? false;
  const tlsError = Boolean(result.details.tlsError);
  const shortened = isShortener(host);
  const hops = buildHops(parsed, result);
  const destinationHost =
    hops.length > 1 ? hops[hops.length - 1]?.host : undefined;
  const ownerChanged = hops.some((hop) => hop.crossDomain);

  const segments: XRaySegment[] = [];

  const schemeTone: XRayTone =
    http || finalHttp || tlsError
      ? "warn"
      : riskyVerdict || unknown
        ? "neutral"
        : "safe";
  let schemeExplanation = http
    ? pick(
        lang,
        "La connexion n'est pas chiffrée : un attaquant sur le réseau peut lire ou modifier ce que vous envoyez.",
        "الاتصال غير مشفّر: يمكن لشخص على الشبكة قراءة ما ترسله أو تعديله.",
      )
    : pick(
        lang,
        "Le cadenas indique une connexion chiffrée. Il protège le transport, mais ne prouve pas que le site est honnête.",
        "القفل يعني أن الاتصال مشفّر. يحمي النقل فقط، ولا يعني أن الموقع صادق.",
      );

  if (tlsError) {
    schemeExplanation += pick(
      lang,
      " Un problème de certificat a été détecté.",
      " وُجدت مشكلة في الشهادة.",
    );
  }
  if (finalHttp && !http) {
    schemeExplanation += pick(
      lang,
      " La destination finale n'est pas chiffrée.",
      " الوجهة النهائية غير مشفّرة.",
    );
  }
  segments.push({
    id: "scheme",
    kind: "scheme",
    text: `${parsed.protocol}//`,
    fullText: `${parsed.protocol}//`,
    label: pick(lang, "Chiffrement", "التشفير"),
    explanation: schemeExplanation,
    tone: schemeTone,
  });

  if (parsed.username || parsed.password) {
    const user = parsed.username ? clip(parsed.username, 40) : "";
    const userinfo = `${user}${parsed.password ? ":•••" : ""}@`;

    segments.push({
      id: "userinfo",
      kind: "userinfo",
      text: userinfo,
      fullText: userinfo,
      label: pick(lang, "Identifiants", "بيانات الدخول"),
      explanation: pick(
        lang,
        "Tout ce qui précède le @ n'est pas le domaine. Le vrai propriétaire est le domaine qui suit le @.",
        "كل ما قبل @ ليس النطاق. المالك الحقيقي هو النطاق الذي يلي @.",
      ),
      tone: "danger",
    });
  }

  if (subdomain) {
    const subdomainText = `${subdomain}.`;
    const nestedLike = subdomain.includes(".");
    const tone: XRayTone = nested
      ? "danger"
      : nestedLike || unicodeTrick
        ? "warn"
        : "neutral";

    let explanation: string;
    if (nested) {
      explanation = pick(
        lang,
        "Ce sous-domaine imite un domaine connu pour vous tromper. Le vrai propriétaire est le domaine qui suit, pas celui affiché ici.",
        "هذا النطاق الفرعي ينتحل اسم نطاق معروف لإخداعك. المالك الحقيقي هو النطاق الذي يليه، وليس ما يظهر هنا.",
      );
    } else if (nestedLike || unicodeTrick) {
      explanation = pick(
        lang,
        "Ce sous-domaine est inhabituel. Un sous-domaine peut être créé librement par le propriétaire du domaine principal.",
        "هذا النطاق الفرعي غير معتاد. يمكن لمالك النطاق الأساسي إنشاء نطاقات فرعية بحرية.",
      );
    } else {
      explanation = pick(
        lang,
        "Sous-domaine technique courant. Il ne change pas le propriétaire réel du site.",
        "نطاق فرعي تقني شائع، ولا يغيّر المالك الحقيقي للموقع.",
      );
    }

    segments.push({
      id: "subdomain",
      kind: "subdomain",
      text: clip(subdomainText, 90),
      fullText: subdomainText,
      label: pick(lang, "Sous-domaine", "نطاق فرعي"),
      explanation,
      tone,
    });
  }

  let domainExplanation: string;
  if (ip) {
    domainExplanation = pick(
      lang,
      "Le lien utilise une adresse IP au lieu d'un nom de domaine. Les sites officiels utilisent presque toujours un nom.",
      "الرابط يستخدم عنوان IP بدل اسم نطاق. المواقع الرسمية تستخدم اسمًا غالبًا.",
    );
  } else if (shortened) {
    domainExplanation = destinationHost
      ? pick(
          lang,
          "Ce domaine appartient au service de raccourcissement. La destination réelle est affichée dans la chaîne de redirections ci-dessus.",
          "هذا النطاق يخص خدمة اختصار الروابط. الوجهة الحقيقية تظهر في مسار التحويلات أعلاه.",
        )
      : pick(
          lang,
          "Ce domaine appartient au service de raccourcissement. La destination réelle n'a pas pu être déterminée : ouvrez ce lien avec prudence.",
          "هذا النطاق يخص خدمة اختصار الروابط. تعذّر تحديد الوجهة الحقيقية: افتح هذا الرابط بحذر.",
        );
  } else if (ownerChanged) {
    domainExplanation = pick(
      lang,
      "C'est le domaine du lien de départ. La destination finale est indiquée dans la chaîne de redirections ci-dessus.",
      "هذا نطاق الرابط الأول. الوجهة النهائية تظهر في مسار التحويلات أعلاه.",
    );
  } else {
    domainExplanation = pick(
      lang,
      "C'est le domaine enregistré : le vrai propriétaire du site. Vérifiez qu'il correspond exactement à l'organisme.",
      "هذا هو النطاق المسجّل: المالك الحقيقي للموقع. تأكد أنه يطابق الجهة بدقة.",
    );
  }

  if (!shortened && !ip && young && ageDays !== undefined) {
    domainExplanation += ` ${pick(
      lang,
      `Ce domaine a été créé il y a ${ageLabel(ageDays, lang)}.`,
      `أُنشئ هذا النطاق منذ ${ageLabel(ageDays, lang)}.`,
    )}`;
  }
  if (!shortened && brandMismatch) {
    domainExplanation += ` ${pick(
      lang,
      "Il ne correspond pas à l'identité affichée sur la page.",
      "لا يطابق الهوية المعلنة في الصفحة.",
    )}`;
  }
  if (!shortened && threatSource) {
    domainExplanation += ` ${pick(
      lang,
      "Une source de menace le signale comme dangereux.",
      "مصدر تهديد يصنّفه كخطر.",
    )}`;
  }
  if (unicodeTrick) {
    domainExplanation += ` ${pick(
      lang,
      "Le domaine contient des caractères invisibles ou directionnels qui peuvent tromper l'œil.",
      "يحتوي النطاق على محارف غير مرئية أو تحكم بالاتجاه قد تخدع العين.",
    )}`;
  }

  const domainTone: XRayTone = ip
    ? riskyVerdict
      ? "danger"
      : "warn"
    : threat || unicodeTrick || (veryYoung && riskyVerdict)
      ? "danger"
      : shortened ||
          ownerChanged ||
          riskyVerdict ||
          young ||
          brandMismatch ||
          unknown
        ? "warn"
        : "safe";

  const domainLabel = ip
    ? pick(lang, "Adresse IP", "عنوان IP")
    : shortened
      ? pick(lang, "Raccourcisseur", "مختصر الرابط")
      : ownerChanged
        ? pick(lang, "Domaine de départ", "نطاق البداية")
        : pick(lang, "Propriétaire réel", "المالك الحقيقي");

  segments.push({
    id: "domain",
    kind: "domain",
    text: clip(owner, 120),
    fullText: owner,
    label: domainLabel,
    explanation: domainExplanation,
    tone: domainTone,
  });

  if (parsed.port) {
    const standard =
      (parsed.protocol === "http:" && parsed.port === "80") ||
      (parsed.protocol === "https:" && parsed.port === "443");

    segments.push({
      id: "port",
      kind: "port",
      text: `:${parsed.port}`,
      fullText: `:${parsed.port}`,
      label: pick(lang, "Port", "المنفذ"),
      explanation: standard
        ? pick(
            lang,
            "Port standard pour ce protocole.",
            "منفذ قياسي لهذا البروتوكول.",
          )
        : pick(
            lang,
            "Port non standard. Les sites légitimes utilisent généralement 80 ou 443 ; un autre port peut contourner des filtres.",
            "منفذ غير قياسي. المواقع الشرعية تستخدم عادة 80 أو 443؛ المنفذ الآخر قد يتجاوز الفلاتر.",
          ),
      tone: standard ? "neutral" : "warn",
    });
  }

  if (parsed.pathname && parsed.pathname !== "/") {
    const credentialPath = CREDENTIAL_PATH.test(parsed.pathname);
    const tone: XRayTone = embeddedPath
      ? "danger"
      : credentialPath
        ? "warn"
        : "neutral";

    let explanation: string;
    if (embeddedPath) {
      explanation = pick(
        lang,
        "Le chemin contient un autre domaine pour faire croire que vous êtes sur un site officiel.",
        "المسار يحتوي نطاقًا آخر ليجعلك تعتقد أنك في موقع رسمي.",
      );
    } else if (credentialPath) {
      explanation = pick(
        lang,
        "Ce chemin imite une page de connexion ou de vérification. Le chemin est choisi par le site et ne prouve pas son identité.",
        "هذا المسار يحاكي صفحة دخول أو تحقق. المسار يختاره الموقع ولا يثبت هويته.",
      );
    } else {
      explanation = pick(
        lang,
        "Le chemin indique la page demandée. Il est choisi par le propriétaire du site et peut imiter une page officielle.",
        "المسار يحدد الصفحة المطلوبة. يختاره مالك الموقع وقد يحاكي صفحة رسمية.",
      );
    }

    segments.push({
      id: "path",
      kind: "path",
      text: clip(parsed.pathname, 180),
      fullText: parsed.pathname,
      label: pick(lang, "Chemin", "المسار"),
      explanation,
      tone,
    });
  }

  if (parsed.search) {
    const keys = [...parsed.searchParams.keys()];
    const redirectParam = keys.some((key) => REDIRECT_PARAM.test(key));
    const sensitiveParam = keys.some((key) => SENSITIVE_PARAM.test(key));
    const masked = maskQuery(parsed.search);
    const tone: XRayTone = redirectParam
      ? "danger"
      : sensitiveParam
        ? "warn"
        : "neutral";

    let explanation: string;
    if (redirectParam) {
      explanation = pick(
        lang,
        "Les paramètres contiennent une destination ou une redirection. Le lien peut vous envoyer ailleurs après l'ouverture.",
        "المعاملات تحتوي وجهة أو تحويلًا. قد ينقلك الرابط إلى مكان آخر بعد فتحه.",
      );
    } else if (sensitiveParam) {
      explanation = pick(
        lang,
        "Les paramètres contiennent des données sensibles. Évitez de partager ce lien.",
        "المعاملات تحتوي بيانات حساسة. تجنّب مشاركة هذا الرابط.",
      );
    } else {
      explanation = pick(
        lang,
        "Les paramètres après ? peuvent transporter des données ou une destination cachée.",
        "المعاملات بعد ? قد تنقل بيانات أو وجهة مخفية.",
      );
    }

    segments.push({
      id: "query",
      kind: "query",
      text: clip(masked, 180),
      fullText: masked,
      label: pick(lang, "Paramètres", "المعاملات"),
      explanation,
      tone,
    });
  }

  if (parsed.hash) {
    segments.push({
      id: "fragment",
      kind: "fragment",
      text: clip(parsed.hash, 120),
      fullText: parsed.hash,
      label: pick(lang, "Ancre", "الجزء بعد #"),
      explanation: pick(
        lang,
        "La partie après # reste souvent dans le navigateur ; elle n'a pas été envoyée au serveur lors de l'analyse.",
        "الجزء بعد # يبقى غالبًا في المتصفح، ولم يُرسل إلى الخادم أثناء الفحص.",
      ),
      tone: "neutral",
    });
  }

  return {
    segments,
    hops,
    shortened,
    destinationHost,
  };
}
