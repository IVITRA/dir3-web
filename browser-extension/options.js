import { normalizeAllowlist } from "./rules.js";

const I18N = {
  ar: {
    brand: "دِرع",
    version: "الإصدار 2.0.0",
    docTitle: "دِرع — الإعدادات",
    title: "إعدادات دِرع",
    subtitle: "تحكم في طريقة فحص المواقع وحظرها قبل فتحها.",
    protectionTitle: "الحماية",
    protectionEnabled: "تفعيل الحماية التلقائية",
    protectionEnabledHint: "اعترض التنقلات وافحص كل موقع قبل فتحه.",
    blockSuspicious: "حظر المواقع المشبوهة",
    blockSuspiciousHint:
      "عند التعطيل، تُفتح المواقع المشبوهة بعد عرض النتيجة بدل حظرها. تبقى مواقع الخطر المرتفع محظورة.",
    failMode: "عند تعذّر الفحص",
    failAsk: "اسألني قبل الفتح",
    failBlock: "لا تفتح الرابط",
    failAllow: "افتح الرابط",
    failHint: "يُستخدم عندما يتعذّر على خادم دِرع إكمال الفحص.",
    allowlistTitle: "الاستثناءات",
    allowlistHint:
      "أضف نطاقًا واحدًا في كل سطر لفتحه دون فحص. مثال: example.com",
    allowlistPlaceholder: "example.com",
    allowlistNote:
      "تُطبّق الاستثناءات على النطاق وكل نطاقاته الفرعية. لا تضف نطاقات لا تثق بها.",
    privacyTitle: "الخصوصية والصلاحيات",
    privacyText:
      "تُحفظ نتائج الفحص مؤقتًا في جلسة المتصفح وتُحذف عند إغلاقه. لا نحفظ المسارات أو معاملات الاستعلام.",
    permissionsText:
      "تحتاج الإضافة إلى قراءة عناوين التنقل واعتراضها قبل فتح الصفحة. لا يُرسل عنوان URL كامل إلى خادم دِرع إلا عند الفحص، ولا يُحفظ بشكل دائم.",
    clearCache: "مسح ذاكرة الفحص",
    clearCacheHint:
      "احذف النتائج المؤقتة لإجبار الإضافة على فحص المواقع من جديد.",
    clearCacheAction: "مسح",
    save: "حفظ الإعدادات",
    reset: "إعادة التعيين",
    website: "زيارة موقع دِرع",
    saved: "تم حفظ الإعدادات.",
    resetDone: "أُعيدت الإعدادات إلى الوضع الافتراضي.",
    cacheCleared: (count) =>
      count > 0 ? `تم مسح ${count} نتيجة مؤقتة.` : "لا توجد نتائج مؤقتة لمسحها.",
    cacheClearing: "جارٍ المسح…",
    saving: "جارٍ الحفظ…",
    errorGeneric: "تعذّر إكمال العملية. حاول مرة أخرى.",
    errorSave: "تعذّر حفظ الإعدادات. حاول مرة أخرى.",
    invalidAllowlist: (items) =>
      `تم تجاهل مدخلات غير صالحة: ${items.join("، ")}`,
  },
  fr: {
    brand: "Bouclier",
    version: "Version 2.0.0",
    docTitle: "Bouclier — Options",
    title: "Options de Bouclier",
    subtitle:
      "Contrôlez la façon dont les sites sont vérifiés et bloqués avant ouverture.",
    protectionTitle: "Protection",
    protectionEnabled: "Activer la protection automatique",
    protectionEnabledHint:
      "Interceptez les navigations et vérifiez chaque site avant de l'ouvrir.",
    blockSuspicious: "Bloquer les sites suspects",
    blockSuspiciousHint:
      "Si désactivé, les sites suspects s'ouvrent après affichage du résultat. Les sites à risque élevé restent bloqués.",
    failMode: "En cas d'échec de vérification",
    failAsk: "Me demander avant d'ouvrir",
    failBlock: "Ne pas ouvrir le lien",
    failAllow: "Ouvrir le lien",
    failHint:
      "Utilisé lorsque le serveur Bouclier ne peut pas terminer la vérification.",
    allowlistTitle: "Exceptions",
    allowlistHint:
      "Ajoutez un domaine par ligne pour l'ouvrir sans vérification. Exemple : example.com",
    allowlistPlaceholder: "example.com",
    allowlistNote:
      "Les exceptions s'appliquent au domaine et à ses sous-domaines. N'ajoutez pas de domaines auxquels vous ne faites pas confiance.",
    privacyTitle: "Confidentialité et autorisations",
    privacyText:
      "Les résultats de vérification sont conservés temporairement dans la session du navigateur et supprimés à sa fermeture. Nous ne conservons ni les chemins ni les paramètres de requête.",
    permissionsText:
      "L'extension doit lire et intercepter les navigations avant l'ouverture de la page. L'URL complète n'est envoyée au serveur Bouclier que lors de la vérification, et n'est jamais conservée durablement.",
    clearCache: "Vider le cache de vérification",
    clearCacheHint:
      "Supprimez les résultats temporaires pour forcer une nouvelle vérification des sites.",
    clearCacheAction: "Vider",
    save: "Enregistrer les options",
    reset: "Réinitialiser",
    website: "Visiter le site Bouclier",
    saved: "Options enregistrées.",
    resetDone: "Options réinitialisées aux valeurs par défaut.",
    cacheCleared: (count) =>
      count > 0
        ? `${count} résultat(s) temporaire(s) supprimé(s).`
        : "Aucun résultat temporaire à supprimer.",
    cacheClearing: "Suppression…",
    saving: "Enregistrement…",
    errorGeneric: "L'opération n'a pas abouti. Réessayez.",
    errorSave: "Impossible d'enregistrer les options. Réessayez.",
    invalidAllowlist: (items) =>
      `Entrées ignorées car invalides : ${items.join(", ")}`,
  },
};

