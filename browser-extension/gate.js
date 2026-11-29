import {
  decisionFor,
  verdictLabel,
  confidenceLabel,
  hostOf,
  looksSensitiveUrl,
} from "./rules.js";

const I18N = {
  ar: {
    brand: "دِرع",
    docTitle: "دِرع — التحقق قبل الفتح",
    eyebrowScan: "فحص أمان",
    eyebrowBlocked: "تم الحظر",
    eyebrowUnknown: "تحقق غير مكتمل",
    eyebrowInfo: "حالة الفحص",
    scanTitle: "نتحقق من الرابط قبل فتحه…",
    scanSubtitle: "قد يستغرق الفحص بضع ثوانٍ. لا تُدخل أي بيانات حتى يكتمل.",
    scanProgress: (host) => `جارٍ فحص ${host}…`,
    scanSlow: "ما زال الفحص جاريًا… قد يستغرق بعض الوقت.",
    elapsed: (seconds) => `منذ ${seconds} ثانية`,
    openingTitle: "تم التحقق — جارٍ فتح الموقع…",
    openingSubtitle: "لحظات فقط.",
    blockedHighTitle: "تم حظر هذا الموقع",
    blockedSuspiciousTitle: "هذا الموقع مشبوه",
    blockedSubtitle: "لم نفتح الصفحة لأن دِرع وجد مؤشرات خطر.",
    blockedAdvice:
      "لا تدخل كلمة المرور أو بيانات البطاقة في هذا الموقع. ارجع إلى صفحة كنت تثق بها.",
    unknownTitle: "تعذّر التحقق من هذا الرابط",
    unknownSubtitle: "لم نتمكن من إكمال الفحص. يمكنك إعادة المحاولة.",
    unknownBlockedSubtitle:
      "لم نتمكن من إكمال الفحص، ولإعداداتك الحالية لن نفتح الرابط.",
    unknownAdvice: "إن لم تكن متأكدًا من الرابط، فأغلقه وارجع.",
    unknownBlockedAdvice:
      "غيّر إعداد «عند تعذّر الفحص» إلى «اسألني» أو «افتح» من الإعدادات إذا كنت تثق بالرابط.",
    expiredTitle: "انتهت صلاحية هذه الجلسة",
    expiredSubtitle: "أعد فتح الرابط من جديد ليبدأ الفحص.",
    emptyTitle: "لا يوجد رابط قيد الفحص",
    emptySubtitle: "افتح رابطًا من شريط العنوان أو من صفحة أخرى.",
    errorTitle: "حدث خطأ غير متوقع",
    errorSubtitle: "حاول مرة أخرى، أو ارجع إلى الصفحة السابقة.",
    errorNetwork: "تعذّر الاتصال بخادم دِرع. تحقق من اتصال الإنترنت.",
    errorTimeout: "استغرق الفحص وقتًا أطول من المتوقع. حاول مرة أخرى.",
    errorInvalid: "تعذّر فحص هذا الرابط لأنه غير صالح.",
    errorRateLimited: "طلبات كثيرة في وقت قصير. انتظر دقيقة ثم حاول مرة أخرى.",
    errorOpeningNote: "سيُفتح الرابط بعد لحظات حسب إعداد «عند تعذّر الفحص».",
    errorAskNote: "يمكنك إعادة المحاولة أو المتابعة على مسؤوليتك.",
    invalidTitle: "رابط غير صالح",
    invalidSubtitle: "تعذّر فحص هذا الرابط لأنه غير صالح أو طويل جدًا.",
    reasonsTitle: "أهم المؤشرات",
    score: (value) => `النتيجة ${value}/100`,
    back: "العودة",
    close: "إغلاق التبويب",
    retry: "إعادة المحاولة",
    continue: "المتابعة على مسؤوليتي",
    continueBlocked: "المتابعة على مسؤوليتي",
    trustDomain: "السماح لهذا الموقع دائمًا",
    sensitiveNote: "فحصنا النطاق فقط حتى لا نستهلك رابطًا لاستخدام لمرة واحدة.",
    cachedNote: "نتيجة محفوظة مؤقتًا من فحص حديث.",
    privacy:
      "دِرع لا يحفظ عنوان URL الكامل. تُحفظ الحالة مؤقتًا في جلسة المتصفح فقط.",
    footer: "حماية من التصيّد والاحتيال",
  },
  fr: {
    brand: "Bouclier",
    docTitle: "Bouclier — Vérification avant ouverture",
    eyebrowScan: "Contrôle de sécurité",
    eyebrowBlocked: "Site bloqué",
    eyebrowUnknown: "Vérification incomplète",
    eyebrowInfo: "État de la vérification",
    scanTitle: "Nous vérifions le lien avant de l'ouvrir…",
    scanSubtitle:
      "La vérification peut prendre quelques secondes. Ne saisissez aucune donnée avant la fin.",
    scanProgress: (host) => `Vérification de ${host}…`,
    scanSlow: "La vérification prend plus de temps que prévu…",
    elapsed: (seconds) => `Il y a ${seconds} s`,
    openingTitle: "Vérification terminée — ouverture du site…",
    openingSubtitle: "Un instant.",
    blockedHighTitle: "Ce site a été bloqué",
    blockedSuspiciousTitle: "Ce site est suspect",
    blockedSubtitle:
      "La page n'a pas été ouverte car Bouclier a détecté des signaux de risque.",
    blockedAdvice:
      "Ne saisissez pas votre mot de passe ni vos données bancaires sur ce site. Revenez à une page de confiance.",
    unknownTitle: "Impossible de vérifier ce lien",
    unknownSubtitle:
      "La vérification n'a pas pu aboutir. Vous pouvez réessayer.",
    unknownBlockedSubtitle:
      "La vérification n'a pas pu aboutir et vos réglages actuels empêchent l'ouverture du lien.",
    unknownAdvice: "Si vous n'êtes pas sûr du lien, fermez-le et revenez en arrière.",
    unknownBlockedAdvice:
      "Modifiez le réglage « En cas d'échec » vers « Me demander » ou « Ouvrir » dans les options si vous faites confiance à ce lien.",
    expiredTitle: "Cette session a expiré",
    expiredSubtitle: "Rouvrez le lien pour relancer la vérification.",
    emptyTitle: "Aucun lien à vérifier",
    emptySubtitle: "Ouvrez un lien depuis la barre d'adresse ou une autre page.",
    errorTitle: "Une erreur inattendue est survenue",
    errorSubtitle: "Réessayez ou revenez à la page précédente.",
    errorNetwork:
      "Impossible de joindre le serveur Bouclier. Vérifiez votre connexion Internet.",
    errorTimeout:
      "La vérification a pris plus de temps que prévu. Réessayez.",
    errorInvalid: "Ce lien n'a pas pu être vérifié car il est invalide.",
    errorRateLimited:
      "Trop de vérifications en peu de temps. Patientez une minute puis réessayez.",
    errorOpeningNote:
      "Le lien va s'ouvrir dans un instant selon le réglage « En cas d'échec ».",
    errorAskNote: "Vous pouvez réessayer ou continuer à vos risques.",
    invalidTitle: "Lien invalide",
    invalidSubtitle: "Ce lien n'a pas pu être vérifié car il est invalide ou trop long.",
    reasonsTitle: "Principaux signaux",
    score: (value) => `Score ${value}/100`,
    back: "Retour",
    close: "Fermer l'onglet",
    retry: "Réessayer",
    continue: "Continuer à mes risques",
    continueBlocked: "Continuer quand même (à mes risques)",
    trustDomain: "Toujours autoriser ce site",
    sensitiveNote:
      "Seul le domaine a été vérifié pour ne pas consommer un lien à usage unique.",
    cachedNote: "Résultat mis en cache à partir d'une vérification récente.",
    privacy:
      "Bouclier ne conserve pas l'URL complète. L'état est stocké temporairement dans la session du navigateur.",
    footer: "Protection contre l'hameçonnage et les arnaques",
  },
};

