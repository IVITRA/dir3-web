import {
  decisionFor,
  verdictLabel,
  confidenceLabel,
  hostOf,
  isHttpUrl,
} from "./rules.js";

const I18N = {
  ar: {
    brand: "دِرع",
    docTitle: "دِرع — فحص سريع",
    protection: "الحماية",
    protectionOn: "مفعّلة",
    protectionOff: "متوقفة",
    toggleProtection: "تفعيل الحماية",
    currentSite: "الموقع الحالي",
    tabHint: "افتح موقعًا لترى حالته.",
    notHttp: "هذه الصفحة ليست موقعًا على الويب.",
    notScanned: "لم يُفحص هذا الموقع بعد.",
    allowlisted: "هذا النطاق في قائمة الاستثناءات.",
    protectionOffHint: "الحماية متوقفة. يمكنك الفحص يدويًا.",
    scanCurrent: "افحص الصفحة الحالية",
    recheck: "إعادة الفحص",
    scanning: "جارٍ الفحص…",
    scanFailed: "تعذّر إكمال الفحص. تحقق من اتصالك وحاول مرة أخرى.",
    scanTitle: "افحص رابطًا",
    scanHint: "ألصق رابطًا لفحصه قبل فتحه.",
    urlPlaceholder: "https://example.com",
    scan: "افحص",
    openLink: "فتح الرابط",
    score: (value) => `النتيجة ${value}/100`,
    lastChecked: (time) => `آخر فحص ${time}`,
    sensitiveNote: "فحصنا النطاق فقط حتى لا نستهلك رابطًا لاستخدام لمرة واحدة.",
    cachedNote: "نتيجة محفوظة مؤقتًا من فحص حديث.",
    blockedNote: "لن نفتح هذا الرابط لأن الفحص وجد مؤشرات خطر.",
    settings: "الإعدادات",
    website: "الموقع الكامل",
    errorInvalidUrl: "أدخل رابطًا صالحًا يبدأ بـ http أو https.",
    errorGeneric: "تعذّر إكمال العملية. حاول مرة أخرى.",
    errorNoTab: "لا يوجد تبويب نشط.",
  },
  fr: {
    brand: "Bouclier",
    docTitle: "Bouclier — Vérification rapide",
    protection: "Protection",
    protectionOn: "Activée",
    protectionOff: "Désactivée",
    toggleProtection: "Activer la protection",
    currentSite: "Site actuel",
    tabHint: "Ouvrez un site pour voir son état.",
    notHttp: "Cette page n'est pas un site web.",
    notScanned: "Ce site n'a pas encore été vérifié.",
    allowlisted: "Ce domaine figure dans vos exceptions.",
    protectionOffHint:
      "La protection est désactivée. Vous pouvez vérifier manuellement.",
    scanCurrent: "Vérifier la page actuelle",
    recheck: "Revérifier",
    scanning: "Vérification…",
    scanFailed:
      "La vérification n'a pas abouti. Vérifiez votre connexion et réessayez.",
    scanTitle: "Vérifier un lien",
    scanHint: "Collez un lien pour le vérifier avant de l'ouvrir.",
    urlPlaceholder: "https://example.com",
    scan: "Vérifier",
    openLink: "Ouvrir le lien",
    score: (value) => `Score ${value}/100`,
    lastChecked: (time) => `Dernière vérification ${time}`,
    sensitiveNote:
      "Seul le domaine a été vérifié pour ne pas consommer un lien à usage unique.",
    cachedNote: "Résultat mis en cache à partir d'une vérification récente.",
    blockedNote:
      "Ce lien ne sera pas ouvert car la vérification a détecté des signaux de risque.",
    settings: "Options",
    website: "Site complet",
    errorInvalidUrl:
      "Saisissez un lien valide commençant par http ou https.",
    errorGeneric: "L'opération n'a pas abouti. Réessayez.",
    errorNoTab: "Aucun onglet actif.",
  },
};