const els = {
  form: document.getElementById("settingsForm"),
  protectionEnabled: document.getElementById("protectionEnabled"),
  blockSuspicious: document.getElementById("blockSuspicious"),
  failMode: document.getElementById("failMode"),
  allowlist: document.getElementById("allowlist"),
  clearCacheBtn: document.getElementById("clearCacheBtn"),
  saveBtn: document.getElementById("saveBtn"),
  resetBtn: document.getElementById("resetBtn"),
  saveStatus: document.getElementById("saveStatus"),
};

const state = {
  lang: "ar",
  settings: null,
  busy: false,
};

function t(key, ...args) {
  const value = I18N[state.lang]?.[key] ?? I18N.ar[key] ?? key;
  return typeof value === "function" ? value(...args) : value;
}

function setStatus(message, kind = "") {
  els.saveStatus.textContent = message || "";
  if (kind) els.saveStatus.dataset.kind = kind;
  else delete els.saveStatus.dataset.kind;
}

function applyI18n() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
  document.title = t("docTitle");

  for (const element of document.querySelectorAll("[data-i18n]")) {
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
}

function renderSettings() {
  const settings = state.settings;
  if (!settings) return;
  els.protectionEnabled.checked = settings.protectionEnabled;
  els.blockSuspicious.checked = settings.blockSuspicious;
  els.failMode.value = settings.failMode;
  els.allowlist.value = (settings.allowlist ?? []).join("\n");
}

function collectSettings() {
  const raw = els.allowlist.value;
  const entries = raw.split(/[\s,]+/).filter(Boolean);
  const allowlist = normalizeAllowlist(raw);
  const invalid = [];
  for (const entry of entries) {
    if (!normalizeAllowlist([entry]).length) invalid.push(entry.slice(0, 60));
  }
  return {
    settings: {
      protectionEnabled: els.protectionEnabled.checked,
      blockSuspicious: els.blockSuspicious.checked,
      failMode: els.failMode.value,
      allowlist,
    },
    invalid,
  };
}