const els = {
  brandName: document.getElementById("brandName"),
  statusIcon: document.getElementById("statusIcon"),
  eyebrow: document.getElementById("eyebrow"),
  title: document.getElementById("title"),
  subtitle: document.getElementById("subtitle"),
  hostStrip: document.getElementById("hostStrip"),
  host: document.getElementById("host"),
  meta: document.getElementById("meta"),
  verdictChip: document.getElementById("verdictChip"),
  score: document.getElementById("score"),
  confidence: document.getElementById("confidence"),
  progress: document.getElementById("progress"),
  progressText: document.getElementById("progressText"),
  elapsed: document.getElementById("elapsed"),
  reasons: document.getElementById("reasons"),
  reasonsTitle: document.getElementById("reasonsTitle"),
  reasonsList: document.getElementById("reasonsList"),
  advice: document.getElementById("advice"),
  note: document.getElementById("note"),
  actions: document.getElementById("actions"),
  privacyNote: document.getElementById("privacyNote"),
  brandFooter: document.getElementById("brandFooter"),
  card: document.querySelector(".gate-card"),
};

const state = {
  lang: "fr",
  settings: {
    protectionEnabled: true,
    blockSuspicious: true,
    failMode: "ask",
  },
  pending: null,
  nonce: null,
  result: null,
  phase: "loading",
  cached: false,
  errorCode: null,
  errorMessage: "",
  scanSeq: 0,
  scanStartedAt: 0,
  elapsedTimer: null,
  openTimer: null,
};