const els = {
  protectionToggle: document.getElementById("protectionToggle"),
  protectionLabel: document.getElementById("protectionLabel"),
  tabHost: document.getElementById("tabHost"),
  tabVerdict: document.getElementById("tabVerdict"),
  tabChip: document.getElementById("tabChip"),
  tabScore: document.getElementById("tabScore"),
  tabHint: document.getElementById("tabHint"),
  scanTabBtn: document.getElementById("scanTabBtn"),
  recheckBtn: document.getElementById("recheckBtn"),
  scanForm: document.getElementById("scanForm"),
  urlInput: document.getElementById("urlInput"),
  scanBtn: document.getElementById("scanBtn"),
  result: document.getElementById("result"),
  resultChip: document.getElementById("resultChip"),
  resultScore: document.getElementById("resultScore"),
  resultHost: document.getElementById("resultHost"),
  resultConfidence: document.getElementById("resultConfidence"),
  resultReasons: document.getElementById("resultReasons"),
  resultNote: document.getElementById("resultNote"),
  resultActions: document.getElementById("resultActions"),
  optionsBtn: document.getElementById("optionsBtn"),
};

const state = {
  lang: "ar",
  settings: {
    protectionEnabled: true,
    blockSuspicious: true,
    failMode: "ask",
  },
  allowlist: [],
  tab: null,
  tabStatus: null,
  lastScanUrl: "",
  lastResult: null,
  lastCached: false,
  busy: false,
};

function t(key, ...args) {
  const value = I18N[state.lang]?.[key] ?? I18N.ar[key] ?? key;
  return typeof value === "function" ? value(...args) : value;
}

function show(element, visible) {
  if (element) element.hidden = !visible;
}

function setChip(element, verdict) {
  element.textContent = verdictLabel(verdict, state.lang);
  element.className =
    "chip " +
    (verdict === "high_risk"
      ? "chip-high"
      : verdict === "suspicious"
        ? "chip-suspicious"
        : verdict === "no_indicators"
          ? "chip-safe"
          : "chip-unknown");
}

