/**
 * Bouclier — Background Service Worker
 *
 * Le flux :
 * 1. La règle DNR redirige chaque navigation GET principale vers gate.html avant qu'elle n'atteigne le réseau.
 * 2. onBeforeNavigate enregistre l'URL originale temporairement dans storage.session.
 * 3. La page du portail demande l'analyse à l'arrière-plan, puis ouvre le lien via une règle allow
 *    temporaire pour cet onglet seulement, ou affiche un écran de blocage.
 *
 * Nous n'enregistrons pas l'URL complète de façon permanente : pending et le cache d'analyse sont en session
 * seulement, et le cache d'analyse conserve les noms d'hôtes, pas les chemins ni les paramètres.
 */

import {
  SCAN_API,
  DEFAULT_SETTINGS,
  GATE_RULE_ID,
  USER_ALLOW_RULE_BASE,
  USER_ALLOW_RULE_MAX,
  FIXED_ALLOW_RULE_BASE,
  TEMP_ALLOW_RULE_BASE,
  TEMP_ALLOW_RULE_MAX,
  FIXED_ALLOW_DOMAINS,
  normalizeSettings,
  normalizeDomain,
  isHttpUrl,
  hostOf,
  originOf,
  isAllowlistedHost,
  looksSensitiveUrl,
  decisionFor,
  verdictLabel,
  cacheTtl,
  cacheKey,
  summarizeScan,
  syntheticResult,
  hostsForResult,
  isDnrHost,
  buildGateRule,
  buildAllowRule,
  buildFixedAllowRules,
  buildTempAllowRule,
} from "./rules.js";

const PENDING_PREFIX = "pending_";
const APPROVED_PREFIX = "approved_";
const PENDING_TTL_MS = 2 * 60 * 1000;
const APPROVED_TTL_MS = 15 * 60 * 1000;
const SCAN_TIMEOUT_MS = 26_000;

let readyPromise = null;
let rulesSyncChain = Promise.resolve();
const tabQueues = new Map();

function enqueueTab(tabId, fn) {
  if (!Number.isInteger(tabId) || tabId < 0) return fn();
  const prev = tabQueues.get(tabId) ?? Promise.resolve();
  const next = prev.then(fn, fn).finally(() => {
    if (tabQueues.get(tabId) === next) tabQueues.delete(tabId);
  });
  tabQueues.set(tabId, next);
  return next;
}

function ensureReady() {
  if (!readyPromise) {
    readyPromise = initWorker().catch((error) => {
      readyPromise = null;
      throw error;
    });
  }
  return readyPromise;
}

const gateUrl = chrome.runtime.getURL("gate.html");

// ---------------------------------------------------------------------------
// الإعدادات
// ---------------------------------------------------------------------------

async function getSettings() {
  const stored = await chrome.storage.local.get(["settings", "lang"]);
  return {
    ...normalizeSettings(stored.settings),
    lang: "fr",
  };
}

function publicSettings(settings) {
  return {
    protectionEnabled: settings.protectionEnabled,
    blockSuspicious: settings.blockSuspicious,
    failMode: settings.failMode,
  };
}

async function ensureDefaults() {
  const stored = await chrome.storage.local.get(["settings", "lang"]);
  const updates = {};
  if (!stored.settings || typeof stored.settings !== "object") {
    updates.settings = DEFAULT_SETTINGS;
  }
  if (stored.lang !== "fr") {
    updates.lang = "fr";
  }
  if (Object.keys(updates).length > 0) {
    await chrome.storage.local.set(updates);
  }
}

async function saveSettings(raw, lang) {
  const current = await getSettings();
  const incoming = raw && typeof raw === "object" ? raw : {};
  const settings = normalizeSettings({ ...current, ...incoming });
  const updates = { settings };
  if (lang === "fr") updates.lang = "fr";
  await chrome.storage.local.set(updates);
  const saved = await getSettings();
  await syncDynamicRules(saved);
  await syncContextMenus(saved.lang);
  return saved;
}

// ---------------------------------------------------------------------------
// قواعد DNR
// ---------------------------------------------------------------------------

function syncDynamicRules(settings) {
  rulesSyncChain = rulesSyncChain.then(
    () => performSyncDynamicRules(settings),
    () => performSyncDynamicRules(settings),
  );
  return rulesSyncChain;
}

