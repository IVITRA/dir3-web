import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildGateRule,
  buildTempAllowRule,
  confidenceLabel,
  decisionFor,
  hostsForResult,
  normalizeSettings,
  verdictLabel,
} from "../browser-extension/rules.js";

type Listener<T extends unknown[] = unknown[]> = (...args: T) => void;

function createChromeMock() {
  const localData: Record<string, unknown> = {};
  const sessionData: Record<string, unknown> = {};
  let dynamicRules: Array<{ id: number; [k: string]: unknown }> = [];
  let sessionRules: Array<{ id: number; [k: string]: unknown }> = [];
  const tabs = new Map<number, { id: number; url: string; windowId: number }>([
    [1, { id: 1, url: "https://start.example/", windowId: 1 }],
  ]);
  let nextTabId = 2;

  const listeners = {
    beforeNavigate: [] as Listener[],
    committed: [] as Listener[],
    tabRemoved: [] as Listener[],
    message: [] as Listener[],
    installed: [] as Listener[],
    startup: [] as Listener[],
    storageChanged: [] as Listener[],
    contextMenusClicked: [] as Listener[],
  };

  const chromeMock = {
    runtime: {
      id: "test-ext-id",
      lastError: null as { message: string } | null,
      getURL: (path: string) => `chrome-extension://test-ext-id/${path}`,
      onMessage: { addListener: (fn: Listener) => listeners.message.push(fn) },
      onInstalled: { addListener: (fn: Listener) => listeners.installed.push(fn) },
      onStartup: { addListener: (fn: Listener) => listeners.startup.push(fn) },
    },
    storage: {
      local: {
        get: async (keys: string | string[] | null) => {
          if (keys === null) return { ...localData };
          const list = Array.isArray(keys) ? keys : [keys];
          const out: Record<string, unknown> = {};
          for (const key of list) {
            if (key in localData) out[key] = localData[key];
          }
          return out;
        },
        set: async (items: Record<string, unknown>) => {
          const changes: Record<string, { oldValue: unknown; newValue: unknown }> = {};
          for (const [k, v] of Object.entries(items)) {
            changes[k] = { oldValue: localData[k], newValue: v };
            localData[k] = v;
          }
          for (const fn of listeners.storageChanged) fn(changes, "local");
        },
      },
      session: {
        setAccessLevel: async () => {},
        get: async (keys: string | string[] | null) => {
          if (keys === null) return { ...sessionData };
          const list = Array.isArray(keys) ? keys : [keys];
          const out: Record<string, unknown> = {};
          for (const key of list) {
            if (key in sessionData) out[key] = sessionData[key];
          }
          return out;
        },
        set: async (items: Record<string, unknown>) => {
          Object.assign(sessionData, items);
        },
        remove: async (keys: string | string[]) => {
          for (const k of Array.isArray(keys) ? keys : [keys]) {
            delete sessionData[k];
          }
        },
      },
      onChanged: { addListener: (fn: Listener) => listeners.storageChanged.push(fn) },
    },
    declarativeNetRequest: {
      getDynamicRules: async () => [...dynamicRules],
      updateDynamicRules: async ({
        removeRuleIds = [],
        addRules = [],
      }: {
        removeRuleIds?: number[];
        addRules?: Array<{ id: number }>;
      }) => {
        const removeSet = new Set(removeRuleIds);
        dynamicRules = dynamicRules.filter((r) => !removeSet.has(r.id));
        dynamicRules.push(...addRules);
      },
      getSessionRules: async () => [...sessionRules],
      updateSessionRules: async ({
        removeRuleIds = [],
        addRules = [],
      }: {
        removeRuleIds?: number[];
        addRules?: Array<{ id: number }>;
      }) => {
        const removeSet = new Set(removeRuleIds);
        sessionRules = sessionRules.filter((r) => !removeSet.has(r.id));
        sessionRules.push(...addRules);
      },
    },
    webNavigation: {
      onBeforeNavigate: { addListener: (fn: Listener) => listeners.beforeNavigate.push(fn) },
      onCommitted: { addListener: (fn: Listener) => listeners.committed.push(fn) },
    },
    tabs: {
      onRemoved: { addListener: (fn: Listener) => listeners.tabRemoved.push(fn) },
      get: async (tabId: number) => {
        const tab = tabs.get(tabId);
        if (!tab) throw new Error("no_tab");
        return { ...tab };
      },
      query: async () => [...tabs.values()],
      create: async ({ url }: { url: string }) => {
        const id = nextTabId++;
        const tab = { id, url, windowId: 1 };
        tabs.set(id, tab);
        return { ...tab };
      },
      update: async (tabId: number, { url }: { url: string }) => {
        const existing = tabs.get(tabId);
        if (!existing) throw new Error("no_tab");
        existing.url = url;
        return { ...existing };
      },
      remove: async (tabId: number) => {
        tabs.delete(tabId);
        for (const fn of listeners.tabRemoved) fn(tabId);
      },
      goBack: async () => {
        throw new Error("no_history");
      },
      reload: async () => {},
    },
    action: {
      setBadgeText: async () => {},
      setBadgeBackgroundColor: async () => {},
      setTitle: async () => {},
    },
    contextMenus: {
      removeAll: (cb: () => void) => cb(),
      create: (_props: unknown, cb: () => void) => cb(),
      onClicked: { addListener: (fn: Listener) => listeners.contextMenusClicked.push(fn) },
    },
  };

  function sendMessage(message: unknown, tabId = 1, tabUrl?: string) {
    return new Promise<Record<string, unknown>>((resolve) => {
      const tab = tabs.get(tabId);
      const sender = {
        id: "test-ext-id",
        tab: tab ? { ...tab, url: tabUrl ?? tab.url } : undefined,
      };
      for (const fn of listeners.message) {
        fn(message, sender, resolve);
      }
    });
  }

  return {
    chromeMock,
    listeners,
    sessionData,
    localData,
    tabs,
    getDynamicRules: () => dynamicRules,
    getSessionRules: () => sessionRules,
    sendMessage,
  };
}

