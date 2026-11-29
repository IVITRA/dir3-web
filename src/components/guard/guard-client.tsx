"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  Image as ImageIcon,
  ImageUp,
  Info,
  Link2,
  Loader2,
  Lock,
  Monitor,
  MonitorOff,
  Pause,
  Play,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Square,
  TriangleAlert,
  Volume2,
  X,
} from "lucide-react";
import { AlertOverlay } from "./alert-overlay";
import {
  captureImageFile,
  captureVideoFrame,
  signatureDistance,
} from "@/lib/guard/frame";
import { analyzeLocally } from "@/lib/guard/heuristics";
import {
  recognizeFrame,
  setOcrProgressListener,
  terminateOcr,
  warmupOcr,
} from "@/lib/guard/ocr";
import { detectOwnSite } from "@/lib/guard/self-site";
import type { GuardAlert, GuardApiResponse } from "@/lib/guard/types";
import { extractSharedUrl } from "@/lib/scan/share";
import { triggerHaptic } from "@/lib/haptics";
import { useLanguage } from "@/components/language-provider";
import { pick, type Lang } from "@/lib/i18n";

type GuardMode = "live" | "screenshot";

interface ScreenshotResult {
  image: string;
  safe: boolean;
  summary: string;
  sentence: string;
  extractedUrl: string | null;
  source: "gemini" | "local";
  confidence: number;
}

type GuardStatus = "idle" | "starting" | "watching" | "paused" | "stopped";

type OcrStage = "idle" | "loading" | "reading" | "ready" | "error";

interface ActivityItem {
  id: string;
  at: number;
  score: number;
  signals: string[];
  status: "safe" | "ignored" | "checking" | "checked" | "risk" | "error";
  note: string;
}

interface Banner {
  tone: "red" | "amber" | "slate";
  title: string;
  text: string;
  risk?: GuardAlert;
}