async function performSyncDynamicRules(settings) {
  const value = settings ?? (await getSettings());

  const addRules = [];
  if (value.protectionEnabled) addRules.push(buildGateRule(gateUrl));
  addRules.push(...buildFixedAllowRules());

  const seen = new Set(FIXED_ALLOW_DOMAINS);
  let index = 0;
  for (const domain of value.allowlist) {
    if (seen.has(domain) || !isDnrHost(domain)) continue;
    seen.add(domain);
    addRules.push(buildAllowRule(USER_ALLOW_RULE_BASE + index, domain));
    index += 1;
    if (index > USER_ALLOW_RULE_MAX - USER_ALLOW_RULE_BASE) break;
  }

  // نزيل كل المعرّفات التي نملكها بدل الاعتماد على قراءة القواعد الحالية:
  // إزالة معرّف غير موجود لا تفشل، بينما فشل القراءة كان يترك قواعد قديمة.
  const removeRuleIds = [GATE_RULE_ID];
  for (let id = USER_ALLOW_RULE_BASE; id <= USER_ALLOW_RULE_MAX; id += 1) {
    removeRuleIds.push(id);
  }
  for (let id = FIXED_ALLOW_RULE_BASE; id <= FIXED_ALLOW_RULE_BASE + 10; id += 1) {
    removeRuleIds.push(id);
  }

  try {
    await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules });
  } catch (error) {
    console.error("dir3_rules_update", error?.message ?? error);
    // لا نترك الحماية معطلة بسبب قاعدة استثناء أو regexSubstitution غير مدعوم.
    try {
      await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds,
        addRules: value.protectionEnabled
          ? [buildGateRule(), ...buildFixedAllowRules()]
          : buildFixedAllowRules(),
      });
    } catch (fallbackError) {
      console.error("dir3_rules_fallback", fallbackError?.message ?? fallbackError);
    }
  }
}

// ---------------------------------------------------------------------------
// قوائم السياق
// ---------------------------------------------------------------------------

function removeAllMenus() {
  return new Promise((resolve) => {
    chrome.contextMenus.removeAll(() => {
      void chrome.runtime.lastError;
      resolve();
    });
  });
}

function createMenu(props) {
  return new Promise((resolve, reject) => {
    chrome.contextMenus.create(props, () => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve();
    });
  });
}

async function syncContextMenus(lang = "fr") {
  const ar = lang !== "fr";
  try {
    await removeAllMenus();
    await createMenu({
      id: "dir3-open-link",
      title: ar ? "افتح الرابط بأمان مع دِرع" : "Ouvrir le lien en sécurité avec Bouclier",
      contexts: ["link"],
    });
    await createMenu({
      id: "dir3-recheck",
      title: ar ? "أعد فحص هذه الصفحة مع دِرع" : "Revérifier cette page avec Bouclier",
      contexts: ["page"],
    });
  } catch (error) {
    console.error("dir3_menus", error?.message ?? error);
  }
}

// ---------------------------------------------------------------------------
// حالة الجلسة (تبويبات، pending، استثناءات مؤقتة)
// ---------------------------------------------------------------------------

function pendingKey(tabId) {
  return `${PENDING_PREFIX}${tabId}`;
}

function approvedKey(tabId) {
  return `${APPROVED_PREFIX}${tabId}`;
}

async function readPending(tabId) {
  if (!Number.isInteger(tabId)) return null;
  const key = pendingKey(tabId);
  const stored = await chrome.storage.session.get(key);
  const pending = stored[key];
  if (!pending || typeof pending.url !== "string" || !isHttpUrl(pending.url)) {
    return null;
  }
  return pending;
}

async function writePending(tabId, pending) {
  await chrome.storage.session.set({ [pendingKey(tabId)]: pending });
}

async function clearPending(tabId) {
  if (!Number.isInteger(tabId)) return;
  await chrome.storage.session.remove(pendingKey(tabId));
}

async function readApproved(tabId) {
  if (!Number.isInteger(tabId)) return null;
  const key = approvedKey(tabId);
  const stored = await chrome.storage.session.get(key);
  const approved = stored[key];
  if (!approved || typeof approved !== "object" || !approved.hosts) return null;
  return approved;
}

async function writeApproved(tabId, approved) {
  await chrome.storage.session.set({ [approvedKey(tabId)]: approved });
}

async function removeApproved(tabId) {
  await chrome.storage.session.remove(approvedKey(tabId));
}

async function allocateRuleIds(count) {
  const rules = await chrome.declarativeNetRequest.getSessionRules();
  const used = new Set(rules.map((rule) => rule.id));
  const ids = [];
  let candidate = TEMP_ALLOW_RULE_BASE;
  while (ids.length < count) {
    if (!used.has(candidate)) {
      ids.push(candidate);
      used.add(candidate);
    }
    candidate += 1;
    if (candidate > TEMP_ALLOW_RULE_MAX) candidate = TEMP_ALLOW_RULE_BASE;
    if (used.size > TEMP_ALLOW_RULE_MAX - TEMP_ALLOW_RULE_BASE) {
      throw new Error("temp_rule_space_exhausted");
    }
  }
  return ids;
}

async function removeSessionRules(ruleIds) {
  if (!Array.isArray(ruleIds) || ruleIds.length === 0) return;
  try {
    await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: ruleIds });
  } catch (error) {
    console.error("dir3_temp_rules_remove", error?.message ?? error);
  }
}

