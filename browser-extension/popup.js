import {
  decisionFor,
  verdictLabel,
  confidenceLabel,
  hostOf,
  isHttpUrl,
  normalizeDomain,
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
    gatePage: "جارٍ فحص هذا الرابط الآن.",
    notScanned: "لم يُفحص هذا الموقع بعد.",
    allowlisted: "هذا النطاق في قائمة الاستثناءات.",
    protectionOffHint: "الحماية متوقفة. يمكنك الفحص يدويًا.",
    scanCurrent: "افحص الصفحة الحالية",
    recheck: "إعادة الفحص",
    allowDomain: "السماح لهذا الموقع",
    unallowDomain: "إزالة من الاستثناءات",
    scanning: "جارٍ الفحص…",
    scanFailed: "تعذّر إكمال الفحص. تحقق من اتصالك وحاول مرة أخرى.",
    scanTitle: "افحص رابطًا",
    scanHint: "ألصق رابطًا لفحصه قبل فتحه.",
    urlPlaceholder: "https://example.com",
    scan: "افحص",
    openLink: "فتح الرابط",
    openAnyway: "فتح على مسؤوليتي",
    trustDomain: "السماح دائمًا",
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
    gatePage: "Vérification en cours sur cette page.",
    notScanned: "Ce site n'a pas encore été vérifié.",
    allowlisted: "Ce domaine figure dans vos exceptions.",
    protectionOffHint:
      "La protection est désactivée. Vous pouvez vérifier manuellement.",
    scanCurrent: "Vérifier la page actuelle",
    recheck: "Revérifier",
    allowDomain: "Autoriser ce site",
    unallowDomain: "Retirer des exceptions",
    scanning: "Vérification…",
    scanFailed:
      "La vérification n'a pas abouti. Vérifiez votre connexion et réessayez.",
    scanTitle: "Vérifier un lien",
    scanHint: "Collez un lien pour le vérifier avant de l'ouvrir.",
    urlPlaceholder: "https://example.com",
    scan: "Vérifier",
    openLink: "Ouvrir le lien",
    openAnyway: "Ouvrir quand même",
    trustDomain: "Toujours autoriser",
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
  allowToggleBtn: document.getElementById("allowToggleBtn"),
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
  lang: "fr",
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
  tabBusy: false,
  formBusy: false,
};