function t(key, ...args) {
  const value = I18N.fr[key] ?? key;
  return typeof value === "function" ? value(...args) : value;
}

function uiMessage(value) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return "";
  if (state.lang === "fr" && /[\u0600-\u06FF]/.test(text)) return "";
  return text;
}

function show(element, visible) {
  if (element) element.hidden = !visible;
}

function setPhase(phase) {
  state.phase = phase;
  document.body.dataset.phase = phase;
}

function clearActions() {
  els.actions.replaceChildren();
}

function addAction(label, variant, handler) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `btn btn-${variant}`;
  button.textContent = label;
  button.addEventListener("click", () => {
    button.disabled = true;
    Promise.resolve(handler()).finally(() => {
      if (button.isConnected) button.disabled = false;
    });
  });
  els.actions.append(button);
}

function renderMeta(result) {
  if (!result) return;
  const verdict = result.verdict;
  els.verdictChip.textContent = verdictLabel(verdict, state.lang);
  els.verdictChip.className =
    "chip " +
    (verdict === "high_risk"
      ? "chip-high"
      : verdict === "suspicious"
        ? "chip-suspicious"
        : verdict === "no_indicators"
          ? "chip-safe"
          : "chip-unknown");
  els.score.textContent = t("score", result.score);
  els.score.hidden = verdict === "unknown";
  els.confidence.textContent = confidenceLabel(result.confidence, state.lang);
  els.confidence.hidden = !els.confidence.textContent;
  show(els.meta, true);
}

function renderReasons(result) {
  if (!result?.reasons?.length) return;
  els.reasonsTitle.textContent = t("reasonsTitle");
  els.reasonsList.replaceChildren();
  for (const reason of result.reasons) {
    const item = document.createElement("li");
    const dot = document.createElement("span");
    dot.className = "reason-dot";
    dot.dataset.severity = reason.severity || "info";
    const text = document.createElement("span");
    text.textContent = reason.text;
    item.append(dot, text);
    els.reasonsList.append(item);
  }
  show(els.reasons, true);
}

function renderNote(parts) {
  const values = parts.map(uiMessage).filter(Boolean);
  if (values.length === 0) return;
  els.note.textContent = values.join(" · ");
  show(els.note, true);
}