const bannerMeta: Record<Banner["tone"], string> = {
  red: "border-red-200 bg-red-50 text-red-900",
  amber: "border-amber-200 bg-amber-50 text-amber-900",
  slate: "border-slate-200 bg-slate-50 text-slate-700",
};

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatTime(value: number, lang: Lang): string {
  try {
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-SA" : "fr-FR", {
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

function formatInterval(seconds: number, lang: Lang): string {
  if (lang === "fr") {
    if (seconds === 0.5) return "0,5 s";
    if (seconds === 1) return "1 s";
    return `${seconds} s`;
  }
  if (seconds === 0.5) return "نصف ثانية";
  if (seconds === 1) return "ثانية واحدة";
  if (seconds === 2) return "ثانيتين";
  return `${seconds} ثوانٍ`;
}

export function GuardClient({ initialShared = "" }: { initialShared?: string }) {
  const { lang } = useLanguage();
  const router = useRouter();
  const [mode, setMode] = useState<GuardMode>(initialShared ? "screenshot" : "live");
  const [canShareScreen, setCanShareScreen] = useState(true);
  const [status, setStatus] = useState<GuardStatus>("idle");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [activeAlert, setActiveAlert] = useState<GuardAlert | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [ocrStage, setOcrStage] = useState<OcrStage>("idle");
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrSize, setOcrSize] = useState<string | null>(null);
  const [ocrConfidence, setOcrConfidence] = useState(0);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [intervalSec, setIntervalSec] = useState(1);
  const [sensitivity, setSensitivity] = useState<"balanced" | "strict">("balanced");
  const [stats, setStats] = useState({
    frames: 0,
    localChecks: 0,
    geminiCalls: 0,
    alerts: 0,
  });
  const [screenshotBusy, setScreenshotBusy] = useState(false);
  const [screenshotStage, setScreenshotStage] = useState<string | null>(null);
  const [screenshotError, setScreenshotError] = useState<string | null>(null);
  const [screenshotResult, setScreenshotResult] = useState<ScreenshotResult | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sharedHandledRef = useRef(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionRef = useRef(0);
  const busyRef = useRef(false);
  const lastSignatureRef = useRef<string | null>(null);
  const lastGeminiKeyRef = useRef<string | null>(null);
  const lastGeminiAtRef = useRef(0);
  const lastAlertSignatureRef = useRef<string | null>(null);
  const lastAlertAtRef = useRef(0);
  const lastIgnoredAtRef = useRef(0);
  const lastRiskRef = useRef<GuardAlert | null>(null);
  const repeatTimerRef = useRef<number | null>(null);
  const repeatCountRef = useRef(0);
  const mutedUntilRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const statusMeta: Record<GuardStatus, { label: string; className: string }> = {
    idle: {
      label: pick(lang, "Inactif", "غير مفعّل"),
      className: "bg-slate-100 text-slate-600",
    },
    starting: {
      label: pick(lang, "Démarrage", "جارٍ البدء"),
      className: "bg-amber-100 text-amber-800",
    },
    watching: {
      label: pick(lang, "Surveillance active", "يراقب الآن"),
      className: "bg-emerald-100 text-emerald-700",
    },
    paused: {
      label: pick(lang, "En pause", "متوقف مؤقتًا"),
      className: "bg-amber-100 text-amber-800",
    },
    stopped: {
      label: pick(lang, "Arrêté", "توقف"),
      className: "bg-slate-100 text-slate-600",
    },
  };

  const activityMeta: Record<
    ActivityItem["status"],
    { label: string; className: string; dot: string }
  > = {
    safe: {
      label: pick(lang, "RAS", "لا إشارات"),
      className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
      dot: "bg-emerald-500",
    },
    ignored: {
      label: pick(lang, "Ignorée", "تم تجاهلها"),
      className: "bg-slate-50 text-slate-500 ring-slate-200",
      dot: "bg-slate-300",
    },
    checking: {
      label: pick(lang, "Analyse...", "جارٍ التحقق"),
      className: "bg-amber-50 text-amber-800 ring-amber-200",
      dot: "bg-amber-500",
    },
    checked: {
      label: pick(lang, "Gemini : RAS", "Gemini: لا خطر"),
      className: "bg-slate-50 text-slate-600 ring-slate-200",
      dot: "bg-slate-400",
    },
    risk: {
      label: pick(lang, "Risque détecté", "خطر محتمل"),
      className: "bg-red-50 text-red-700 ring-red-200",
      dot: "bg-red-500",
    },
    error: {
      label: pick(lang, "Erreur vérif.", "تعذّر التحقق"),
      className: "bg-orange-50 text-orange-700 ring-orange-200",
      dot: "bg-orange-500",
    },
  };

  const OCR_LABELS: Record<OcrStage, string> = {
    idle: pick(lang, "Inactif", "غير مهيأ"),
    loading: pick(lang, "Chargement OCR", "تحميل محرك القراءة"),
    reading: pick(lang, "Lecture du texte", "يقرأ النص"),
    ready: pick(lang, "Prêt", "جاهز"),
    error: pick(lang, "Erreur OCR", "تعذّر التحميل"),
  };

  const addActivity = useCallback(
    (item: Omit<ActivityItem, "id" | "at">): string => {
      const id = newId();
      setActivity((previous) =>
        [{ ...item, id, at: Date.now() }, ...previous].slice(0, 6),
      );
      return id;
    },
    [],
  );

  const updateActivity = useCallback(
    (id: string, patch: Partial<Omit<ActivityItem, "id" | "at">>) => {
      setActivity((previous) =>
        previous.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      );
    },
    [],
  );

  const ensureAudio = useCallback(() => {
    if (audioCtxRef.current) return;
    try {
      const AudioCtor =
        window.AudioContext ??
        (
          window as unknown as {
            webkitAudioContext?: typeof AudioContext;
          }
        ).webkitAudioContext;
      if (AudioCtor) audioCtxRef.current = new AudioCtor();
    } catch {
      // audio optional
    }
  }, []);

  const playAlarm = useCallback(() => {
    const context = audioCtxRef.current;
    if (!context) return;

    void context.resume().catch(() => {});
    const start = context.currentTime + 0.02;

    [0, 0.22, 0.44].forEach((offset, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.value = index === 1 ? 740 : 880;
      gain.gain.setValueAtTime(0.0001, start + offset);
      gain.gain.exponentialRampToValueAtTime(0.16, start + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.18);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start + offset);
      oscillator.stop(start + offset + 0.2);
    });
  }, []);

  const sendNotification = useCallback(
    (risk: GuardAlert) => {
      if (
        typeof window === "undefined" ||
        !("Notification" in window) ||
        Notification.permission !== "granted"
      ) {
        return;
      }

      try {
        const notification = new Notification(
          pick(lang, "Bouclier : Stop ! Risque d'arnaque", "دِرع: توقف! احتمال احتيال"),
          {
            body:
              risk.sentence ||
              risk.reason ||
              pick(
                lang,
                "La capture contient des signaux suspects.",
                "لقطة الشاشة تحتوي إشارات خطر.",
              ),
            icon: "/icons/icon-192.png",
            tag: "dir3-guard-risk",
            requireInteraction: true,
          },
        );

        notification.onclick = () => {
          window.focus();
          setActiveAlert(risk);
          notification.close();
        };
      } catch {
        // notification blocked
      }
    },
    [lang],
  );

  const startRepeatTimer = useCallback(() => {
    if (repeatTimerRef.current) {
      window.clearInterval(repeatTimerRef.current);
    }

    repeatCountRef.current = 0;
    repeatTimerRef.current = window.setInterval(() => {
      if (Date.now() < mutedUntilRef.current) return;

      const risk = lastRiskRef.current;
      if (!risk) return;

      if (repeatCountRef.current >= 3) {
        if (repeatTimerRef.current) {
          window.clearInterval(repeatTimerRef.current);
          repeatTimerRef.current = null;
        }
        return;
      }

      repeatCountRef.current += 1;
      setActiveAlert(risk);
      playAlarm();
      sendNotification(risk);
    }, 20_000);
  }, [playAlarm, sendNotification]);

  const triggerAlert = useCallback(
    (alert: Omit<GuardAlert, "id" | "at">) => {
      const full: GuardAlert = {
        ...alert,
        id: newId(),
        at: Date.now(),
      };

      lastRiskRef.current = full;
      lastAlertAtRef.current = Date.now();
      setActiveAlert(full);
      setBanner(null);
      setStats((previous) => ({
        ...previous,
        alerts: previous.alerts + 1,
      }));

      playAlarm();
      sendNotification(full);
      navigator.vibrate?.([300, 120, 300, 120, 300]);
      startRepeatTimer();
    },
    [playAlarm, sendNotification, startRepeatTimer],
  );

  const stopGuard = useCallback(() => {
    sessionRef.current += 1;
    busyRef.current = false;

    if (repeatTimerRef.current) {
      window.clearInterval(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }

    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    void terminateOcr();

    lastSignatureRef.current = null;
    lastGeminiKeyRef.current = null;
    lastGeminiAtRef.current = 0;
    lastRiskRef.current = null;
    lastAlertSignatureRef.current = null;
    lastAlertAtRef.current = 0;
    repeatCountRef.current = 0;
    mutedUntilRef.current = 0;

    setActiveAlert(null);
    setStatus("stopped");
    setOcrStage("idle");
    setOcrProgress(0);
    setBanner(null);
  }, []);

  useEffect(() => {
    return () => {
      sessionRef.current += 1;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (repeatTimerRef.current) {
        window.clearInterval(repeatTimerRef.current);
      }
      void terminateOcr();
    };
  }, []);

  const analyzeScreenshotBlob = useCallback(
    async (blob: Blob) => {
      setScreenshotBusy(true);
      setScreenshotError(null);
      setScreenshotResult(null);
      setScreenshotStage(
        pick(lang, "Préparation de la capture...", "تجهيز اللقطة..."),
      );

      const frame = await captureImageFile(blob);
      if (!frame) {
        setScreenshotBusy(false);
        setScreenshotStage(null);
        setScreenshotError(
          pick(
            lang,
            "Impossible de lire cette image. Essayez une capture PNG ou JPG.",
            "تعذّرت قراءة هذه الصورة. جرّب لقطة PNG أو JPG.",
          ),
        );
        return;
      }

      setStats((previous) => ({ ...previous, frames: previous.frames + 1 }));
      setScreenshotStage(
        pick(lang, "Lecture OCR locale du texte...", "قراءة النص محليًا..."),
      );

      let text = "";
      let confidence = 0;
      try {
        setOcrStage("reading");
        setOcrProgressListener(({ progress }) => {
          setOcrProgress(progress);
        });
        const ocr = await recognizeFrame(frame.ocrCanvas);
        text = ocr.text;
        confidence = ocr.confidence;
        setOcrStage("ready");
        setOcrProgress(1);
        setOcrConfidence(Math.round(confidence));
      } catch {
        setOcrStage("error");
        setScreenshotBusy(false);
        setScreenshotStage(null);
        setScreenshotError(
          pick(
            lang,
            "Échec de lecture locale OCR. Réessayez avec une capture plus nette.",
            "تعذّر تشغيل القراءة المحلية. جرّب لقطة أوضح.",
          ),
        );
        return;
      } finally {
        setOcrProgressListener(null);
      }

      const local = analyzeLocally(text, confidence);
      const extractedUrl = extractSharedUrl({ text });
      const signalLabels = local.signals.map((signal) => signal.phrase);

      setStats((previous) => ({
        ...previous,
        localChecks: previous.localChecks + 1,
      }));

      setScreenshotStage(
        pick(lang, "Vérification contextuelle Gemini...", "التحقق من السياق عبر Gemini..."),
      );

      const activityId = addActivity({
        score: local.score,
        signals: signalLabels,
        status: "checking",
        note:
          local.sentence ||
          pick(lang, "Analyse d'une capture importée.", "تحليل لقطة مرفوعة."),
      });

      setStats((previous) => ({
        ...previous,
        geminiCalls: previous.geminiCalls + 1,
      }));

      try {
        const response = await fetch("/api/guard/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: frame.dataUrl,
            text: text.slice(0, 4_500),
            localSignals: signalLabels.slice(0, 12),
            localScore: local.score,
            lang,
          }),
          signal: AbortSignal.timeout(30_000),
        });

        let payload: GuardApiResponse = {};
        try {
          payload = (await response.json()) as GuardApiResponse;
        } catch {
          payload = {};
        }

        if (response.ok && payload.analysis) {
          const analysis = payload.analysis;
          const isThreat =
            analysis.scam &&
            (analysis.risk === "high" || analysis.risk === "medium");

          if (isThreat) {
            updateActivity(activityId, {
              status: "risk",
              note: analysis.reason || analysis.sentence,
            });
            triggerHaptic([160, 70, 160]);
            triggerAlert({
              image: frame.dataUrl,
              sentence: analysis.sentence || local.sentence,
              reason: analysis.reason,
              action: analysis.action,
              risk: analysis.risk,
              confidence: analysis.confidence,
              source: "gemini",
              scam: true,
            });
            setScreenshotResult({
              image: frame.dataUrl,
              safe: false,
              summary:
                analysis.reason ||
                pick(lang, "Risque d'arnaque détecté.", "تم رصد مؤشرات احتيال."),
              sentence: analysis.sentence || local.sentence,
              extractedUrl,
              source: "gemini",
              confidence: analysis.confidence,
            });
          } else {
            updateActivity(activityId, {
              status: "checked",
              note:
                analysis.reason ||
                pick(
                  lang,
                  "Aucun contexte d'arnaque confirmé.",
                  "لم يظهر سياق احتيال واضح.",
                ),
            });
            triggerHaptic(30);
            setScreenshotResult({
              image: frame.dataUrl,
              safe: true,
              summary:
                analysis.reason ||
                pick(
                  lang,
                  "Aucun indice clair d'arnaque détecté sur cette capture.",
                  "لم نجد مؤشرات احتيال واضحة في هذه اللقطة.",
                ),
              sentence: analysis.sentence || local.sentence,
              extractedUrl,
              source: "gemini",
              confidence: analysis.confidence,
            });
          }
          return;
        }
      } catch {
        // fallback below
      } finally {
        setScreenshotBusy(false);
        setScreenshotStage(null);
      }

      if (local.score >= 55) {
        updateActivity(activityId, {
          status: "risk",
          note:
            local.sentence ||
            pick(lang, "Signaux locaux forts.", "إشارات محلية قوية."),
        });
        triggerHaptic([140, 70, 140]);
        const reason = pick(
          lang,
          "Signaux locaux forts détectés alors que Gemini est indisponible.",
          "إشارات محلية قوية وتعذّر التحقق السحابي الآن.",
        );
        triggerAlert({
          image: frame.dataUrl,
          sentence: local.sentence,
          reason,
          action: pick(
            lang,
            "Ne saisissez aucune donnée. Vérifiez via le site officiel.",
            "لا تدخل بياناتك، وتحقق عبر الموقع الرسمي بنفسك.",
          ),
          risk: "medium",
          confidence: Math.min(90, local.score),
          source: "local",
          scam: true,
        });
        setScreenshotResult({
          image: frame.dataUrl,
          safe: false,
          summary: reason,
          sentence: local.sentence,
          extractedUrl,
          source: "local",
          confidence: Math.min(90, local.score),
        });
      } else {
        updateActivity(activityId, {
          status: "error",
          note: pick(
            lang,
            "Gemini indisponible ; aucun signal local fort.",
            "تعذّر التحقق السحابي؛ لا إشارات محلية قوية.",
          ),
        });
        setScreenshotResult({
          image: frame.dataUrl,
          safe: true,
          summary: pick(
            lang,
            "Vérification cloud indisponible ; aucun signal local fort relevé. Restez vigilant.",
            "تعذّر التحقق السحابي، ولم نجد إشارات محلية قوية. ابقَ حذرًا.",
          ),
          sentence: local.sentence,
          extractedUrl,
          source: "local",
          confidence: local.score,
        });
      }
    },
    [addActivity, lang, triggerAlert, updateActivity],
  );

  useEffect(() => {
    const hasDisplayMedia =
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getDisplayMedia);
    const isMobileUa =
      typeof navigator !== "undefined" &&
      /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent);

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanShareScreen(hasDisplayMedia && !isMobileUa);
    if (!hasDisplayMedia || isMobileUa || initialShared) {
      setMode("screenshot");
    }
  }, [initialShared]);

  useEffect(() => {
    if (!initialShared || sharedHandledRef.current) return;
    sharedHandledRef.current = true;

    const current = new URL(window.location.href);
    if (current.search) {
      router.replace(`${current.pathname}${current.hash}`, { scroll: false });
    }

    if (initialShared === "retry") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setScreenshotError(
        pick(
          lang,
          "Sélectionnez directement votre capture ci-dessous pour l'analyser.",
          "اختر اللقطة مباشرة أدناه لفحصها.",
        ),
      );
      return;
    }

    if (initialShared !== "image" || typeof caches === "undefined") return;

    void (async () => {
      try {
        const shareCache = await caches.open("bouclier-share-tmp");
        const cached = await shareCache.match("/_shared-image");
        if (!cached) {
          setScreenshotError(
            pick(
              lang,
              "Capture partagée introuvable. Importez-la manuellement ci-dessous.",
              "لم نعثر على اللقطة المشاركة. ارفعها يدويًا أدناه.",
            ),
          );
          return;
        }
        const blob = await cached.blob();
        await shareCache.delete("/_shared-image");
        if (blob.size > 0) {
          await analyzeScreenshotBlob(blob);
        }
      } catch {
        setScreenshotError(
          pick(
            lang,
            "Impossible de récupérer la capture partagée. Importez-la ci-dessous.",
            "تعذّر استلام اللقطة المشاركة. ارفعها يدويًا أدناه.",
          ),
        );
      }
    })();
  }, [analyzeScreenshotBlob, initialShared, lang, router]);

  const requestNotifications = useCallback(async () => {
    if (!("Notification" in window)) {
      setNotificationsEnabled(false);
      return;
    }

    if (Notification.permission === "granted") {
      setNotificationsEnabled(true);
      return;
    }

    if (Notification.permission === "denied") {
      setNotificationsEnabled(false);
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      setNotificationsEnabled(permission === "granted");
    } catch {
      setNotificationsEnabled(false);
    }
  }, []);

  // نبدأ تنزيل محرك القراءة فور الموافقة (قبل اختيار الشاشة) حتى تبدأ
  // القراءة مباشرة عند الضغط على «مشاركة»، بدل انتظار التحميل بعدها.
  useEffect(() => {
    if (!consent) return;

    let active = true;

    setOcrProgressListener(({ stage, progress }) => {
      if (!active) return;
      setOcrStage(stage === "ready" ? "ready" : stage === "reading" ? "reading" : "loading");
      setOcrProgress(progress);
    });

    void warmupOcr()
      .then(() => {
        if (!active) return;
        setOcrStage("ready");
        setOcrProgress(1);
      })
      .catch(() => {
        if (active) setOcrStage("error");
      });

    return () => {
      active = false;
    };
  }, [consent]);

  const startGuard = async () => {
    if (!consent) {
      setError(
        pick(
          lang,
          "Veuillez d'abord accepter l'analyse de l'écran.",
          "وافق على تحليل الشاشة أولًا.",
        ),
      );
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setError(
        pick(
          lang,
          "Votre navigateur ne prend pas en charge le partage d'écran. Essayez Chrome ou Edge sur ordinateur.",
          "متصفحك لا يدعم مشاركة الشاشة. جرّب Chrome أو Edge على الحاسوب.",
        ),
      );
      return;
    }

    const session = sessionRef.current + 1;
    sessionRef.current = session;
    setError(null);
    setNotice(null);
    setBanner(null);
    setStatus("starting");
    setStats({ frames: 0, localChecks: 0, geminiCalls: 0, alerts: 0 });
    setActivity([]);
    lastSignatureRef.current = null;
    lastGeminiKeyRef.current = null;
    lastGeminiAtRef.current = 0;
    lastAlertSignatureRef.current = null;
    lastAlertAtRef.current = 0;
    lastRiskRef.current = null;
    repeatCountRef.current = 0;
    mutedUntilRef.current = 0;

    ensureAudio();

    let stream: MediaStream;
    try {
      const options = {
        video: { frameRate: 2 },
        audio: false,
        selfBrowserSurface: "exclude",
        surfaceSwitching: "include",
        systemAudio: "exclude",
      } as DisplayMediaStreamOptions & {
        selfBrowserSurface?: string;
        surfaceSwitching?: string;
        systemAudio?: string;
      };

      stream = await navigator.mediaDevices.getDisplayMedia(options);
    } catch (reason) {
      if (session !== sessionRef.current) return;
      setStatus("idle");
      const name = reason instanceof DOMException ? reason.name : "";
      if (name === "NotAllowedError") {
        setError(
          pick(
            lang,
            "Autorisation refusée. Choisissez une fenêtre ou un écran puis cliquez sur « Partager ».",
            "لم تمنح إذن مشاركة الشاشة. اختر نافذة أو شاشة ثم اضغط «مشاركة».",
          ),
        );
      } else if (name === "NotFoundError") {
        setError(
          pick(
            lang,
            "Aucune source de partage détectée. Essayez de sélectionner une autre fenêtre.",
            "لم نجد مصدرًا للمشاركة. جرّب اختيار نافذة أخرى.",
          ),
        );
      } else {
        setError(
          pick(
            lang,
            "Impossible de démarrer le partage d'écran. Réessayez.",
            "تعذّر بدء مشاركة الشاشة. حاول مرة أخرى.",
          ),
        );
      }
      return;
    }

    if (session !== sessionRef.current) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    streamRef.current = stream;
    const video = videoRef.current;
    if (!video) {
      stream.getTracks().forEach((track) => track.stop());
      setStatus("idle");
      setError(
        pick(
          lang,
          "Impossible d'initialiser l'aperçu. Rechargez la page.",
          "تعذّر تجهيز المعاينة. أعد تحميل الصفحة.",
        ),
      );
      return;
    }

    video.srcObject = stream;
    try {
      await video.play();
    } catch {
      // autoplay handled when frames arrive
    }

    const track = stream.getVideoTracks()[0];
    track?.addEventListener("ended", () => {
      if (session === sessionRef.current) stopGuard();
    });

    setOcrStage("loading");
    setOcrProgress(0);
    setOcrProgressListener(({ stage, progress }) => {
      if (session !== sessionRef.current) return;
      setOcrStage(stage === "ready" ? "ready" : stage === "reading" ? "reading" : "loading");
      setOcrProgress(progress);
    });

    try {
      await warmupOcr();
    } catch {
      if (session !== sessionRef.current) return;
      setOcrProgressListener(null);
      stopGuard();
      setError(
        pick(
          lang,
          "Impossible de charger le moteur OCR local. Vérifiez votre connexion puis réessayez.",
          "تعذّر تحميل محرك القراءة المحلي. تحقق من اتصالك بالإنترنت ثم أعد المحاولة.",
        ),
      );
      return;
    }

    if (session !== sessionRef.current) return;

    setOcrStage("ready");
    setOcrProgress(1);
    setStatus("watching");
    void requestNotifications();
  };

  const pauseGuard = () => {
    if (status === "watching") setStatus("paused");
  };

  const resumeGuard = () => {
    if (status === "paused" && streamRef.current) setStatus("watching");
  };

  const dismissAlert = useCallback(() => {
    setActiveAlert(null);
    const risk = lastRiskRef.current;
    if (risk) {
      setBanner({
        tone: "red",
        title: pick(lang, "Une alerte précédente reste active", "تنبيه سابق ما زال نشطًا"),
        text:
          risk.sentence ||
          risk.reason ||
          pick(
            lang,
            "Vérifiez la capture et arrêtez le partage si nécessaire.",
            "راجع اللقطة، وأوقف المشاركة إن لزم.",
          ),
        risk,
      });
    }
  }, [lang]);

  const muteAlerts = useCallback(() => {
    mutedUntilRef.current = Date.now() + 5 * 60_000;
    setActiveAlert(null);
    setBanner({
      tone: "slate",
      title: pick(lang, "Alertes coupées pendant 5 minutes", "تم كتم التنبيهات 5 دقائق"),
      text: pick(
        lang,
        "La surveillance continue en arrière-plan sans rouvrir la fenêtre d'alerte.",
        "المراقبة مستمرة، لكن لن نعيد فتح التنبيه. يمكنك إيقاف المشاركة في أي وقت.",
      ),
    });
  }, [lang]);

  useEffect(() => {
    if (status !== "watching") return;

    let cancelled = false;
    let timer: number | undefined;
    let tickStartedAt = 0;

    const schedule = (delay?: number) => {
      if (cancelled) return;
      const wait =
        delay ??
        Math.max(0, intervalSec * 1000 - (performance.now() - tickStartedAt));
      timer = window.setTimeout(() => {
        void tick();
      }, wait);
    };

    const tick = async () => {
      tickStartedAt = performance.now();

      if (cancelled || busyRef.current) {
        schedule(250);
        return;
      }

      busyRef.current = true;

      try {
        const video = videoRef.current;
        if (!video || video.readyState < 2 || video.videoWidth === 0) {
          schedule(500);
          return;
        }

        const frame = captureVideoFrame(video);
        if (!frame) {
          schedule();
          return;
        }

        if (
          lastSignatureRef.current &&
          signatureDistance(lastSignatureRef.current, frame.signature) < 7
        ) {
          schedule();
          return;
        }

        lastSignatureRef.current = frame.signature;
        setOcrSize(`${frame.ocrWidth}×${frame.ocrHeight}`);
        setStats((previous) => ({
          ...previous,
          frames: previous.frames + 1,
        }));

        setOcrStage("reading");
        setOcrProgress(0);

        let text = "";
        let confidence = 0;
        try {
          const ocr = await recognizeFrame(frame.ocrCanvas);
          text = ocr.text;
          confidence = ocr.confidence;
        } catch {
          lastSignatureRef.current = null;
          if (!cancelled) {
            setOcrStage("error");
            setNotice(
              pick(
                lang,
                "Erreur du moteur OCR local. Arrêtez le partage puis réessayez.",
                "تعذّر تشغيل محرك القراءة المحلي. أوقف المشاركة وأعد المحاولة.",
              ),
            );
          }
          schedule(intervalSec * 1000);
          return;
        }

        if (cancelled) return;

        setOcrStage("ready");
        setOcrProgress(1);
        setOcrConfidence(Math.round(confidence));

        const local = analyzeLocally(text, confidence);
        const ownSite = detectOwnSite(text);

        setStats((previous) => ({
          ...previous,
          localChecks: previous.localChecks + 1,
        }));

        // نتجاهل تنبيه دِرع دائمًا. ونصفّي صفحة دِرع فقط إذا لم يكن
        // معها محتوى خطر قوي؛ فقد تكون ظاهرة بجانب نافذة احتيال.
        if (
          ownSite === "overlay" ||
          (ownSite === "host" && !local.shouldEscalate)
        ) {
          // لا نضيف سجلًا كل ثانية لنفس الشاشة؛ يكفي تنبيه واحد كل 15 ثانية.
          if (Date.now() - lastIgnoredAtRef.current > 15_000) {
            lastIgnoredAtRef.current = Date.now();
            addActivity({
              score: 0,
              signals: [],
              status: "ignored",
              note: pick(
                lang,
                ownSite === "overlay"
                  ? "Alerte de Bouclier lui-même : ignorée sans envoi à Gemini."
                  : "Capture de la page Bouclier elle-même : ignorée sans envoi à Gemini.",
                ownSite === "overlay"
                  ? "لقطة تعرض تنبيه دِرع نفسه؛ تم تجاهلها دون إرسالها إلى Gemini."
                  : "لقطة تعرض موقع دِرع نفسه؛ تم تجاهلها دون إرسالها إلى Gemini.",
              ),
            });
          }
          schedule();
          return;
        }

        const shouldCheck =
          local.shouldEscalate ||
          (sensitivity === "strict" && local.score >= 20 && local.signals.length > 0);

        const signalLabels = local.signals.map((signal) => signal.phrase);

        if (!shouldCheck) {
          addActivity({
            score: local.score,
            signals: signalLabels,
            status: "safe",
            note:
              local.sentence ||
              pick(lang, "Aucun texte suspect sur cette capture.", "لا نص واضح في هذه اللقطة."),
          });
          schedule();
          return;
        }

        const activityId = addActivity({
          score: local.score,
          signals: signalLabels,
          status: "checking",
          note:
            local.sentence ||
            pick(lang, "Signaux locaux détectés, vérification en cours.", "إشارات محلية، جارٍ التحقق من السياق."),
        });

        const geminiKey = `${frame.signature}:${local.sentence.slice(0, 80)}`;
        if (
          lastGeminiKeyRef.current === geminiKey &&
          Date.now() - lastGeminiAtRef.current < 60_000
        ) {
          updateActivity(activityId, {
            status: "checked",
            note: pick(
              lang,
              "Capture identique déjà vérifiée récemment.",
              "نفس اللقطة سبق التحقق منها قبل قليل.",
            ),
          });
          schedule();
          return;
        }

        lastGeminiKeyRef.current = geminiKey;
        lastGeminiAtRef.current = Date.now();
        setStats((previous) => ({
          ...previous,
          geminiCalls: previous.geminiCalls + 1,
        }));

        let response: Response;
        try {
          response = await fetch("/api/guard/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              image: frame.dataUrl,
              text: text.slice(0, 4_500),
              localSignals: signalLabels.slice(0, 12),
              localScore: local.score,
              lang,
            }),
            signal: AbortSignal.timeout(30_000),
          });
        } catch {
          if (cancelled) return;
          updateActivity(activityId, {
            status: "error",
            note: pick(
              lang,
              "Analyse cloud inaccessible.",
              "تعذّر الوصول إلى التحليل السحابي.",
            ),
          });
          handleCloudFailure(local.score, local.sentence, frame.dataUrl);
          schedule();
          return;
        }

        if (cancelled) return;

        let payload: GuardApiResponse = {};
        try {
          payload = (await response.json()) as GuardApiResponse;
        } catch {
          payload = {};
        }

        if (!response.ok || !payload.analysis) {
          updateActivity(activityId, {
            status: "error",
            note:
              payload.message ||
              pick(
                lang,
                "Vérification cloud indisponible. Repli sur l'analyse locale.",
                "تعذّر التحقق السحابي. تم الاعتماد على الفحص المحلي.",
              ),
          });
          handleCloudFailure(local.score, local.sentence, frame.dataUrl);
          schedule();
          return;
        }

        const analysis = payload.analysis;
        const isThreat =
          analysis.scam &&
          (analysis.risk === "high" || analysis.risk === "medium");

        if (isThreat) {
          updateActivity(activityId, {
            status: "risk",
            note:
              analysis.reason ||
              analysis.sentence ||
              pick(lang, "Gemini a détecté un contexte frauduleux.", "Gemini رأى سياق احتيال."),
          });

          const alertKey = `${frame.signature}:${(
            analysis.sentence || local.sentence
          ).slice(0, 80)}`;

          if (
            lastAlertSignatureRef.current === alertKey &&
            Date.now() - lastAlertAtRef.current < 45_000
          ) {
            schedule();
            return;
          }

          lastAlertSignatureRef.current = alertKey;

          triggerAlert({
            image: frame.dataUrl,
            sentence: analysis.sentence || local.sentence,
            reason: analysis.reason,
            action: analysis.action,
            risk: analysis.risk,
            confidence: analysis.confidence,
            source: "gemini",
            scam: true,
          });
          schedule();
          return;
        }

        updateActivity(activityId, {
          status: "checked",
          note:
            analysis.reason ||
            (local.strong
              ? pick(
                  lang,
                  "Gemini n'a pas confirmé d'arnaque malgré les signaux locaux.",
                  "Gemini لم يرَ سياق احتيال واضحًا رغم الإشارات المحلية.",
                )
              : pick(
                  lang,
                  "Gemini n'a pas relevé de contexte d'arnaque.",
                  "Gemini لم يرَ سياق احتيال واضحًا.",
                )),
        });

        if (local.strong) {
          setBanner({
            tone: "amber",
            title: pick(
              lang,
              "Signaux locaux forts, mais contexte non confirmé par Gemini",
              "إشارات محلية قوية، لكن Gemini لم يرَ احتيالًا واضحًا",
            ),
            text: pick(
              lang,
              "Vérifiez l'écran par vous-même avant toute saisie.",
              "راجع الشاشة بنفسك. لا تدخل بياناتك إذا كان الموقع يطلبها بشكل مفاجئ.",
            ),
          });
        }

        schedule();
      } catch {
        if (!cancelled) {
          setNotice(
            pick(
              lang,
              "Cycle d'analyse interrompu ; la surveillance continue.",
              "تعذّر إكمال دورة الفحص. المراقبة مستمرة.",
            ),
          );
        }
        schedule();
      } finally {
        busyRef.current = false;
      }
    };

    const handleCloudFailure = (
      localScore: number,
      localSentence: string,
      image: string,
    ) => {
      if (localScore >= 55) {
        triggerAlert({
          image,
          sentence: localSentence,
          reason: pick(
            lang,
            "Signaux locaux forts détectés alors que l'analyse cloud est inaccessible.",
            "إشارات محلية قوية، وتعذّر التحقق السحابي الآن. هذه إشارات لغوية وليست حكمًا نهائيًا.",
          ),
          action: pick(
            lang,
            "Ne saisissez aucune donnée. Vérifiez l'organisme via son site officiel.",
            "لا تدخل بياناتك. تحقق من الجهة عبر تطبيقها أو موقعها الرسمي، وأوقف المشاركة إذا لزم.",
          ),
          risk: "medium",
          confidence: Math.min(90, localScore),
          source: "local",
          scam: true,
        });
        return;
      }

      setBanner({
        tone: "amber",
        title: pick(lang, "Mode local de secours", "تحقق احتياطي"),
        text: pick(
          lang,
          "Des signaux locaux ont été repérés, mais l'analyse cloud est momentanément indisponible.",
          "ظهرت إشارات محلية، لكن التحقق السحابي غير متاح الآن. راجع الشاشة بنفسك قبل أي إجراء.",
        ),
      });
    };

    schedule(400);

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      busyRef.current = false;
    };
  }, [
    status,
    intervalSec,
    sensitivity,
    lang,
    addActivity,
    updateActivity,
    triggerAlert,
  ]);

  const statusInfo = statusMeta[status];
  const isLive = status === "watching" || status === "paused" || status === "starting";

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {banner && (
          <div
            className={`mb-5 flex flex-wrap items-start gap-3 rounded-2xl border p-4 ${bannerMeta[banner.tone]}`}
            role="status"
          >
            <Info className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{banner.title}</p>
              <p className="mt-1 text-xs leading-6 opacity-90">{banner.text}</p>
            </div>
            {banner.tone === "red" && banner.risk && (
              <button
                type="button"
                onClick={() => setActiveAlert(banner.risk ?? null)}
                className="rounded-xl bg-red-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-red-800"
              >
                {pick(lang, "Revoir l'alerte", "مراجعة التنبيه")}
              </button>
            )}
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="grid h-8 w-8 place-items-center rounded-full transition hover:bg-black/5"
              aria-label={pick(lang, "Fermer le message", "إغلاق الرسالة")}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {notice && (
          <div className="mb-5 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="flex-1 leading-6">{notice}</p>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="grid h-8 w-8 place-items-center rounded-full transition hover:bg-black/5"
              aria-label={pick(lang, "Fermer l'avis", "إغلاق التنبيه")}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMode("screenshot")}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  mode === "screenshot"
                    ? "bg-white text-brand-700 shadow-sm"
                    : "text-slate-600 hover:text-ink"
                }`}
              >
                <ImageUp className="h-4 w-4" />
                {pick(lang, "Capture d'écran (Mobile)", "فحص لقطة شاشة (جوال)")}
              </button>
              <button
                type="button"
                onClick={() => setMode("live")}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  mode === "live"
                    ? "bg-white text-brand-700 shadow-sm"
                    : "text-slate-600 hover:text-ink"
                }`}
              >
                <Monitor className="h-4 w-4" />
                {pick(lang, "Partage d'écran (PC)", "مشاركة الشاشة (حاسوب)")}
              </button>
            </div>

            {mode === "screenshot" ? (
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
                      {pick(lang, "Analyse de capture", "فحص لقطة شاشة")}
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-ink sm:text-2xl">
                      {pick(
                        lang,
                        "Importez ou partagez une capture suspecte",
                        "ارفع أو شارك لقطة محادثة مشبوهة",
                      )}
                    </h2>
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void analyzeScreenshotBlob(file);
                    if (event.target) event.target.value = "";
                  }}
                />

                <button
                  type="button"
                  disabled={screenshotBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/80 px-5 py-8 text-center transition hover:border-brand-400 hover:bg-brand-50/40 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-brand-600 shadow-sm ring-1 ring-inset ring-slate-200">
                    {screenshotBusy ? (
                      <Loader2 className="h-7 w-7 animate-spin" />
                    ) : (
                      <ImageUp className="h-7 w-7" />
                    )}
                  </span>
                  {screenshotBusy ? (
                    <div>
                      <p className="text-sm font-bold text-ink">
                        {screenshotStage ||
                          pick(lang, "Analyse en cours...", "جاري الفحص...")}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {pick(
                          lang,
                          "Lecture OCR locale puis vérification contextuelle.",
                          "قراءة محلية للنص ثم تحقق من السياق.",
                        )}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-bold text-ink">
                        {pick(
                          lang,
                          "Choisir une capture depuis la galerie",
                          "اختر لقطة شاشة من المعرض",
                        )}
                      </p>
                      <p className="mt-1 text-xs leading-6 text-slate-500">
                        {pick(
                          lang,
                          "SMS, WhatsApp, Instagram, faux colis… Vous pouvez aussi partager une image directement vers Bouclier depuis Android.",
                          "رسائل SMS أو واتساب أو شحنات… ويمكنك مشاركة الصورة مباشرة إلى دِرع من قائمة المشاركة في أندرويد.",
                        )}
                      </p>
                    </div>
                  )}
                </button>

                {screenshotError && (
                  <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs leading-6 text-red-700">
                    {screenshotError}
                  </p>
                )}

                {screenshotResult && (
                  <div
                    className={`mt-4 rounded-2xl border p-4 ${
                      screenshotResult.safe
                        ? "border-emerald-200 bg-emerald-50/70"
                        : "border-red-200 bg-red-50/70"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
                          screenshotResult.safe
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {screenshotResult.safe ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <TriangleAlert className="h-3.5 w-3.5" />
                        )}
                        {screenshotResult.safe
                          ? pick(lang, "Aucun piège confirmé", "لم يُرصد احتيال مؤكد")
                          : pick(lang, "Risque d'arnaque", "احتمال احتيال")}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {screenshotResult.source === "gemini"
                          ? `Gemini · ${screenshotResult.confidence}%`
                          : pick(lang, "Analyse locale", "فحص محلي")}
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm font-semibold leading-6 text-ink">
                      {screenshotResult.summary}
                    </p>

                    {screenshotResult.sentence && (
                      <p dir="auto" className="mt-2 rounded-xl bg-white/80 px-3 py-2 text-xs text-slate-700 ring-1 ring-inset ring-slate-200/70">
                        « {screenshotResult.sentence} »
                      </p>
                    )}

                    {screenshotResult.extractedUrl && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-200 bg-white p-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold text-brand-700">
                            {pick(
                              lang,
                              "Lien repéré dans la capture",
                              "رابط مكتشف داخل اللقطة",
                            )}
                          </p>
                          <p dir="ltr" className="truncate font-mono text-xs text-slate-700">
                            {screenshotResult.extractedUrl}
                          </p>
                        </div>
                        <Link
                          href={`/scan?url=${encodeURIComponent(screenshotResult.extractedUrl)}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-700"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                          {pick(lang, "Analyser le lien", "افحص الرابط")}
                        </Link>
                      </div>
                    )}
                  </div>
                )}

                {!canShareScreen && (
                  <p className="mt-3 text-[11px] leading-5 text-slate-500">
                    {pick(
                      lang,
                      "Le partage d'écran en continu n'est disponible que sur navigateur ordinateur ; utilisez l'analyse de capture sur mobile.",
                      "مشاركة الشاشة المباشرة متاحة على متصفحات الحاسوب فقط؛ على الجوال استخدم فحص لقطة الشاشة.",
                    )}
                  </p>
                )}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
                      {pick(lang, "Surveillance en direct", "المراقبة المباشرة")}
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-ink sm:text-2xl">
                      {pick(
                        lang,
                        "Partagez votre écran, Bouclier veille",
                        "شارك شاشتك، ودِرع يراقب",
                      )}
                    </h2>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${statusInfo.className}`}
                  >
                    <span className="relative flex h-2 w-2">
                      {status === "watching" && (
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      )}
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
                    </span>
                    {statusInfo.label}
                  </span>
                </div>

            <div className="relative mt-4 aspect-video overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                aria-label={pick(lang, "Aperçu de l'écran partagé", "معاينة الشاشة المشتركة")}
                className={`h-full w-full object-contain ${isLive ? "" : "hidden"}`}
              />
              {!isLive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_center,rgba(20,184,166,0.18),transparent_60%)] p-6 text-center text-slate-300">
                  <span className="grid h-16 w-16 place-items-center rounded-2xl bg-white/10 ring-1 ring-inset ring-white/15">
                    <Monitor className="h-8 w-8 text-brand-300" />
                  </span>
                  <p className="text-sm font-semibold">
                    {pick(
                      lang,
                      "L'aperçu apparaîtra ici après le partage",
                      "المعاينة تظهر هنا بعد المشاركة",
                    )}
                  </p>
                  <p className="max-w-xs text-xs leading-6 text-slate-400">
                    {pick(
                      lang,
                      "Choisissez une fenêtre ou un écran. Évitez de partager des mots de passe ou codes privés.",
                      "اختر نافذة أو شاشة كاملة. لا تشارك شاشة فيها كلمات مرور أو رموز دخول.",
                    )}
                  </p>
                </div>
              )}
              {isLive && (
                <div className="end-3 top-3 absolute inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-400" />
                  {pick(lang, "EN DIRECT", "مباشر")}
                </div>
              )}
            </div>

            {status === "idle" || status === "stopped" ? (
              <div className="mt-5 space-y-4">
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(event) => setConsent(event.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-brand-600"
                  />
                  <span>
                    {lang === "fr" ? (
                      <>
                        J&apos;accepte que les captures soient analysées{" "}
                        <strong>localement dans mon navigateur</strong>, et que{" "}
                        <strong>seules les captures suspectes</strong> soient envoyées à Gemini pour vérification.
                      </>
                    ) : (
                      <>
                        أوافق على تحليل لقطات الشاشة <strong>محليًا في متصفحي</strong>،
                        وإرسال <strong>اللقطات المشتبه بها فقط</strong> إلى Gemini
                        للحصول على رأي ثانٍ. أعلم أن الشاشة قد تحتوي بيانات حساسة.
                      </>
                    )}
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => void startGuard()}
                  disabled={!consent}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 sm:w-auto"
                >
                  <Monitor className="h-4 w-4" />
                  {pick(lang, "Démarrer le partage d'écran", "ابدأ مشاركة الشاشة")}
                </button>

                {error && (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs leading-6 text-red-700">
                    {error}
                  </p>
                )}

                <p className="flex items-start gap-2 text-[11px] leading-6 text-slate-500">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {pick(
                    lang,
                    "Aucune analyse ne démarre sans votre accord. Arrêtez le partage à tout moment.",
                    "لن يبدأ أي تحليل قبل موافقتك. يمكنك إيقاف المشاركة في أي لحظة.",
                  )}
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap gap-2">
                  {status === "watching" ? (
                    <button
                      type="button"
                      onClick={pauseGuard}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                    >
                      <Pause className="h-4 w-4" />
                      {pick(lang, "Pause", "إيقاف مؤقت")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={resumeGuard}
                      disabled={status !== "paused"}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Play className="h-4 w-4" />
                      {pick(lang, "Reprendre", "استئناف")}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={stopGuard}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-red-700"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    {pick(lang, "Arrêter le partage", "إيقاف المشاركة")}
                  </button>
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    {pick(
                      lang,
                      `Toutes les ${formatInterval(intervalSec, lang)}`,
                      `فحص كل ${formatInterval(intervalSec, lang)}`,
                    )}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1">
                    <Cpu className="h-3.5 w-3.5" />
                    {pick(lang, "OCR local :", "OCR محلي:")} {OCR_LABELS[ocrStage]}
                    {ocrStage === "loading" && ocrProgress > 0
                      ? ` ${Math.round(ocrProgress * 100)}%`
                      : ""}
                    {ocrSize ? ` · ${ocrSize}` : ""}
                    {ocrConfidence > 0
                      ? ` · ${pick(lang, `confiance ${ocrConfidence}%`, `دقة ${ocrConfidence}%`)}`
                      : ""}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1">
                    <Bell className="h-3.5 w-3.5" />
                    {pick(lang, "Notifications :", "الإشعارات:")}{" "}
                    {notificationsEnabled
                      ? pick(lang, "activées", "مفعّلة")
                      : pick(lang, "désactivées", "غير مفعّلة")}
                  </span>
                  {!notificationsEnabled && (
                    <button
                      type="button"
                      onClick={() => void requestNotifications()}
                      className="font-bold text-brand-700 hover:underline"
                    >
                      {pick(lang, "Autoriser les notifications", "طلب إذن الإشعارات")}
                    </button>
                  )}
                </div>
              </div>
            )}
              </>
            )}
          </section>

          <aside className="space-y-4">
            <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <h2 className="text-sm font-bold text-ink">
                {pick(lang, "Résumé de session", "ملخص الجلسة")}
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[
                  {
                    label: pick(lang, "Captures modifiées", "لقطات متغيرة"),
                    value: stats.frames,
                    icon: ImageIcon,
                  },
                  {
                    label: pick(lang, "Analyses locales", "فحص محلي"),
                    value: stats.localChecks,
                    icon: Cpu,
                  },
                  {
                    label: pick(lang, "Appels Gemini", "تحقق Gemini"),
                    value: stats.geminiCalls,
                    icon: Sparkles,
                  },
                  {
                    label: pick(lang, "Alertes", "تنبيهات"),
                    value: stats.alerts,
                    icon: Bell,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-slate-100 bg-slate-50 p-3"
                  >
                    <item.icon className="h-4 w-4 text-brand-600" />
                    <p className="mt-2 text-xl font-bold tabular-nums text-ink">
                      {item.value}
                    </p>
                    <p className="text-[10px] font-medium text-slate-500">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                <label className="block text-xs font-bold text-slate-700">
                  {pick(lang, "Intervalle d'analyse", "الفاصل بين اللقطات")}
                  <select
                    value={intervalSec}
                    onChange={(event) => setIntervalSec(Number(event.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-brand-500"
                  >
                    <option value={0.5}>
                      {pick(lang, "Toutes les 0,5 s (intensif)", "كل نصف ثانية (أقصى تركيز)")}
                    </option>
                    <option value={1}>
                      {pick(lang, "Toutes les 1 s (recommandé)", "كل ثانية (موصى به)")}
                    </option>
                    <option value={2}>
                      {pick(lang, "Toutes les 2 s", "كل ثانيتين")}
                    </option>
                    <option value={5}>
                      {pick(lang, "Toutes les 5 s (léger)", "كل 5 ثوانٍ (أقل استهلاكًا)")}
                    </option>
                    <option value={8}>
                      {pick(lang, "Toutes les 8 s (économie)", "كل 8 ثوانٍ (توفير)")}
                    </option>
                  </select>
                  <span className="mt-1.5 block text-[10px] font-normal leading-5 text-slate-500">
                    {pick(
                      lang,
                      "Un intervalle très court sollicite davantage le processeur. Seules les captures suspectes sont compressées et envoyées.",
                      "نصف/ثانية قد تستهلك المعالج. نرسل نسخة مضغوطة فقط عند الاشتباه.",
                    )}
                  </span>
                </label>

                <div>
                  <p className="text-xs font-bold text-slate-700">
                    {pick(lang, "Sensibilité locale", "الحساسية المحلية")}
                  </p>
                  <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                    {[
                      { value: "balanced" as const, label: pick(lang, "Équilibrée", "متوازن") },
                      { value: "strict" as const, label: pick(lang, "Élevée", "حساس") },
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setSensitivity(option.value)}
                        className={`rounded-lg px-2 py-1.5 text-xs font-bold transition ${
                          sensitivity === option.value
                            ? "bg-white text-brand-700 shadow-sm"
                            : "text-slate-500 hover:text-slate-700"
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[10px] leading-5 text-slate-500">
                    {pick(
                      lang,
                      "Le mode « Élevée » sollicite Gemini plus fréquemment.",
                      "«حساس» يرسل لقطات أكثر إلى Gemini، وقد يستهلك الحصة أسرع.",
                    )}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-ink">
                  {pick(lang, "Dernières captures", "آخر اللقطات")}
                </h2>
                <span className="text-[10px] text-slate-400">
                  {pick(lang, "En mémoire uniquement", "في الذاكرة فقط")}
                </span>
              </div>

              {activity.length === 0 ? (
                <p className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs leading-6 text-slate-500">
                  {pick(
                    lang,
                    "Aucune activité pour le moment. Une fois le partage démarré, le journal des captures apparaîtra ici.",
                    "لا نشاط بعد. بعد بدء المشاركة ستظهر هنا خلاصة كل لقطة تغيّرت، وسبب إرسالها أو عدم إرسالها إلى Gemini.",
                  )}
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {activity.map((item) => {
                    const meta = activityMeta[item.status];
                    return (
                      <li
                        key={item.id}
                        className="rounded-2xl border border-slate-100 bg-slate-50 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset ${meta.className}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                            {meta.label}
                          </span>
                          <span className="text-[10px] tabular-nums text-slate-400">
                            {item.score}/100 · {formatTime(item.at, lang)}
                          </span>
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-[11px] leading-5 text-slate-600">
                          {item.note}
                        </p>
                        {item.signals.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {item.signals.slice(0, 3).map((signal) => (
                              <span
                                key={`${item.id}-${signal}`}
                                className="rounded-md bg-white px-1.5 py-0.5 text-[9px] text-slate-500 ring-1 ring-inset ring-slate-200"
                              >
                                {signal}
                              </span>
                            ))}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </aside>
        </div>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Eye,
              title: pick(lang, "1. Capture sur changement", "1. لقطة عند التغيّر"),
              text: pick(
                lang,
                "Les images identiques sont ignorées, ainsi que l'alerte émise par Bouclier. Si un autre contenu dangereux apparaît, il est analysé au lieu d'ignorer toute la capture.",
                "نلتقط الشاشة دوريًا، ونتجاهل اللقطات المتطابقة وتنبيه دِرع نفسه. وإذا ظهر محتوى خطر آخر على الشاشة، نتحقق منه بدل تجاهل اللقطة كاملة.",
              ),
            },
            {
              icon: Cpu,
              title: pick(lang, "2. Filtrage OCR local", "2. فحص محلي أولًا"),
              text: pick(
                lang,
                "Le texte est lu dans votre navigateur pour repérer les demandes d'identifiants, de paiement ou d'urgence.",
                "يقرأ OCR النص داخل المتصفح، ونبحث عن أنماط طلب بيانات أو دفع أو إلحاح دون مغادرة جهازك.",
              ),
            },
            {
              icon: Sparkles,
              title: pick(lang, "3. Vérification Gemini", "3. Gemini للسياق"),
              text: pick(
                lang,
                "Seules les captures dépassant le seuil d'alerte sont transmises à Gemini pour valider le contexte.",
                "فقط اللقطات التي تتجاوز عتبة الاشتباه تُرسل إلى Gemini، ليقرر إن كان السياق احتيالًا فعلًا.",
              ),
            },
            {
              icon: Bell,
              title: pick(lang, "4. Alerte rouge immédiate", "4. تنبيه أحمر"),
              text: pick(
                lang,
                "En cas de menace : écran rouge, aperçu de la capture, phrase repérée, notification et signal sonore.",
                "عند الخطر: شاشة حمراء، صورة اللقطة، الجملة المشبوهة، إشعار جهاز، وصوت تنبيه.",
              ),
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
                <item.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-3 text-sm font-bold text-ink">{item.title}</h3>
              <p className="mt-1 text-xs leading-6 text-slate-600">{item.text}</p>
            </div>
          ))}
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <ShieldCheck className="h-4 w-4" />
              {pick(lang, "Confidentialité d'abord", "الخصوصية أولًا")}
            </p>
            <p className="mt-2 text-xs leading-6 text-emerald-900/80">
              {pick(
                lang,
                "Aucune capture n'est stockée sur nos serveurs. Le journal visible reste uniquement dans la mémoire de l'onglet.",
                "لا نحفظ اللقطات على الخادم. الصورة تُعالج في الذاكرة ثم تُنسى، والسجل يبقى في المتصفح فقط.",
              )}
            </p>
          </div>
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <MonitorOff className="h-4 w-4" />
              {pick(lang, "Vous gardez le contrôle", "أنت تتحكم")}
            </p>
            <p className="mt-2 text-xs leading-6 text-amber-900/80">
              {pick(
                lang,
                "Arrêtez le partage dès qu'une information sensible apparaît. L'analyse s'interrompt dès la fermeture de l'onglet.",
                "أوقف المشاركة فورًا عند ظهور بيانات حساسة. الميزة لا تعمل بعد إغلاق التبويب أو إيقاف المشاركة.",
              )}
            </p>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Volume2 className="h-4 w-4" />
              {pick(lang, "Limites connues", "حدود الميزة")}
            </p>
            <p className="mt-2 text-xs leading-6 text-slate-600">
              {pick(
                lang,
                "L'OCR ou le modèle peuvent se tromper, et le quota Gemini peut être atteint ; une alerte locale prend alors le relais.",
                "قد تخطئ القراءة أو التصنيف، وقد تنتهي حصة Gemini. عندها نعرض تنبيهًا احتياطيًا محليًا.",
              )}
            </p>
          </div>
        </section>

        <section className="mt-6 rounded-3xl border border-slate-200 bg-slate-900 p-5 text-slate-200 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <p className="flex items-center gap-2 text-sm font-bold text-white">
                <ScanLine className="h-4 w-4 text-brand-300" />
                {pick(
                  lang,
                  "Vous préférez analyser un simple lien ?",
                  "هل تريد فحص رابط بدل الشاشة؟",
                )}
              </p>
              <p className="mt-1 text-xs leading-6 text-slate-400">
                {pick(
                  lang,
                  "L'analyseur d'URL est plus léger pour les liens reçus par message. Réservez la protection d'écran aux pages déjà ouvertes.",
                  "الفحص التقليدي أسرع وأخف. استخدمه للروابط التي وصلتك، واحتفظ بالمراقبة المباشرة للحظات فتح صفحة مشبوهة.",
                )}
              </p>
            </div>
            <a
              href="/scan"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-900 transition hover:bg-slate-100"
            >
              {pick(lang, "Analyser un lien", "افحص رابطًا")}
              <CheckCircle2 className="h-4 w-4" />
            </a>
          </div>
        </section>
      </div>

      {activeAlert && (
        <AlertOverlay
          key={activeAlert.id}
          alert={activeAlert}
          onStop={stopGuard}
          onDismiss={dismissAlert}
          onMute={muteAlerts}
        />
      )}
    </>
  );
}