async function pruneApproved(tabId) {
  const approved = await readApproved(tabId);
  if (!approved) return null;

  const now = Date.now();
  const expiredHosts = [];
  for (const [host, at] of Object.entries(approved.hosts)) {
    if (!Number.isFinite(at) || now - at > APPROVED_TTL_MS) {
      expiredHosts.push(host);
    }
  }

  if (expiredHosts.length === 0) return approved;

  const expiredRules = (approved.rules ?? []).filter((rule) =>
    expiredHosts.includes(rule.host),
  );
  await removeSessionRules(expiredRules.map((rule) => rule.id));

  for (const host of expiredHosts) delete approved.hosts[host];
  approved.rules = (approved.rules ?? []).filter(
    (rule) => !expiredHosts.includes(rule.host),
  );

  if (Object.keys(approved.hosts).length === 0) {
    await removeApproved(tabId);
    return null;
  }

  await writeApproved(tabId, approved);
  return approved;
}

async function addTempAllowRules(tabId, hosts) {
  const approved = (await pruneApproved(tabId)) ?? {
    hosts: {},
    rules: [],
    at: Date.now(),
  };

  const newHosts = hosts.filter((host) => !approved.hosts[host]);
  if (newHosts.length === 0) {
    approved.at = Date.now();
    await writeApproved(tabId, approved);
    return [];
  }

  const ids = await allocateRuleIds(newHosts.length);
  const rules = newHosts.map((host, index) => ({
    id: ids[index],
    host,
  }));

  await chrome.declarativeNetRequest.updateSessionRules({
    addRules: rules.map((rule) =>
      buildTempAllowRule(rule.id, tabId, rule.host),
    ),
  });

  const now = Date.now();
  for (const rule of rules) {
    approved.hosts[rule.host] = now;
    approved.rules.push(rule);
  }
  approved.at = now;
  await writeApproved(tabId, approved);
  return rules;
}

async function cleanupTempRules(tabId) {
  const approved = await readApproved(tabId);
  if (!approved) return;
  await removeSessionRules((approved.rules ?? []).map((rule) => rule.id));
  await removeApproved(tabId);
}

function isApprovedHost(approved, host) {
  if (!approved?.hosts || !host) return false;
  const now = Date.now();
  return Object.entries(approved.hosts).some(
    ([approvedHost, at]) =>
      Number.isFinite(at) &&
      now - at < APPROVED_TTL_MS &&
      (host === approvedHost || host.endsWith(`.${approvedHost}`)),
  );
}

async function reconcileSession() {
  // بعد تحديث الإضافة أو بدء المتصفح، نبدأ بحالة نظيفة.
  try {
    const rules = await chrome.declarativeNetRequest.getSessionRules();
    const tempIds = rules
      .map((rule) => rule.id)
      .filter(
        (id) => id >= TEMP_ALLOW_RULE_BASE && id <= TEMP_ALLOW_RULE_MAX,
      );
    await removeSessionRules(tempIds);
  } catch (error) {
    console.error("dir3_session_rules", error?.message ?? error);
  }

  const all = await chrome.storage.session.get(null);
  const keys = Object.keys(all);
  const approvedKeys = keys.filter((key) => key.startsWith(APPROVED_PREFIX));
  const pendingKeys = keys.filter((key) => key.startsWith(PENDING_PREFIX));
  if (approvedKeys.length > 0) await chrome.storage.session.remove(approvedKeys);

  const tabs = await chrome.tabs.query({});
  const liveTabs = new Set(tabs.map((tab) => tab.id));
  const stalePending = pendingKeys.filter((key) => {
    const tabId = Number(key.slice(PENDING_PREFIX.length));
    if (!liveTabs.has(tabId)) return true;
    const pending = all[key];
    return !pending || !Number.isFinite(pending.at) || Date.now() - pending.at > PENDING_TTL_MS;
  });
  if (stalePending.length > 0) await chrome.storage.session.remove(stalePending);
}

// ---------------------------------------------------------------------------
// ذاكرة الفحص (بدون عنوان URL كامل)
// ---------------------------------------------------------------------------

async function readCache(url, lang, scope) {
  const origin = originOf(url);
  if (!origin) return null;
  const key = cacheKey(lang, origin);
  const stored = await chrome.storage.session.get(key);
  const entry = stored[key];
  if (!entry?.result) return null;

  const storedAt = Number(entry.storedAt);
  const ttl = cacheTtl(entry.result.verdict, entry.result.scope);
  if (!Number.isFinite(storedAt) || Date.now() - storedAt > ttl) {
    await chrome.storage.session.remove(key);
    return null;
  }

  if (entry.result.scope === "origin" && scope === "url") {
    return null;
  }

  return entry.result;
}

async function writeCache(url, lang, result) {
  const origin = originOf(url);
  if (!origin) return result;
  const key = cacheKey(lang, origin);

  if (result.scope === "origin") {
    const stored = await chrome.storage.session.get(key);
    const existing = stored[key];
    if (existing?.result?.scope === "url") {
      const ttl = cacheTtl(existing.result.verdict, existing.result.scope);
      if (Number.isFinite(existing.storedAt) && Date.now() - existing.storedAt <= ttl) {
        return existing.result;
      }
    }
  }

  await chrome.storage.session.set({
    [key]: { result, storedAt: Date.now() },
  });
  return result;
}