function formatTime(iso) {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat(state.lang === "fr" ? "fr-FR" : "ar", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

function renderProtection() {
  const on = state.settings.protectionEnabled;
  els.protectionToggle.checked = on;
  els.protectionLabel.textContent = on ? t("protectionOn") : t("protectionOff");
  els.protectionLabel.classList.toggle("off", !on);
}

function renderTabStatus() {
  const tab = state.tab;
  if (!tab) {
    els.tabHost.textContent = "—";
    show(els.tabVerdict, false);
    els.tabHint.textContent = t("errorNoTab");
    show(els.scanTabBtn, false);
    show(els.recheckBtn, false);
    return;
  }

  if (!isHttpUrl(tab.url)) {
    els.tabHost.textContent = "—";
    show(els.tabVerdict, false);
    els.tabHint.textContent = t("notHttp");
    show(els.scanTabBtn, false);
    show(els.recheckBtn, false);
    return;
  }

  const status = state.tabStatus;
  const result = status?.result ?? null;
  const host = status?.host || hostOf(tab.url) || "—";
  els.tabHost.textContent = host;

  if (result) {
    setChip(els.tabChip, result.verdict);
    els.tabScore.textContent =
      result.verdict === "unknown" ? "" : t("score", result.score);
    show(els.tabVerdict, true);
    const reason = result.reasons?.[0]?.text;
    const time = formatTime(result.checkedAt);
    const parts = [reason, time ? t("lastChecked", time) : ""].filter(Boolean);
    els.tabHint.textContent = parts.join(" · ");
    show(els.scanTabBtn, false);
    show(els.recheckBtn, true);
    return;
  }

  show(els.tabVerdict, false);
  els.tabHint.textContent = status?.allowlisted
    ? t("allowlisted")
    : !state.settings.protectionEnabled
      ? t("protectionOffHint")
      : t("notScanned");
  show(els.scanTabBtn, true);
  show(els.recheckBtn, false);
}

function renderResult(result, url, cached) {
  show(els.result, true);
  setChip(els.resultChip, result.verdict);
  els.resultScore.textContent =
    result.verdict === "unknown" ? "" : t("score", result.score);
  els.resultHost.textContent = result.domain || hostOf(url) || "";
  els.resultConfidence.textContent = confidenceLabel(
    result.confidence,
    state.lang,
  );

  els.resultReasons.replaceChildren();
  for (const reason of (result.reasons ?? []).slice(0, 3)) {
    const item = document.createElement("li");
    const dot = document.createElement("span");
    dot.className = "reason-dot";
    dot.dataset.severity = reason.severity || "info";
    const text = document.createElement("span");
    text.textContent = reason.text;
    item.append(dot, text);
    els.resultReasons.append(item);
  }

  const decision = decisionFor(result, state.settings);
  const notes = [];
  if (result.sensitive || result.scope === "origin") {
    notes.push(t("sensitiveNote"));
  }
  if (cached) notes.push(t("cachedNote"));
  if (decision === "block") notes.push(t("blockedNote"));
  els.resultNote.textContent = notes.join(" · ");
  show(els.resultNote, notes.length > 0);

  els.resultActions.replaceChildren();
  if (decision !== "block") {
    const open = document.createElement("button");
    open.type = "button";
    open.className = "btn btn-primary btn-sm";
    open.textContent = t("openLink");
    open.addEventListener("click", () => {
      chrome.tabs
        .create({ url })
        .then(() => window.close())
        .catch(() => {
          els.resultNote.textContent = t("errorGeneric");
          show(els.resultNote, true);
        });
    });
    els.resultActions.append(open);
  }
}

function showFormError(message) {
  show(els.result, true);
  setChip(els.resultChip, "unknown");
  els.resultScore.textContent = "";
  els.resultHost.textContent = "";
  els.resultConfidence.textContent = "";
  els.resultReasons.replaceChildren();
  els.resultNote.textContent = message || t("errorGeneric");
  show(els.resultNote, true);
  els.resultActions.replaceChildren();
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

function normalizeInputUrl(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)
    ? raw
    : `https://${raw}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname) return null;
    return url.toString();
  } catch {
    return null;
  }
}

async function runScan(url, target) {
  if (state.busy) return;
  state.busy = true;

  const button = target === "tab" ? els.scanTabBtn : els.scanBtn;
  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = t("scanning");
  if (target === "form") show(els.result, false);

  let response;
  try {
    response = await send({ type: "scan_url", url, lang: state.lang }, 31000);
  } catch {
    response = null;
  }

  state.busy = false;
  button.disabled = false;
  button.textContent = originalText;

  if (!response?.ok) {
    if (target === "tab") {
      els.tabHint.textContent = response?.message || t("scanFailed");
    } else {
      showFormError(response?.message || t("scanFailed"));
    }
    return;
  }

  if (target === "tab") {
    state.tabStatus = {
      host: hostOf(url),
      result: response.result,
      protectionEnabled: state.settings.protectionEnabled,
      allowlisted: false,
    };
    renderTabStatus();
    return;
  }

  state.lastScanUrl = url;
  state.lastResult = response.result;
  state.lastCached = Boolean(response.cached);
  renderResult(response.result, url, response.cached);
}

function applyI18n() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
  document.title = t("docTitle");

  for (const element of document.querySelectorAll("[data-i18n]")) {
    if (element.id === "protectionLabel") continue;
    element.textContent = t(element.dataset.i18n);
  }
  for (const element of document.querySelectorAll("[data-i18n-placeholder]")) {
    element.placeholder = t(element.dataset.i18nPlaceholder);
  }
  for (const button of document.querySelectorAll("[data-lang]")) {
    button.setAttribute(
      "aria-pressed",
      button.dataset.lang === state.lang ? "true" : "false",
    );
  }

  renderProtection();
  renderTabStatus();
}

async function loadSettings() {
  try {
    const response = await send({ type: "get_settings" }, 8000);
    if (response?.ok) {
      state.settings = { ...state.settings, ...response.settings };
      state.allowlist = Array.isArray(response.allowlist)
        ? response.allowlist
        : [];
      if (response.lang === "ar" || response.lang === "fr") {
        state.lang = response.lang;
      }
      applyI18n();
    }
  } catch {
    // نستخدم الإعدادات الافتراضية.
  }
}

async function loadTab() {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    state.tab = tabs?.[0] ?? null;
  } catch {
    state.tab = null;
  }

  if (!state.tab || !isHttpUrl(state.tab.url)) {
    state.tabStatus = null;
    renderTabStatus();
    return;
  }

  try {
    const response = await send(
      { type: "tab_status", tabId: state.tab.id },
      8000,
    );
    if (response?.ok) {
      state.tabStatus = response;
      if (typeof response.protectionEnabled === "boolean") {
        state.settings.protectionEnabled = response.protectionEnabled;
      }
    }
  } catch {
    state.tabStatus = null;
  }

  renderProtection();
  renderTabStatus();
}

async function setLang(lang) {
  if (lang !== "ar" && lang !== "fr") return;
  if (lang === state.lang) return;
  state.lang = lang;
  try {
    await send({ type: "set_lang", lang }, 5000);
  } catch {
    // تبقى اللغة محفوظة بعد إعادة التحميل إن نجح الحفظ.
  }
  window.location.reload();
}

async function toggleProtection() {
  const next = els.protectionToggle.checked;
  state.settings.protectionEnabled = next;
  renderProtection();

  let response = null;
  try {
    response = await send(
      {
        type: "save_settings",
        settings: {
          ...state.settings,
          allowlist: state.allowlist,
        },
        lang: state.lang,
      },
      10000,
    );
  } catch {
    response = null;
  }

  if (!response?.ok) {
    state.settings.protectionEnabled = !next;
    renderProtection();
    els.tabHint.textContent = t("errorGeneric");
    return;
  }

  state.settings = { ...state.settings, ...response.settings };
  state.allowlist = Array.isArray(response.allowlist)
    ? response.allowlist
    : state.allowlist;
  renderProtection();
  await loadTab();
}

async function recheckTab() {
  if (!state.tab || !Number.isInteger(state.tab.id)) return;
  els.recheckBtn.disabled = true;
  try {
    const response = await send(
      { type: "recheck_tab", tabId: state.tab.id },
      8000,
    );
    if (response?.ok) {
      window.close();
      return;
    }
    els.tabHint.textContent = t("scanFailed");
  } catch {
    els.tabHint.textContent = t("scanFailed");
  } finally {
    els.recheckBtn.disabled = false;
  }
}

function bind() {
  for (const button of document.querySelectorAll("[data-lang]")) {
    button.addEventListener("click", () => {
      void setLang(button.dataset.lang);
    });
  }

  els.protectionToggle.addEventListener("change", () => {
    void toggleProtection();
  });

  els.scanForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const url = normalizeInputUrl(els.urlInput.value);
    if (!url) {
      showFormError(t("errorInvalidUrl"));
      return;
    }
    els.urlInput.value = url;
    void runScan(url, "form");
  });

  els.scanTabBtn.addEventListener("click", () => {
    if (!state.tab || !isHttpUrl(state.tab.url)) return;
    void runScan(state.tab.url, "tab");
  });

  els.recheckBtn.addEventListener("click", () => {
    void recheckTab();
  });

  els.optionsBtn.addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });
}

async function init() {
  bind();
  try {
    const stored = await chrome.storage.local.get("lang");
    if (stored.lang === "fr" || stored.lang === "ar") {
      state.lang = stored.lang;
    }
  } catch {
    // اللغة الافتراضية.
  }
  applyI18n();
  await loadSettings();
  await loadTab();
}

void init();