function t(key, ...args) {
  const value = I18N.fr[key] ?? key;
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
    return new Intl.DateTimeFormat("fr-FR", {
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

const gateUrl = chrome.runtime.getURL("gate.html");

function isTabInUserAllowlist(host) {
  const domain = normalizeDomain(host);
  return Boolean(domain && state.allowlist.includes(domain));
}

function renderTabStatus() {
  const tab = state.tab;
  if (!tab) {
    els.tabHost.textContent = "—";
    show(els.tabVerdict, false);
    els.tabHint.textContent = t("errorNoTab");
    show(els.scanTabBtn, false);
    show(els.recheckBtn, false);
    show(els.allowToggleBtn, false);
    return;
  }

  if (typeof tab.url === "string" && tab.url.startsWith(gateUrl)) {
    els.tabHost.textContent = "Bouclier";
    show(els.tabVerdict, false);
    els.tabHint.textContent = t("gatePage");
    show(els.scanTabBtn, false);
    show(els.recheckBtn, false);
    show(els.allowToggleBtn, false);
    return;
  }

  if (!isHttpUrl(tab.url)) {
    els.tabHost.textContent = "—";
    show(els.tabVerdict, false);
    els.tabHint.textContent = t("notHttp");
    show(els.scanTabBtn, false);
    show(els.recheckBtn, false);
    show(els.allowToggleBtn, false);
    return;
  }

  const status = state.tabStatus;
  const result = status?.result ?? null;
  const host = status?.host || hostOf(tab.url) || "—";
  const domain = normalizeDomain(host);
  const inUserAllowlist = isTabInUserAllowlist(host);
  const fixedAllow = Boolean(status?.allowlisted && !inUserAllowlist);
  els.tabHost.textContent = host;

  if (domain && !fixedAllow) {
    els.allowToggleBtn.textContent = inUserAllowlist
      ? t("unallowDomain")
      : t("allowDomain");
    show(els.allowToggleBtn, true);
  } else {
    show(els.allowToggleBtn, false);
  }

  if (status?.allowlisted) {
    show(els.tabVerdict, false);
    els.tabHint.textContent = t("allowlisted");
    show(els.scanTabBtn, true);
    show(els.recheckBtn, false);
    return;
  }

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
  els.tabHint.textContent = !state.settings.protectionEnabled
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
    return;
  }

  const openAnyway = document.createElement("button");
  openAnyway.type = "button";
  openAnyway.className = "btn btn-danger-ghost btn-sm";
  openAnyway.textContent = t("openAnyway");
  openAnyway.addEventListener("click", async () => {
    openAnyway.disabled = true;
    try {
      const response = await send(
        { type: "open_url_allowed", url, result },
        10000,
      );
      if (response?.ok) {
        window.close();
        return;
      }
      els.resultNote.textContent = t("errorGeneric");
      show(els.resultNote, true);
    } catch {
      els.resultNote.textContent = t("errorGeneric");
      show(els.resultNote, true);
    } finally {
      openAnyway.disabled = false;
    }
  });
  els.resultActions.append(openAnyway);

  const domain = normalizeDomain(hostOf(url));
  if (domain && !state.allowlist.includes(domain)) {
    const trustBtn = document.createElement("button");
    trustBtn.type = "button";
    trustBtn.className = "btn btn-secondary btn-sm";
    trustBtn.textContent = t("trustDomain");
    trustBtn.addEventListener("click", async () => {
      trustBtn.disabled = true;
      try {
        const allowRes = await send({ type: "allow_domain", domain }, 8000);
        if (allowRes?.ok && Array.isArray(allowRes.allowlist)) {
          state.allowlist = allowRes.allowlist;
        }
        const openRes = await send(
          { type: "open_url_allowed", url, result },
          10000,
        );
        if (openRes?.ok) {
          window.close();
          return;
        }
        els.resultNote.textContent = t("errorGeneric");
        show(els.resultNote, true);
      } catch {
        els.resultNote.textContent = t("errorGeneric");
        show(els.resultNote, true);
      } finally {
        trustBtn.disabled = false;
      }
    });
    els.resultActions.append(trustBtn);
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
    const host = url.hostname.toLowerCase();
    if (!host) return null;
    if (
      host !== "localhost" &&
      !(host.startsWith("[") && host.endsWith("]")) &&
      !host.includes(".")
    ) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

async function runScan(url, target, force = false) {
  const isTab = target === "tab";
  if (isTab ? state.tabBusy : state.formBusy) return;
  if (isTab) state.tabBusy = true;
  else state.formBusy = true;

  const button = isTab ? els.scanTabBtn : els.scanBtn;
  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = t("scanning");
  if (isTab) els.tabHint.textContent = t("scanning");
  if (!isTab) show(els.result, false);

  let response;
  try {
    response = await send(
      {
        type: "scan_url",
        url,
        lang: state.lang,
        force: Boolean(force),
        tabId: isTab && Number.isInteger(state.tab?.id) ? state.tab.id : undefined,
      },
      31000,
    );
  } catch {
    response = null;
  }

  if (isTab) state.tabBusy = false;
  else state.formBusy = false;
  button.disabled = false;
  button.textContent = originalText;

  if (!response?.ok) {
    if (isTab) {
      els.tabHint.textContent = response?.message || t("scanFailed");
    } else {
      showFormError(response?.message || t("scanFailed"));
    }
    return;
  }

  if (isTab) {
    const allowlisted = Boolean(
      response.result?.allowlisted || response.result?.skipped === "allowlisted",
    );
    state.tabStatus = {
      host: hostOf(url),
      result: allowlisted ? null : response.result,
      protectionEnabled: state.settings.protectionEnabled,
      allowlisted,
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
  document.documentElement.lang = "fr";
  document.documentElement.dir = "ltr";
  document.title = t("docTitle");

  for (const element of document.querySelectorAll("[data-i18n]")) {
    if (element.id === "protectionLabel") continue;
    element.textContent = t(element.dataset.i18n);
  }
  for (const element of document.querySelectorAll("[data-i18n-placeholder]")) {
    element.placeholder = t(element.dataset.i18nPlaceholder);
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
      state.lang = "fr";
      applyI18n();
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
      renderProtection();
      renderTabStatus();
      if (!response.result && !response.allowlisted && !response.gate) {
        void runScan(state.tab.url, "tab");
      }
      return;
    }
  } catch {
    state.tabStatus = null;
  }

  renderProtection();
  renderTabStatus();
  void runScan(state.tab.url, "tab");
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
      31000,
    );
    if (response?.ok) {
      if (response.reloaded) {
        window.close();
        return;
      }
      await loadTab();
      return;
    }
    els.tabHint.textContent = t("scanFailed");
  } catch {
    els.tabHint.textContent = t("scanFailed");
  } finally {
    els.recheckBtn.disabled = false;
  }
}

async function toggleAllowDomain() {
  if (!state.tab || !isHttpUrl(state.tab.url)) return;
  const host = state.tabStatus?.host || hostOf(state.tab.url);
  const domain = normalizeDomain(host);
  if (!domain) return;

  const removing = state.allowlist.includes(domain);
  els.allowToggleBtn.disabled = true;
  try {
    const response = await send(
      { type: removing ? "remove_allow_domain" : "allow_domain", domain },
      8000,
    );
    if (response?.ok) {
      if (Array.isArray(response.allowlist)) {
        state.allowlist = response.allowlist;
      }
      await loadTab();
      return;
    }
    els.tabHint.textContent = t("errorGeneric");
  } catch {
    els.tabHint.textContent = t("errorGeneric");
  } finally {
    els.allowToggleBtn.disabled = false;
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
    void runScan(state.tab.url, "tab", true);
  });

  els.recheckBtn.addEventListener("click", () => {
    void recheckTab();
  });

  els.allowToggleBtn.addEventListener("click", () => {
    void toggleAllowDomain();
  });

  els.optionsBtn.addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });
}

async function init() {
  bind();
  state.lang = "fr";
  applyI18n();
  await loadSettings();
  await loadTab();
}

void init();