describe("browser-extension rules.js", () => {
  it("builds regexSubstitution gate rule when gateUrl is provided", () => {
    const rule = buildGateRule("chrome-extension://abc/gate.html");
    expect(rule.action.type).toBe("redirect");
    expect(rule.action.redirect.regexSubstitution).toBe(
      "chrome-extension://abc/gate.html#\\0",
    );
  });

  it("supports IPv6 hosts in temp allow rules and hostsForResult", () => {
    const hosts = hostsForResult(
      { domain: "localhost", finalHost: "", redirectHosts: [] },
      "http://[::1]:3000/test",
    );
    expect(hosts).toEqual(["[::1]"]);
    const rule = buildTempAllowRule(1000, 1, "[::1]");
    expect(rule.condition.regexFilter).toContain("\\[::1\\]");
  });

  it("returns labels in requested language", () => {
    expect(verdictLabel("high_risk", "fr")).toBe("Risque élevé");
    expect(verdictLabel("high_risk", "ar")).toBe("خطر مرتفع");
    expect(confidenceLabel("high", "ar")).toBe("ثقة عالية");
  });

  it("enforces blocking policy correctly", () => {
    const settings = normalizeSettings({ protectionEnabled: true, blockSuspicious: true, failMode: "ask" });
    expect(decisionFor({ verdict: "high_risk" }, settings)).toBe("block");
    expect(decisionFor({ verdict: "suspicious" }, settings)).toBe("block");
    expect(decisionFor({ verdict: "no_indicators" }, settings)).toBe("open");
    expect(decisionFor({ verdict: "unknown" }, settings)).toBe("ask");
  });
});