function send(message, timeoutMs = 12000) {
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

async function load() {
  setStatus("");
  try {
    const stored = await chrome.storage.local.get("lang");
    if (stored.lang === "fr" || stored.lang === "ar") {
      state.lang = stored.lang;
    }
  } catch {
    // اللغة الافتراضية.
  }
  applyI18n();

  try {
    const response = await send({ type: "get_settings" }, 8000);
    if (response?.ok) {
      state.settings = {
        protectionEnabled: Boolean(response.settings?.protectionEnabled),
        blockSuspicious: Boolean(response.settings?.blockSuspicious),
        failMode: response.settings?.failMode ?? "ask",
        allowlist: Array.isArray(response.allowlist) ? response.allowlist : [],
      };
      if (response.lang === "ar" || response.lang === "fr") {
        state.lang = response.lang;
        applyI18n();
      }
    }
  } catch {
    state.settings = {
      protectionEnabled: true,
      blockSuspicious: true,
      failMode: "ask",
      allowlist: [],
    };
  }

  renderSettings();
}

async function save(event) {
  event?.preventDefault();
  if (state.busy) return;

  const { settings, invalid } = collectSettings();
  state.busy = true;
  els.saveBtn.disabled = true;
  setStatus(t("saving"));

  let response = null;
  try {
    response = await send(
      { type: "save_settings", settings, lang: state.lang },
      15000,
    );
  } catch {
    response = null;
  }

  state.busy = false;
  els.saveBtn.disabled = false;

  if (!response?.ok) {
    setStatus(t("errorSave"), "error");
    return;
  }

  state.settings = {
    protectionEnabled: Boolean(response.settings?.protectionEnabled),
    blockSuspicious: Boolean(response.settings?.blockSuspicious),
    failMode: response.settings?.failMode ?? settings.failMode,
    allowlist: Array.isArray(response.allowlist)
      ? response.allowlist
      : settings.allowlist,
  };
  renderSettings();
  setStatus(
    invalid.length > 0
      ? `${t("saved")} ${t("invalidAllowlist", invalid)}`
      : t("saved"),
    "success",
  );
}

async function reset() {
  if (state.busy) return;
  state.busy = true;
  els.resetBtn.disabled = true;
  setStatus(t("saving"));

  let response = null;
  try {
    response = await send({ type: "reset_settings" }, 15000);
  } catch {
    response = null;
  }

  state.busy = false;
  els.resetBtn.disabled = false;

  if (!response?.ok) {
    setStatus(t("errorSave"), "error");
    return;
  }

  state.settings = {
    protectionEnabled: Boolean(response.settings?.protectionEnabled),
    blockSuspicious: Boolean(response.settings?.blockSuspicious),
    failMode: response.settings?.failMode ?? "ask",
    allowlist: Array.isArray(response.allowlist) ? response.allowlist : [],
  };
  if (response.lang === "ar" || response.lang === "fr") {
    state.lang = response.lang;
    applyI18n();
  }
  renderSettings();
  setStatus(t("resetDone"), "success");
}

async function clearCache() {
  els.clearCacheBtn.disabled = true;
  setStatus(t("cacheClearing"));
  let response = null;
  try {
    response = await send({ type: "clear_cache" }, 10000);
  } catch {
    response = null;
  }
  els.clearCacheBtn.disabled = false;
  if (!response?.ok) {
    setStatus(t("errorGeneric"), "error");
    return;
  }
  setStatus(t("cacheCleared", Number(response.count) || 0), "success");
}

async function setLang(lang) {
  if (lang !== "ar" && lang !== "fr") return;
  if (lang === state.lang) return;
  state.lang = lang;
  applyI18n();
  try {
    await send({ type: "set_lang", lang }, 5000);
  } catch {
    // تبقى الواجهة باللغة المختارة.
  }
}

function bind() {
  for (const button of document.querySelectorAll("[data-lang]")) {
    button.addEventListener("click", () => {
      void setLang(button.dataset.lang);
    });
  }
  els.form.addEventListener("submit", (event) => {
    void save(event);
  });
  els.resetBtn.addEventListener("click", () => {
    void reset();
  });
  els.clearCacheBtn.addEventListener("click", () => {
    void clearCache();
  });
}

async function init() {
  bind();
  await load();
}

void init();