async function clearCacheForUrl(url) {
  const origin = originOf(url);
  if (!origin) return;
  const all = await chrome.storage.session.get(null);
  const keys = Object.keys(all).filter(
    (key) => key.startsWith("cache_") && key.endsWith(`_${origin}`),
  );
  if (keys.length > 0) await chrome.storage.session.remove(keys);
}

async function clearAllCache() {
  const all = await chrome.storage.session.get(null);
  const keys = Object.keys(all).filter((key) => key.startsWith("cache_"));
  if (keys.length > 0) await chrome.storage.session.remove(keys);
  return keys.length;
}

// ---------------------------------------------------------------------------
// الفحص
// ---------------------------------------------------------------------------

function safeMessage(message, lang) {
  const text = typeof message === "string" ? message.trim() : "";
  if (!text) return "";
  if (lang === "fr" && /[\u0600-\u06FF]/.test(text)) return "";
  return text.slice(0, 300);
}

async function fetchScan(scanUrl, lang) {
  let response;
  try {
    response = await fetch(SCAN_API, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ url: scanUrl, lang }),
      signal: AbortSignal.timeout(SCAN_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    const code = error?.name === "TimeoutError" ? "timeout" : "network";
    return { ok: false, code, message: "" };
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    return {
      ok: false,
      code: typeof data?.error === "string" ? data.error : `http_${response.status}`,
      message: safeMessage(data?.message, lang),
    };
  }

  if (!data || typeof data !== "object" || !data.verdict) {
    return { ok: false, code: "bad_response", message: "" };
  }

  return { ok: true, data };
}

function scanTargetFor(url) {
  const sensitive = looksSensitiveUrl(url);
  return {
    sensitive,
    scope: sensitive ? "origin" : "url",
    scanUrl: sensitive ? `${originOf(url)}/` : url,
  };
}

async function scanUrlForUi(url, lang, force) {
  const settings = await getSettings();
  const host = hostOf(url);
  if (!host) return { ok: false, code: "invalid_url", message: "" };

  if (isAllowlistedHost(host, settings.allowlist)) {
    return {
      ok: true,
      result: syntheticResult(host, "allowlisted"),
      cached: true,
    };
  }

  const target = scanTargetFor(url);

  if (!force) {
    const cached = await readCache(target.scanUrl, lang, target.scope);
    if (cached) return { ok: true, result: cached, cached: true };
  }

  const scan = await fetchScan(target.scanUrl, lang);
  if (!scan.ok) return scan;

  const result = summarizeScan(scan.data, {
    scope: target.scope,
    sensitive: target.sensitive,
    host,
    lang,
  });
  const stored = await writeCache(target.scanUrl, lang, result);
  return { ok: true, result: stored, cached: false };
}

// ---------------------------------------------------------------------------
// الشارة
// ---------------------------------------------------------------------------

const BADGE_STYLES = {
  scan: { text: "…", color: "#64748b" },
  high: { text: "!", color: "#dc2626" },
  suspicious: { text: "?", color: "#d97706" },
  safe: { text: "✓", color: "#059669" },
  unknown: { text: "?", color: "#64748b" },
  clear: { text: "", color: "#64748b" },
};

async function setBadge(tabId, kind, title) {
  if (!Number.isInteger(tabId)) return;
  const style = BADGE_STYLES[kind] ?? BADGE_STYLES.clear;
  try {
    await chrome.action.setBadgeText({ tabId, text: style.text });
    await chrome.action.setBadgeBackgroundColor({ tabId, color: style.color });
    if (title) await chrome.action.setTitle({ tabId, title });
  } catch {
    // التبويب قد يكون أُغلق.
  }
}

async function setBadgeFromResult(tabId, result, lang) {
  if (!result) {
    await setBadge(tabId, "clear");
    return;
  }
  const kind =
    result.verdict === "high_risk"
      ? "high"
      : result.verdict === "suspicious"
        ? "suspicious"
        : result.verdict === "no_indicators"
          ? "safe"
          : "unknown";
  const brand = lang === "fr" ? "Bouclier" : "دِرع";
  const title = `${brand} — ${verdictLabel(result.verdict, lang)} (${result.score}/100)`;
  await setBadge(tabId, kind, title);
}

async function refreshBadgeForTab(tabId, url) {
  if (!isHttpUrl(url)) {
    await setBadge(tabId, "clear");
    return;
  }
  const settings = await getSettings();
  const target = scanTargetFor(url);
  const cached = await readCache(target.scanUrl, settings.lang, target.scope);
  if (cached) await setBadgeFromResult(tabId, cached, settings.lang);
  else await setBadge(tabId, "clear");
}

// ---------------------------------------------------------------------------
// أحداث التنقل
// ---------------------------------------------------------------------------

chrome.webNavigation.onBeforeNavigate.addListener((details) => {
  if (details.frameId !== 0) return;
  void ensureReady().catch((error) =>
    console.error("dir3_ensure_ready", error?.message ?? error),
  );
  void enqueueTab(details.tabId, () => handleBeforeNavigate(details));
});