function render() {
  const phase = state.phase;
  document.body.dataset.phase = phase;
  document.title = t("docTitle");
  els.brandName.textContent = t("brand");
  els.privacyNote.textContent = t("privacy");
  els.brandFooter.textContent = t("footer");
  els.card.setAttribute("aria-busy", phase === "scanning" ? "true" : "false");

  show(els.progress, false);
  show(els.meta, false);
  show(els.reasons, false);
  show(els.advice, false);
  show(els.note, false);
  show(els.hostStrip, false);
  els.reasonsList.replaceChildren();
  clearActions();

  const host = state.pending ? hostOf(state.pending.url) : "";
  const showHost =
    Boolean(host) && !["empty", "expired", "loading"].includes(phase);
  if (showHost) {
    els.host.textContent = host;
    show(els.hostStrip, true);
  }

  const iconByPhase = {
    scanning: "…",
    opening: "✓",
    blocked: "!",
    unknown: "?",
    expired: "…",
    empty: "…",
    error: "!",
    invalid: "!",
    loading: "…",
  };
  els.statusIcon.textContent = iconByPhase[phase] ?? "…";

  els.eyebrow.textContent =
    phase === "blocked"
      ? t("eyebrowBlocked")
      : phase === "unknown"
        ? t("eyebrowUnknown")
        : ["scanning", "opening"].includes(phase)
          ? t("eyebrowScan")
          : t("eyebrowInfo");

  if (phase === "scanning") {
    els.title.textContent = t("scanTitle");
    els.subtitle.textContent = t("scanSubtitle");
    els.progressText.textContent = t("scanProgress", host || "…");
    show(els.progress, true);
    updateElapsed();
    if (state.pending && looksSensitiveUrl(state.pending.url)) {
      renderNote([t("sensitiveNote")]);
    }
    addAction(t("back"), "secondary", back);
    addAction(t("close"), "secondary", closeTab);
    return;
  }

  if (phase === "opening") {
    els.title.textContent = t("openingTitle");
    els.subtitle.textContent = t("openingSubtitle");
    return;
  }

  if (phase === "blocked") {
    const high = state.result?.verdict === "high_risk";
    els.title.textContent = high
      ? t("blockedHighTitle")
      : t("blockedSuspiciousTitle");
    els.subtitle.textContent = t("blockedSubtitle");
    renderMeta(state.result);
    renderReasons(state.result);
    els.advice.textContent = t("blockedAdvice");
    show(els.advice, true);
    renderNote([
      state.result?.sensitive || state.result?.scope === "origin"
        ? t("sensitiveNote")
        : "",
      state.cached ? t("cachedNote") : "",
    ]);
    addAction(t("back"), "primary", back);
    addAction(t("close"), "secondary", closeTab);
    addAction(t("continueBlocked"), "danger-ghost", () =>
      open({ allowBlocked: true }),
    );
    addAction(t("trustDomain"), "secondary btn-full", () =>
      open({ allowBlocked: true, trustDomain: true }),
    );
    return;
  }

  if (phase === "unknown") {
    els.title.textContent = t("unknownTitle");
    els.subtitle.textContent =
      state.settings.failMode === "block"
        ? t("unknownBlockedSubtitle")
        : t("unknownSubtitle");
    renderMeta(state.result);
    renderReasons(state.result);
    els.advice.textContent =
      state.settings.failMode === "block"
        ? t("unknownBlockedAdvice")
        : t("unknownAdvice");
    show(els.advice, true);
    renderNote([
      state.result?.sensitive || state.result?.scope === "origin"
        ? t("sensitiveNote")
        : "",
      state.cached ? t("cachedNote") : "",
    ]);
    addAction(t("retry"), "primary", () => scan(true));
    if (state.settings.failMode === "ask") {
      addAction(t("continue"), "danger-ghost", () =>
        open({ allowUnknown: true }),
      );
    }
    addAction(t("back"), "secondary", back);
    addAction(t("close"), "secondary", closeTab);
    return;
  }

  if (phase === "expired") {
    els.title.textContent = t("expiredTitle");
    els.subtitle.textContent = t("expiredSubtitle");
    addAction(t("back"), "primary", back);
    addAction(t("close"), "secondary", closeTab);
    return;
  }

  if (phase === "empty") {
    els.title.textContent = t("emptyTitle");
    els.subtitle.textContent = t("emptySubtitle");
    addAction(t("close"), "primary", closeTab);
    addAction(t("back"), "secondary", back);
    return;
  }

  if (phase === "invalid") {
    els.title.textContent = t("invalidTitle");
    els.subtitle.textContent = t("invalidSubtitle");
    addAction(t("back"), "primary", back);
    addAction(t("close"), "secondary", closeTab);
    return;
  }

  if (phase === "error") {
    els.title.textContent = t("errorTitle");
    els.subtitle.textContent =
      uiMessage(state.errorMessage) ||
      (state.errorCode === "timeout"
        ? t("errorTimeout")
        : state.errorCode === "network"
          ? t("errorNetwork")
          : state.errorCode === "rate_limited"
            ? t("errorRateLimited")
            : state.errorCode === "invalid_url"
              ? t("errorInvalid")
              : t("errorSubtitle"));
    if (state.pending && state.nonce) {
      addAction(t("retry"), "primary", () => scan(true));
      if (state.settings.failMode === "ask") {
        addAction(t("continue"), "danger-ghost", () =>
          open({ allowUnscanned: true }),
        );
      } else if (state.settings.failMode === "allow") {
        renderNote([t("errorOpeningNote")]);
      }
    }
    addAction(t("back"), "secondary", back);
    addAction(t("close"), "secondary", closeTab);
    return;
  }

  els.title.textContent = t("scanTitle");
  els.subtitle.textContent = t("scanSubtitle");
  show(els.progress, true);
}