describe("browser-extension background.js", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it("automatically scans on navigation, blocks dangerous sites, and lets user allow them", async () => {
    const mock = createChromeMock();
    vi.stubGlobal("chrome", mock.chromeMock);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          verdict: "high_risk",
          score: 92,
          confidence: "high",
          domain: "evil-phish.xyz",
          reasons: [
            {
              code: "brand_mismatch",
              text: "Domaine suspect détecté.",
              weight: 40,
              category: "identity",
              severity: "high",
            },
          ],
          actions: [],
          details: { finalUrl: "https://evil-phish.xyz/login", redirects: [] },
        }),
      })),
    );

    await import("../browser-extension/background.js");
    for (const fn of mock.listeners.installed) fn();
    await new Promise((r) => setTimeout(r, 20));

    // User navigates to a dangerous site -> DNR redirects tab to gate.html
    for (const fn of mock.listeners.beforeNavigate) {
      fn({
        tabId: 1,
        frameId: 0,
        url: "https://evil-phish.xyz/login",
        transitionType: "link",
      });
    }
    await mock.chromeMock.tabs.update(1, {
      url: "chrome-extension://test-ext-id/gate.html#https://evil-phish.xyz/login",
    });

    const ready = await mock.sendMessage({
      type: "gate_ready",
      fallbackUrl: "https://evil-phish.xyz/login",
    });
    expect(ready.ok).toBe(true);
    const pending = ready.pending as { url: string; nonce: string };
    expect(pending.url).toBe("https://evil-phish.xyz/login");

    const scan = await mock.sendMessage({
      type: "gate_scan",
      lang: "fr",
      nonce: pending.nonce,
    });
    expect(scan.ok).toBe(true);
    expect((scan.result as { verdict: string }).verdict).toBe("high_risk");

    // Normal gate_open without override MUST be blocked
    const blockedOpen = await mock.sendMessage({
      type: "gate_open",
      lang: "fr",
      nonce: pending.nonce,
    });
    expect(blockedOpen).toEqual({ ok: false, code: "blocked" });

    // User chooses "Continuer quand même" -> allowed for this tab!
    const overrideOpen = await mock.sendMessage({
      type: "gate_open",
      lang: "fr",
      nonce: pending.nonce,
      allowBlocked: true,
    });
    expect(overrideOpen).toEqual({ ok: true });
    expect(mock.tabs.get(1)?.url).toBe("https://evil-phish.xyz/login");
    expect(mock.getSessionRules().length).toBeGreaterThan(0);
  });

  it("supports permanent allowlisting from blocked gate (trustDomain)", async () => {
    const mock = createChromeMock();
    vi.stubGlobal("chrome", mock.chromeMock);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          verdict: "suspicious",
          score: 55,
          confidence: "medium",
          domain: "custom-app.example",
          reasons: [],
          actions: [],
          details: { redirects: [] },
        }),
      })),
    );

    await import("../browser-extension/background.js");
    for (const fn of mock.listeners.installed) fn();
    await new Promise((r) => setTimeout(r, 20));

    await mock.chromeMock.tabs.update(1, {
      url: "chrome-extension://test-ext-id/gate.html",
    });

    // Simulate HTTP 302 redirect fallback where onBeforeNavigate did not fire
    const ready = await mock.sendMessage({
      type: "gate_ready",
      fallbackUrl: "https://app.custom-app.example/dashboard",
    });
    const pending = ready.pending as { nonce: string };
    await mock.sendMessage({ type: "gate_scan", lang: "fr", nonce: pending.nonce });

    const trustedOpen = await mock.sendMessage({
      type: "gate_open",
      lang: "fr",
      nonce: pending.nonce,
      allowBlocked: true,
      trustDomain: true,
    });
    expect(trustedOpen).toEqual({ ok: true });
    expect(mock.tabs.get(1)?.url).toBe("https://app.custom-app.example/dashboard");

    const settingsRes = await mock.sendMessage({ type: "get_settings" });
    expect(settingsRes.allowlist).toContain("app.custom-app.example");
    expect(
      mock.getDynamicRules().some((r) => {
        const cond = r.condition as { urlFilter?: string } | undefined;
        return cond?.urlFilter === "||app.custom-app.example^";
      }),
    ).toBe(true);
  });

  it("scans unapproved onCommitted navigations and redirects dangerous pages to gate", async () => {
    const mock = createChromeMock();
    vi.stubGlobal("chrome", mock.chromeMock);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          verdict: "high_risk",
          score: 88,
          confidence: "high",
          domain: "post-phish.example",
          reasons: [],
          actions: [],
          details: { redirects: [] },
        }),
      })),
    );

    await import("../browser-extension/background.js");
    for (const fn of mock.listeners.installed) fn();
    await new Promise((r) => setTimeout(r, 20));

    // Simulate POST form submission landing directly without DNR gate
    await mock.chromeMock.tabs.update(1, { url: "https://post-phish.example/submit" });
    for (const fn of mock.listeners.committed) {
      fn({
        tabId: 1,
        frameId: 0,
        url: "https://post-phish.example/submit",
        transitionType: "form_submit",
      });
    }
    await new Promise((r) => setTimeout(r, 40));

    expect(mock.tabs.get(1)?.url).toBe("chrome-extension://test-ext-id/gate.html");
  });

  it("opens safe sites automatically and supports open_url_allowed / allow_domain", async () => {
    const mock = createChromeMock();
    vi.stubGlobal("chrome", mock.chromeMock);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          verdict: "no_indicators",
          score: 0,
          confidence: "high",
          domain: "safe-site.example",
          reasons: [],
          actions: [],
          details: { finalUrl: "https://safe-site.example/", redirects: [] },
        }),
      })),
    );

    await import("../browser-extension/background.js");
    for (const fn of mock.listeners.installed) fn();
    await new Promise((r) => setTimeout(r, 20));

    for (const fn of mock.listeners.beforeNavigate) {
      fn({
        tabId: 1,
        frameId: 0,
        url: "https://safe-site.example/",
        transitionType: "typed",
      });
    }
    await mock.chromeMock.tabs.update(1, {
      url: "chrome-extension://test-ext-id/gate.html#https://safe-site.example/",
    });

    const ready = await mock.sendMessage({
      type: "gate_ready",
      fallbackUrl: "https://safe-site.example/",
    });
    const pending = ready.pending as { nonce: string };
    const scan = await mock.sendMessage({
      type: "gate_scan",
      lang: "fr",
      nonce: pending.nonce,
    });
    expect(scan.ok).toBe(true);
    expect((scan.result as { verdict: string }).verdict).toBe("no_indicators");

    const openRes = await mock.sendMessage({
      type: "gate_open",
      lang: "fr",
      nonce: pending.nonce,
    });
    expect(openRes).toEqual({ ok: true });
    expect(mock.tabs.get(1)?.url).toBe("https://safe-site.example/");

    // Popup allow_domain / remove_allow_domain / open_url_allowed
    const allowRes = await mock.sendMessage({
      type: "allow_domain",
      domain: "https://www.manual.example/path",
    });
    expect(allowRes.ok).toBe(true);
    expect(allowRes.allowlist).toContain("manual.example");

    const removeRes = await mock.sendMessage({
      type: "remove_allow_domain",
      domain: "manual.example",
    });
    expect(removeRes.ok).toBe(true);
    expect(removeRes.allowlist).not.toContain("manual.example");

    const openAllowed = await mock.sendMessage({
      type: "open_url_allowed",
      url: "https://risky-popup.example/login",
      result: { verdict: "high_risk", score: 90, domain: "risky-popup.example", redirectHosts: [] },
    });
    expect(openAllowed).toEqual({ ok: true });
    expect(mock.tabs.get(2)?.url).toBe("https://risky-popup.example/login");
  });
});