async function handleBeforeNavigate(details) {
  const tabId = details.tabId;
  if (!Number.isInteger(tabId) || tabId < 0) return;
  if (!isHttpUrl(details.url)) return;
  if (details.url.startsWith(gateUrl)) return;

  try {
    const settings = await getSettings();
    if (!settings.protectionEnabled) return;

    const host = hostOf(details.url);
    if (!host) return;

    const approved = await pruneApproved(tabId);
    if (isApprovedHost(approved, host)) {
      await clearPending(tabId);
      return;
    }

    // قاعدة allow ثابتة تمنع البوابة أصلًا؛ لا داعي لحالة pending.
    if (isAllowlistedHost(host, settings.allowlist) && isDnrHost(host)) {
      await clearPending(tabId);
      return;
    }

    await writePending(tabId, {
      url: details.url,
      at: Date.now(),
      nonce: crypto.randomUUID(),
      transitionType: details.transitionType,
      qualifiers: Array.isArray(details.transitionQualifiers)
        ? details.transitionQualifiers.slice(0, 8)
        : [],
    });
    await setBadge(tabId, "scan", "Bouclier — vérification…");
  } catch (error) {
    console.error("dir3_before_navigate", error?.message ?? error);
  }
}

chrome.webNavigation.onCommitted.addListener((details) => {
  if (details.frameId !== 0) return;
  void ensureReady().catch((error) =>
    console.error("dir3_ensure_ready", error?.message ?? error),
  );
  void enqueueTab(details.tabId, () => handleCommitted(details));
});

async function handleCommitted(details) {
  if (details.url.startsWith(gateUrl)) return;
  const tabId = details.tabId;
  if (!Number.isInteger(tabId) || tabId < 0) return;
  try {
    await clearPending(tabId);
    const settings = await getSettings();
    const host = hostOf(details.url);
    if (!host || !settings.protectionEnabled || isAllowlistedHost(host, settings.allowlist)) {
      await refreshBadgeForTab(tabId, details.url);
      return;
    }

    const approved = await pruneApproved(tabId);
    if (isApprovedHost(approved, host)) {
      await refreshBadgeForTab(tabId, details.url);
      return;
    }

    // في حال تجاوز تنقلٌ البوابة (مثل إرسال POST لرابط خارجي أو تنقل مخبّأ)،
    // نفحصه تلقائيًا ونعيد التوجيه للبوابة إذا كان خطرًا أو مشبوهًا.
    await setBadge(tabId, "scan", "Bouclier — vérification…");
    const scan = await scanUrlForUi(details.url, settings.lang, false);
    if (scan.ok) {
      await setBadgeFromResult(tabId, scan.result, settings.lang);
      const decision = decisionFor(scan.result, settings);
      if (decision === "open") return;
    } else {
      await setBadge(tabId, "unknown");
      if (settings.failMode === "allow") return;
    }

    let currentTab;
    try {
      currentTab = await chrome.tabs.get(tabId);
    } catch {
      return;
    }
    if (currentTab?.url !== details.url) return;

    await writePending(tabId, {
      url: details.url,
      at: Date.now(),
      nonce: crypto.randomUUID(),
      transitionType: details.transitionType,
      qualifiers: Array.isArray(details.transitionQualifiers)
        ? details.transitionQualifiers.slice(0, 8)
        : [],
    });
    await chrome.tabs.update(tabId, { url: gateUrl });
  } catch (error) {
    console.error("dir3_committed", error?.message ?? error);
  }
}

chrome.tabs.onRemoved.addListener((tabId) => {
  void enqueueTab(tabId, async () => {
    await cleanupTempRules(tabId);
    await clearPending(tabId);
  });
});

// ---------------------------------------------------------------------------
// البوابة
// ---------------------------------------------------------------------------

function sameNavTarget(leftUrl, rightUrl) {
  if (!leftUrl || !rightUrl) return false;
  return leftUrl.split("#")[0] === rightUrl.split("#")[0];
}

async function handleGateReady(message, sender) {
  const tabId = sender.tab?.id;
  if (!Number.isInteger(tabId)) {
    return { ok: false, code: "no_tab" };
  }
  if (typeof sender.tab?.url !== "string" || !sender.tab.url.startsWith(gateUrl)) {
    return { ok: false, code: "forbidden" };
  }

  const settings = await getSettings();
  const fallbackUrl =
    typeof message?.fallbackUrl === "string" &&
    isHttpUrl(message.fallbackUrl) &&
    !message.fallbackUrl.startsWith(gateUrl)
      ? message.fallbackUrl
      : null;

  let pending = await readPending(tabId);
  const pendingExpired =
    pending && (!Number.isFinite(pending.at) || Date.now() - pending.at > PENDING_TTL_MS);
  if (pendingExpired) {
    await clearPending(tabId);
    pending = null;
  }

  if (fallbackUrl && (!pending || !sameNavTarget(pending.url, fallbackUrl))) {
    pending = {
      url: fallbackUrl,
      at: Date.now(),
      nonce: crypto.randomUUID(),
      transitionType: "redirect_fallback",
      qualifiers: [],
    };
    await writePending(tabId, pending);
  }

  if (!pending) {
    return {
      ok: true,
      pending: null,
      expired: Boolean(pendingExpired),
      settings: publicSettings(settings),
      lang: settings.lang,
    };
  }

  pending.at = Date.now();
  await writePending(tabId, pending);
  await setBadge(tabId, "scan", "Bouclier — vérification…");

  return {
    ok: true,
    pending,
    expired: false,
    settings: publicSettings(settings),
    lang: settings.lang,
  };
}