function applyLang() {
  document.documentElement.lang = "fr";
  document.documentElement.dir = "ltr";
  render();
}

function startElapsed() {
  state.scanStartedAt = Date.now();
  updateElapsed();
  if (state.elapsedTimer) clearInterval(state.elapsedTimer);
  state.elapsedTimer = setInterval(updateElapsed, 1000);
}

function stopElapsed() {
  if (state.elapsedTimer) {
    clearInterval(state.elapsedTimer);
    state.elapsedTimer = null;
  }
}

function updateElapsed() {
  if (state.phase !== "scanning" || !state.scanStartedAt) return;
  const seconds = Math.max(
    0,
    Math.floor((Date.now() - state.scanStartedAt) / 1000),
  );
  els.elapsed.textContent = t("elapsed", seconds);
  if (seconds >= 12) {
    els.progressText.textContent = t("scanSlow");
  }
}

function send(message, timeoutMs = 32000) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error("timeout"));
    }, timeoutMs);

    try {
      chrome.runtime.sendMessage(message, (response) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    } catch (error) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(error);
    }
  });
}

function scheduleUnscannedOpen() {
  if (state.settings.failMode !== "allow") return;
  if (!state.pending || !state.nonce) return;
  if (state.openTimer) clearTimeout(state.openTimer);
  state.openTimer = setTimeout(() => {
    state.openTimer = null;
    void open({ allowUnscanned: true });
  }, 1200);
}

function failScan(code, message) {
  setPhase("error");
  state.errorCode = code || "scan";
  state.errorMessage = message || "";
  render();
  scheduleUnscannedOpen();
}

async function scan(force) {
  if (!state.pending || !state.nonce) {
    setPhase("expired");
    render();
    return;
  }

  if (state.openTimer) {
    clearTimeout(state.openTimer);
    state.openTimer = null;
  }

  const seq = ++state.scanSeq;
  stopElapsed();
  state.result = null;
  state.cached = false;
  state.errorCode = null;
  state.errorMessage = "";
  setPhase("scanning");
  render();
  startElapsed();

  let response;
  try {
    response = await send(
      {
        type: "gate_scan",
        lang: state.lang,
        nonce: state.nonce,
        force: Boolean(force),
      },
      31000,
    );
  } catch {
    if (seq !== state.scanSeq) return;
    stopElapsed();
    failScan("timeout", "");
    return;
  }

  if (seq !== state.scanSeq) return;
  stopElapsed();

  if (!response?.ok) {
    if (response?.code === "expired" || response?.code === "stale") {
      setPhase("expired");
      render();
      return;
    }
    if (response?.code === "invalid_url") {
      setPhase("invalid");
      render();
      return;
    }
    setPhase("error");
    state.errorCode = response?.code || "scan";
    state.errorMessage = response?.message || "";
    render();
    scheduleUnscannedOpen();
    return;
  }

  state.result = response.result;
  state.cached = Boolean(response.cached);

  const decision = decisionFor(state.result, state.settings);
  if (decision === "open") {
    setPhase("opening");
    render();
    state.openTimer = setTimeout(() => {
      state.openTimer = null;
      void open();
    }, 50);
    return;
  }

  if (decision === "block") {
    setPhase(state.result.verdict === "unknown" ? "unknown" : "blocked");
    render();
    return;
  }

  setPhase("unknown");
  render();
}