async function handleGateScan(message, sender) {
  const tabId = sender.tab?.id;
  if (!Number.isInteger(tabId)) return { ok: false, code: "no_tab" };

  const settings = await getSettings();
  const pending = await readPending(tabId);
  if (!pending) return { ok: false, code: "expired", message: "" };
  if (!Number.isFinite(pending.at) || Date.now() - pending.at > PENDING_TTL_MS) {
    await clearPending(tabId);
    return { ok: false, code: "expired", message: "" };
  }
  if (typeof pending.nonce !== "string" || message?.nonce !== pending.nonce) {
    return { ok: false, code: "stale", message: "" };
  }

  pending.at = Date.now();
  await writePending(tabId, pending);

  const host = hostOf(pending.url);
  if (!host) return { ok: false, code: "invalid_url", message: "" };

  if (!settings.protectionEnabled) {
    const result = syntheticResult(host, "disabled");
    await setBadgeFromResult(tabId, result, settings.lang);
    return { ok: true, result, cached: true };
  }

  if (isAllowlistedHost(host, settings.allowlist)) {
    const result = syntheticResult(host, "allowlisted");
    await setBadgeFromResult(tabId, result, settings.lang);
    return { ok: true, result, cached: true };
  }

  const lang = message?.lang === "fr" ? "fr" : settings.lang;
  const target = scanTargetFor(pending.url);

  if (!message?.force) {
    const cached = await readCache(target.scanUrl, lang, target.scope);
    if (cached) {
      await setBadgeFromResult(tabId, cached, lang);
      return { ok: true, result: cached, cached: true };
    }
  }

  const scan = await fetchScan(target.scanUrl, lang);
  if (!scan.ok) {
    await setBadge(tabId, "unknown");
    return scan;
  }

  const result = summarizeScan(scan.data, {
    scope: target.scope,
    sensitive: target.sensitive,
    host,
    lang,
  });
  const stored = await writeCache(target.scanUrl, lang, result);
  await setBadgeFromResult(tabId, stored, lang);
  return { ok: true, result: stored, cached: false };
}

async function handleGateOpen(message, sender) {
  const tabId = sender.tab?.id;
  if (!Number.isInteger(tabId)) return { ok: false, code: "no_tab" };

  const settings = await getSettings();
  const pending = await readPending(tabId);
  if (!pending) return { ok: false, code: "expired" };
  if (!Number.isFinite(pending.at) || Date.now() - pending.at > PENDING_TTL_MS) {
    await clearPending(tabId);
    return { ok: false, code: "expired" };
  }
  if (typeof pending.nonce !== "string" || message?.nonce !== pending.nonce) {
    return { ok: false, code: "stale" };
  }

  const host = hostOf(pending.url);
  if (!host) return { ok: false, code: "invalid_url" };

  const lang = message?.lang === "fr" ? "fr" : settings.lang;
  const target = scanTargetFor(pending.url);
  const allowlisted = isAllowlistedHost(host, settings.allowlist);

  let result = null;
  if (!settings.protectionEnabled || allowlisted) {
    result = syntheticResult(host, settings.protectionEnabled ? "allowlisted" : "disabled");
  } else {
    result = await readCache(target.scanUrl, lang, target.scope);
  }

  const allowUnscanned =
    Boolean(message?.allowUnscanned) && settings.failMode !== "block";
  const allowBlocked = Boolean(message?.allowBlocked);
  const trustDomain = Boolean(message?.trustDomain);

  if (!result && !allowUnscanned) return { ok: false, code: "rescan" };

  if (result) {
    const decision = decisionFor(result, settings);
    const allowUnknown =
      Boolean(message?.allowUnknown) &&
      result.verdict === "unknown" &&
      settings.failMode === "ask";
    const allowDanger =
      (allowBlocked || trustDomain) &&
      (result.verdict === "high_risk" || result.verdict === "suspicious");

    if (decision !== "open" && !allowUnknown && !allowDanger) {
      return { ok: false, code: "blocked" };
    }
  }

  if (trustDomain) {
    const trustedDomain = normalizeDomain(host);
    if (trustedDomain && !settings.allowlist.includes(trustedDomain)) {
      await saveSettings({ allowlist: [...settings.allowlist, trustedDomain] }, lang);
    }
  }

  const hosts = hostsForResult(result, pending.url);
  if (hosts.length === 0) return { ok: false, code: "invalid_url" };

  let addedRules = [];
  try {
    addedRules = await addTempAllowRules(tabId, hosts);
    await chrome.tabs.update(tabId, { url: pending.url });
  } catch (error) {
    await removeSessionRules(addedRules.map((rule) => rule.id));
    console.error("dir3_gate_open", error?.message ?? error);
    return { ok: false, code: "open_failed" };
  }

  await clearPending(tabId);
  await setBadgeFromResult(tabId, result, lang);
  return { ok: true };
}

async function handleGateBack(sender) {
  const tabId = sender.tab?.id;
  if (!Number.isInteger(tabId)) return { ok: false, code: "no_tab" };

  await clearPending(tabId);
  await cleanupTempRules(tabId);
  await setBadge(tabId, "clear");

  try {
    await chrome.tabs.goBack(tabId);
    return { ok: true };
  } catch {
    try {
      const tab = await chrome.tabs.get(tabId);
      const windowTabs = await chrome.tabs.query({ windowId: tab.windowId });
      if (windowTabs.length > 1) {
        await chrome.tabs.remove(tabId);
        return { ok: true };
      }
      await chrome.tabs.update(tabId, { url: "https://dir3-web.vercel.app/" });
      return { ok: true };
    } catch {
      return { ok: false, code: "back_failed" };
    }
  }
}

async function handleGateClose(sender) {
  const tabId = sender.tab?.id;
  if (!Number.isInteger(tabId)) return { ok: false, code: "no_tab" };
  await clearPending(tabId);
  await cleanupTempRules(tabId);
  try {
    await chrome.tabs.remove(tabId);
    return { ok: true };
  } catch {
    return handleGateBack(sender);
  }
}

// ---------------------------------------------------------------------------
// رسائل الواجهات
// ---------------------------------------------------------------------------

async function handleTabStatus(message) {
  const tabId = Number(message?.tabId);
  if (!Number.isInteger(tabId)) return { ok: false, code: "no_tab" };

  let tab;
  try {
    tab = await chrome.tabs.get(tabId);
  } catch {
    return { ok: false, code: "no_tab" };
  }

  if (typeof tab.url === "string" && tab.url.startsWith(gateUrl)) {
    return { ok: true, status: null, reason: "gate", gate: true };
  }

  if (!isHttpUrl(tab.url)) {
    return { ok: true, status: null, reason: "not_http" };
  }

  const settings = await getSettings();
  const host = hostOf(tab.url);
  const target = scanTargetFor(tab.url);
  const cached = await readCache(target.scanUrl, settings.lang, target.scope);

  return {
    ok: true,
    host,
    result: cached,
    protectionEnabled: settings.protectionEnabled,
    blockSuspicious: settings.blockSuspicious,
    failMode: settings.failMode,
    allowlisted: isAllowlistedHost(host, settings.allowlist),
    lang: settings.lang,
  };
}

async function handleRecheckTab(message) {
  const tabId = Number(message?.tabId);
  if (!Number.isInteger(tabId)) return { ok: false, code: "no_tab" };

  let tab;
  try {
    tab = await chrome.tabs.get(tabId);
  } catch {
    return { ok: false, code: "no_tab" };
  }
  if (!isHttpUrl(tab.url)) return { ok: false, code: "not_http" };
  if (tab.url.startsWith(gateUrl)) return { ok: false, code: "gate" };

  await clearCacheForUrl(tab.url);
  await clearPending(tabId);
  await cleanupTempRules(tabId);
  await setBadge(tabId, "scan");

  const settings = await getSettings();
  const host = hostOf(tab.url);
  if (!settings.protectionEnabled || isAllowlistedHost(host, settings.allowlist)) {
    const res = await scanUrlForUi(tab.url, settings.lang, true);
    if (res.ok) await setBadgeFromResult(tabId, res.result, settings.lang);
    else await setBadge(tabId, "unknown");
    return { ok: res.ok, reloaded: false, result: res.result ?? null };
  }

  try {
    await chrome.tabs.reload(tabId);
    return { ok: true, reloaded: true };
  } catch {
    return { ok: false, code: "reload_failed" };
  }
}

async function handleOpenUrlAllowed(message) {
  const url = typeof message?.url === "string" ? message.url.trim() : "";
  if (!isHttpUrl(url)) return { ok: false, code: "invalid_url" };
  const hosts = hostsForResult(message?.result, url);
  if (hosts.length === 0) return { ok: false, code: "invalid_url" };

  let tab;
  try {
    tab = await chrome.tabs.create({ url: gateUrl });
    if (!Number.isInteger(tab?.id)) return { ok: false, code: "open_failed" };
    await addTempAllowRules(tab.id, hosts);
    await chrome.tabs.update(tab.id, { url });
    if (message?.result) {
      const settings = await getSettings();
      await setBadgeFromResult(tab.id, message.result, settings.lang);
    }
    return { ok: true };
  } catch (error) {
    if (Number.isInteger(tab?.id)) {
      await cleanupTempRules(tab.id);
    }
    console.error("dir3_open_url_allowed", error?.message ?? error);
    return { ok: false, code: "open_failed" };
  }
}