async function open({
  allowUnknown = false,
  allowUnscanned = false,
  allowBlocked = false,
  trustDomain = false,
} = {}) {
  if (!state.pending || !state.nonce) {
    setPhase("expired");
    render();
    return;
  }

  if (state.openTimer) {
    clearTimeout(state.openTimer);
    state.openTimer = null;
  }

  let response;
  try {
    response = await send(
      {
        type: "gate_open",
        lang: state.lang,
        nonce: state.nonce,
        allowUnknown: Boolean(allowUnknown),
        allowUnscanned: Boolean(allowUnscanned),
        allowBlocked: Boolean(allowBlocked),
        trustDomain: Boolean(trustDomain),
      },
      15000,
    );
  } catch {
    setPhase("error");
    state.errorCode = "timeout";
    render();
    return;
  }

  if (response?.ok) {
    setPhase("opening");
    render();
    return;
  }

  if (response?.code === "rescan") {
    await scan(true);
    return;
  }

  if (response?.code === "blocked") {
    await scan(false);
    return;
  }

  if (response?.code === "expired" || response?.code === "stale") {
    setPhase("expired");
    render();
    return;
  }

  setPhase("error");
  state.errorCode = response?.code || "open";
  render();
}

async function back() {
  try {
    const response = await send({ type: "gate_back" }, 8000);
    if (response?.ok) return;
  } catch {
    // نكمل بالرجوع المحلي.
  }

  if (window.history.length > 1) {
    window.history.back();
  } else {
    window.close();
  }
}

async function closeTab() {
  try {
    const response = await send({ type: "gate_close" }, 8000);
    if (response?.ok) return;
  } catch {
    // نكمل بالإغلاق المحلي.
  }
  window.close();
}

async function changeLang(lang) {
  if (lang !== "ar" && lang !== "fr") return;
  if (lang === state.lang) return;
  if (state.phase === "opening") return;

  state.lang = lang;
  applyLang();

  try {
    await send({ type: "set_lang", lang }, 5000);
  } catch {
    // اللغة محفوظة محليًا حتى لو تعذّرت الرسالة.
  }

  if (state.pending && state.nonce) {
    await scan(false);
  }
}

function bind() {
  for (const button of document.querySelectorAll("[data-lang]")) {
    button.addEventListener("click", () => {
      void changeLang(button.dataset.lang);
    });
  }
}

async function gateReady(fallbackUrl) {
  let response = null;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    response = await send({ type: "gate_ready", fallbackUrl }, 12000);
    if (!response?.ok) return response;
    if (response.pending || response.expired) return response;
    if (attempt < 5) {
      await new Promise((resolve) => setTimeout(resolve, 180));
    }
  }
  return response;
}

async function init() {
  bind();
  const hashUrl = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : "";
  if (hashUrl) {
    try {
      window.history.replaceState(null, "", chrome.runtime.getURL("gate.html"));
    } catch {
      // ignore
    }
  }
  try {
    const response = await gateReady(hashUrl);
    if (!response?.ok) {
      setPhase("error");
      state.errorCode = response?.code || "ready";
      state.errorMessage =
        response?.code === "timeout"
          ? t("errorTimeout")
          : "Le service de fond ne répond pas. Rechargez l'extension.";
      render();
      return;
    }

    state.settings = response.settings ?? state.settings;
    state.lang = "fr";
    applyLang();

    if (!response.pending) {
      setPhase(response.expired ? "expired" : "empty");
      render();
      return;
    }

    state.pending = response.pending;
    state.nonce = response.pending.nonce;
    setPhase("scanning");
    render();
    await scan(false);
  } catch {
    setPhase("error");
    state.errorCode = "timeout";
    render();
  }
}

void init();