async function handleAllowDomain(message, allow) {
  const domain = normalizeDomain(message?.domain);
  if (!domain) return { ok: false, code: "invalid_domain" };
  const current = await getSettings();
  const nextList = allow
    ? current.allowlist.includes(domain)
      ? current.allowlist
      : [...current.allowlist, domain]
    : current.allowlist.filter((item) => item !== domain);
  const saved = await saveSettings({ allowlist: nextList }, current.lang);
  return {
    ok: true,
    domain,
    allowlist: saved.allowlist,
    settings: publicSettings(saved),
  };
}

async function handleMessage(message, sender) {
  await ensureReady();
  if (sender?.id !== chrome.runtime.id) {
    return { ok: false, code: "forbidden" };
  }

  switch (message?.type) {
    case "gate_ready":
      return enqueueTab(sender.tab?.id, () => handleGateReady(message, sender));
    case "gate_scan":
      return enqueueTab(sender.tab?.id, () => handleGateScan(message, sender));
    case "gate_open":
      return enqueueTab(sender.tab?.id, () => handleGateOpen(message, sender));
    case "gate_back":
      return enqueueTab(sender.tab?.id, () => handleGateBack(sender));
    case "gate_close":
      return enqueueTab(sender.tab?.id, () => handleGateClose(sender));
    case "scan_url": {
      const url = typeof message.url === "string" ? message.url.trim() : "";
      if (!isHttpUrl(url)) return { ok: false, code: "invalid_url", message: "" };
      const settings = await getSettings();
      const lang = message.lang === "fr" ? "fr" : settings.lang;
      const res = await scanUrlForUi(url, lang, Boolean(message.force));
      if (res.ok && Number.isInteger(message.tabId)) {
        await setBadgeFromResult(message.tabId, res.result, lang);
      }
      return res;
    }
    case "tab_status":
      return handleTabStatus(message);
    case "recheck_tab":
      return handleRecheckTab(message);
    case "allow_domain":
      return handleAllowDomain(message, true);
    case "remove_allow_domain":
      return handleAllowDomain(message, false);
    case "open_url_allowed":
      return handleOpenUrlAllowed(message);
    case "get_settings": {
      const settings = await getSettings();
      return { ok: true, settings: publicSettings(settings), lang: settings.lang, allowlist: settings.allowlist };
    }
    case "save_settings": {
      const saved = await saveSettings(message.settings, message.lang);
      return {
        ok: true,
        settings: publicSettings(saved),
        lang: saved.lang,
        allowlist: saved.allowlist,
      };
    }
    case "reset_settings": {
      const saved = await saveSettings(DEFAULT_SETTINGS, "fr");
      return {
        ok: true,
        settings: publicSettings(saved),
        lang: saved.lang,
        allowlist: saved.allowlist,
      };
    }
    case "set_lang": {
      const lang = message.lang === "fr" ? "fr" : "ar";
      await chrome.storage.local.set({ lang });
      await syncContextMenus(lang);
      return { ok: true, lang };
    }
    case "clear_cache": {
      const count = await clearAllCache();
      return { ok: true, count };
    }
    default:
      return { ok: false, code: "unknown_message" };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message, sender)
    .then(sendResponse)
    .catch((error) => {
      console.error("dir3_message", error?.message ?? error);
      sendResponse({ ok: false, code: "internal" });
    });
  return true;
});

// ---------------------------------------------------------------------------
// التثبيت والتشغيل
// ---------------------------------------------------------------------------

async function initWorker() {
  await ensureDefaults();
  const settings = await getSettings();
  await syncDynamicRules(settings);
  await syncContextMenus(settings.lang);

  try {
    await chrome.storage.session.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
  } catch {
    // متاح في الإصدارات الحديثة فقط.
  }
}

async function setup() {
  readyPromise = initWorker();
  await readyPromise;
  await reconcileSession();
}

chrome.runtime.onInstalled.addListener(() => {
  setup().catch((error) => console.error("dir3_setup", error?.message ?? error));
});

chrome.runtime.onStartup.addListener(() => {
  setup().catch((error) => console.error("dir3_startup", error?.message ?? error));
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.settings) {
    syncDynamicRules().catch((error) =>
      console.error("dir3_settings_rules", error?.message ?? error),
    );
  }
  if (changes.lang) {
    syncContextMenus("fr").catch((error) =>
      console.error("dir3_settings_menus", error?.message ?? error),
    );
  }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  void ensureReady().then(() => {
    if (info.menuItemId === "dir3-open-link" && isHttpUrl(info.linkUrl)) {
      chrome.tabs.create({ url: info.linkUrl }).catch((error) =>
        console.error("dir3_menu_open", error?.message ?? error),
      );
      return;
    }
    if (info.menuItemId === "dir3-recheck" && Number.isInteger(tab?.id)) {
      handleRecheckTab({ tabId: tab.id }).catch((error) =>
        console.error("dir3_menu_recheck", error?.message ?? error),
      );
    }
  });
});
