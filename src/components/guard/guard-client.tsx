"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  Image as ImageIcon,
  Info,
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
import { captureVideoFrame, signatureDistance } from "@/lib/guard/frame";
import { analyzeLocally } from "@/lib/guard/heuristics";
import { detectOwnSite } from "@/lib/guard/self-site";
import {
  recognizeFrame,
  setOcrProgressListener,
  terminateOcr,
  warmupOcr,
} from "@/lib/guard/ocr";
import type { GuardAlert, GuardApiResponse } from "@/lib/guard/types";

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

const statusMeta: Record<GuardStatus, { label: string; className: string }> = {
  idle: { label: "غير مفعّل", className: "bg-slate-100 text-slate-600" },
  starting: { label: "جارٍ البدء", className: "bg-amber-100 text-amber-800" },
  watching: { label: "يراقب الآن", className: "bg-emerald-100 text-emerald-700" },
  paused: { label: "متوقف مؤقتًا", className: "bg-amber-100 text-amber-800" },
  stopped: { label: "توقف", className: "bg-slate-100 text-slate-600" },
};

const activityMeta: Record<
  ActivityItem["status"],
  { label: string; className: string; dot: string }
> = {
  safe: {
    label: "لا إشارات",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  ignored: {
    label: "تم تجاهلها",
    className: "bg-slate-50 text-slate-500 ring-slate-200",
    dot: "bg-slate-300",
  },
  checking: {
    label: "جارٍ التحقق",
    className: "bg-amber-50 text-amber-800 ring-amber-200",
    dot: "bg-amber-500",
  },
  checked: {
    label: "Gemini: لا خطر",
    className: "bg-slate-50 text-slate-600 ring-slate-200",
    dot: "bg-slate-400",
  },
  risk: {
    label: "خطر محتمل",
    className: "bg-red-50 text-red-700 ring-red-200",
    dot: "bg-red-500",
  },
  error: {
    label: "تعذّر التحقق",
    className: "bg-orange-50 text-orange-700 ring-orange-200",
    dot: "bg-orange-500",
  },
};

const bannerMeta: Record<Banner["tone"], string> = {
  red: "border-red-200 bg-red-50 text-red-900",
  amber: "border-amber-200 bg-amber-50 text-amber-900",
  slate: "border-slate-200 bg-slate-50 text-slate-700",
};

const OCR_LABELS: Record<OcrStage, string> = {
  idle: "غير مهيأ",
  loading: "تحميل محرك القراءة",
  reading: "يقرأ النص",
  ready: "جاهز",
  error: "تعذّر التحميل",
};

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatTime(value: number): string {
  try {
    return new Intl.DateTimeFormat("ar-SA", {
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

function formatInterval(seconds: number): string {
  if (seconds === 0.5) return "نصف ثانية";
  if (seconds === 1) return "ثانية واحدة";
  if (seconds === 2) return "ثانيتين";
  return `${seconds} ثوانٍ`;
}

export function GuardClient() {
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
  const [sensitivity, setSensitivity] = useState<"balanced" | "strict">(
    "balanced",
  );
  const [stats, setStats] = useState({
    frames: 0,
    localChecks: 0,
    geminiCalls: 0,
    alerts: 0,
  });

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
      // الصوت اختياري.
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

  const sendNotification = useCallback((risk: GuardAlert) => {
    if (
      typeof window === "undefined" ||
      !("Notification" in window) ||
      Notification.permission !== "granted"
    ) {
      return;
    }

    try {
      const notification = new Notification("دِرع: توقف! احتمال احتيال", {
        body: risk.sentence || risk.reason || "لقطة الشاشة تحتوي إشارات خطر.",
        icon: "/icons/icon-192.png",
        tag: "dir3-guard-risk",
        requireInteraction: true,
      });

      notification.onclick = () => {
        window.focus();
        setActiveAlert(risk);
        notification.close();
      };
    } catch {
      // بعض المتصفحات تمنع الإشعارات.
    }
  }, []);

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

  const startGuard = async () => {
    if (!consent) {
      setError("وافق على تحليل الشاشة أولًا.");
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setError("متصفحك لا يدعم مشاركة الشاشة. جرّب Chrome أو Edge على الحاسوب.");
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
        setError("لم تمنح إذن مشاركة الشاشة. اختر نافذة أو شاشة ثم اضغط «مشاركة».");
      } else if (name === "NotFoundError") {
        setError("لم نجد مصدرًا للمشاركة. جرّب اختيار نافذة أخرى.");
      } else {
        setError("تعذّر بدء مشاركة الشاشة. حاول مرة أخرى.");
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
      setError("تعذّر تجهيز المعاينة. أعد تحميل الصفحة.");
      return;
    }

    video.srcObject = stream;
    try {
      await video.play();
    } catch {
      // بعض المتصفحات تتطلب نقرة إضافية؛ الصورة قد تظهر بعد لحظة.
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
        "تعذّر تحميل محرك القراءة المحلي. تحقق من اتصالك بالإنترنت ثم أعد المحاولة.",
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
        title: "تنبيه سابق ما زال نشطًا",
        text: risk.sentence || risk.reason || "راجع اللقطة، وأوقف المشاركة إن لزم.",
        risk,
      });
    }
  }, []);

  const muteAlerts = useCallback(() => {
    mutedUntilRef.current = Date.now() + 5 * 60_000;
    setActiveAlert(null);
    setBanner({
      tone: "slate",
      title: "تم كتم التنبيهات 5 دقائق",
      text: "المراقبة مستمرة، لكن لن نعيد فتح التنبيه. يمكنك إيقاف المشاركة في أي وقت.",
    });
  }, []);

  useEffect(() => {
    if (status !== "watching") return;

    let cancelled = false;
    let timer: number | undefined;
    let tickStartedAt = 0;

    const schedule = (delay?: number) => {
      if (cancelled) return;
      // نحسب الانتظار من بداية الدورة، حتى لا يتحول الفاصل إلى
      // (زمن OCR + الفاصل) عند اختيار نصف ثانية أو ثانية.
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
          // نعيد البصمة حتى تُعاد المحاولة على نفس الشاشة بدل تخطيها.
          lastSignatureRef.current = null;
          if (!cancelled) {
            setOcrStage("error");
            setNotice(
              "تعذّر تشغيل محرك القراءة المحلي. أوقف المشاركة وأعد المحاولة.",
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
              note:
                ownSite === "overlay"
                  ? "لقطة تعرض تنبيه دِرع نفسه؛ تم تجاهلها دون إرسالها إلى Gemini."
                  : "لقطة تعرض موقع دِرع نفسه؛ تم تجاهلها دون إرسالها إلى Gemini.",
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
            note: local.sentence || "لا نص واضح في هذه اللقطة.",
          });
          schedule();
          return;
        }

        const activityId = addActivity({
          score: local.score,
          signals: signalLabels,
          status: "checking",
          note: local.sentence || "إشارات محلية، جارٍ التحقق من السياق.",
        });

        const geminiKey = `${frame.signature}:${local.sentence.slice(0, 80)}`;
        if (
          lastGeminiKeyRef.current === geminiKey &&
          Date.now() - lastGeminiAtRef.current < 60_000
        ) {
          updateActivity(activityId, {
            status: "checked",
            note: "نفس اللقطة سبق التحقق منها قبل قليل.",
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
            }),
            signal: AbortSignal.timeout(30_000),
          });
        } catch {
          if (cancelled) return;
          updateActivity(activityId, {
            status: "error",
            note: "تعذّر الوصول إلى التحليل السحابي.",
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
            note: payload.message || "تعذّر التحقق السحابي. تم الاعتماد على الفحص المحلي.",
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
            note: analysis.reason || analysis.sentence || "Gemini رأى سياق احتيال.",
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
              ? "Gemini لم يرَ سياق احتيال واضحًا رغم الإشارات المحلية."
              : "Gemini لم يرَ سياق احتيال واضحًا."),
        });

        if (local.strong) {
          setBanner({
            tone: "amber",
            title: "إشارات محلية قوية، لكن Gemini لم يرَ احتيالًا واضحًا",
            text: "راجع الشاشة بنفسك. لا تدخل بياناتك إذا كان الموقع يطلبها بشكل مفاجئ.",
          });
        }

        schedule();
      } catch {
        if (!cancelled) {
          setNotice("تعذّر إكمال دورة الفحص. المراقبة مستمرة.");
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
          reason:
            "إشارات محلية قوية، وتعذّر التحقق السحابي الآن. هذه إشارات لغوية وليست حكمًا نهائيًا.",
          action:
            "لا تدخل بياناتك. تحقق من الجهة عبر تطبيقها أو موقعها الرسمي، وأوقف المشاركة إذا لزم.",
          risk: "medium",
          confidence: Math.min(90, localScore),
          source: "local",
          scam: true,
        });
        return;
      }

      setBanner({
        tone: "amber",
        title: "تحقق احتياطي",
        text:
          "ظهرت إشارات محلية، لكن التحقق السحابي غير متاح الآن. راجع الشاشة بنفسك قبل أي إجراء.",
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
                مراجعة التنبيه
              </button>
            )}
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="grid h-8 w-8 place-items-center rounded-full transition hover:bg-black/5"
              aria-label="إغلاق الرسالة"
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
              aria-label="إغلاق التنبيه"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-[0.14em] text-brand-700">
                  المراقبة المباشرة
                </p>
                <h2 className="mt-1 text-xl font-bold text-ink sm:text-2xl">
                  شارك شاشتك، ودِرع يراقب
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
                aria-label="معاينة الشاشة المشتركة"
                className={`h-full w-full object-contain ${isLive ? "" : "hidden"}`}
              />
              {!isLive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_center,rgba(20,184,166,0.18),transparent_60%)] p-6 text-center text-slate-300">
                  <span className="grid h-16 w-16 place-items-center rounded-2xl bg-white/10 ring-1 ring-inset ring-white/15">
                    <Monitor className="h-8 w-8 text-brand-300" />
                  </span>
                  <p className="text-sm font-semibold">المعاينة تظهر هنا بعد المشاركة</p>
                  <p className="max-w-xs text-xs leading-6 text-slate-400">
                    اختر نافذة أو شاشة كاملة. لا تشارك شاشة فيها كلمات مرور أو
                    رموز دخول.
                  </p>
                </div>
              )}
              {isLive && (
                <div className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-400" />
                  مباشر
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
                    أوافق على تحليل لقطات الشاشة <strong>محليًا في متصفحي</strong>،
                    وإرسال <strong>اللقطات المشتبه بها فقط</strong> إلى Gemini
                    للحصول على رأي ثانٍ. أعلم أن الشاشة قد تحتوي بيانات حساسة.
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => void startGuard()}
                  disabled={!consent}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 sm:w-auto"
                >
                  <Monitor className="h-4 w-4" />
                  ابدأ مشاركة الشاشة
                </button>

                {error && (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs leading-6 text-red-700">
                    {error}
                  </p>
                )}

                <p className="flex items-start gap-2 text-[11px] leading-6 text-slate-500">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  لن يبدأ أي تحليل قبل موافقتك. يمكنك إيقاف المشاركة من زر
                  «إيقاف» أو من شريط المتصفح في أي لحظة.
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
                      إيقاف مؤقت
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={resumeGuard}
                      disabled={status !== "paused"}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Play className="h-4 w-4" />
                      استئناف
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={stopGuard}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-red-700"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    إيقاف المشاركة
                  </button>
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    فحص كل {formatInterval(intervalSec)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1">
                    <Cpu className="h-3.5 w-3.5" />
                    OCR محلي: {OCR_LABELS[ocrStage]}
                    {ocrStage === "loading" && ocrProgress > 0
                      ? ` ${Math.round(ocrProgress * 100)}%`
                      : ""}
                    {ocrSize ? ` · ${ocrSize}` : ""}
                    {ocrConfidence > 0 ? ` · دقة ${ocrConfidence}%` : ""}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1">
                    <Bell className="h-3.5 w-3.5" />
                    الإشعارات: {notificationsEnabled ? "مفعّلة" : "غير مفعّلة"}
                  </span>
                  {!notificationsEnabled && (
                    <button
                      type="button"
                      onClick={() => void requestNotifications()}
                      className="font-bold text-brand-700 hover:underline"
                    >
                      طلب إذن الإشعارات
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>

          <aside className="space-y-4">
            <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <h2 className="text-sm font-bold text-ink">ملخص الجلسة</h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[
                  { label: "لقطات متغيرة", value: stats.frames, icon: ImageIcon },
                  { label: "فحص محلي", value: stats.localChecks, icon: Cpu },
                  { label: "تحقق Gemini", value: stats.geminiCalls, icon: Sparkles },
                  { label: "تنبيهات", value: stats.alerts, icon: Bell },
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
                  الفاصل بين اللقطات
                  <select
                    value={intervalSec}
                    onChange={(event) => setIntervalSec(Number(event.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-brand-500"
                  >
                    <option value={0.5}>كل نصف ثانية (أقصى تركيز)</option>
                    <option value={1}>كل ثانية (موصى به)</option>
                    <option value={2}>كل ثانيتين</option>
                    <option value={5}>كل 5 ثوانٍ (أقل استهلاكًا)</option>
                    <option value={8}>كل 8 ثوانٍ (توفير)</option>
                  </select>
                  <span className="mt-1.5 block text-[10px] font-normal leading-5 text-slate-500">
                    نصف/ثانية قد تستهلك المعالج. نلتقط نسخة OCR حتى 3200px
                    للخطوط الصغيرة، ونرسل نسخة مضغوطة فقط عند الاشتباه.
                  </span>
                </label>

                <div>
                  <p className="text-xs font-bold text-slate-700">الحساسية المحلية</p>
                  <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                    {[
                      { value: "balanced" as const, label: "متوازن" },
                      { value: "strict" as const, label: "حساس" },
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
                    «حساس» يرسل لقطات أكثر إلى Gemini، وقد يستهلك الحصة أسرع.
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-ink">آخر اللقطات</h2>
                <span className="text-[10px] text-slate-400">في الذاكرة فقط</span>
              </div>

              {activity.length === 0 ? (
                <p className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs leading-6 text-slate-500">
                  لا نشاط بعد. بعد بدء المشاركة ستظهر هنا خلاصة كل لقطة تغيّرت،
                  وسبب إرسالها أو عدم إرسالها إلى Gemini.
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
                            {item.score}/100 · {formatTime(item.at)}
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
              title: "1. لقطة عند التغيّر",
              text: "نلتقط الشاشة كل بضع ثوانٍ، ونتجاهل اللقطات المتطابقة وتنبيه دِرع نفسه. وإذا ظهر محتوى خطر آخر على الشاشة، نتحقق منه بدل تجاهل اللقطة كاملة.",
            },
            {
              icon: Cpu,
              title: "2. فحص محلي أولًا",
              text: "يقرأ OCR النص داخل المتصفح، ونبحث عن أنماط طلب بيانات أو دفع أو إلحاح. لا صورة تغادر جهازك في هذه المرحلة.",
            },
            {
              icon: Sparkles,
              title: "3. Gemini للسياق",
              text: "فقط اللقطات التي تتجاوز عتبة الاشتباه تُرسل إلى Gemini، ليقرر إن كان السياق احتيالًا فعلًا.",
            },
            {
              icon: Bell,
              title: "4. تنبيه أحمر",
              text: "عند الخطر: شاشة حمراء، صورة اللقطة، الجملة المشبوهة، إشعار جهاز، وصوت تنبيه متكرر.",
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
              الخصوصية أولًا
            </p>
            <p className="mt-2 text-xs leading-6 text-emerald-900/80">
              لا نحفظ اللقطات على الخادم. الصورة تُعالج في الذاكرة ثم تُنسى.
              السجل الظاهر في الصفحة يبقى في المتصفح فقط.
            </p>
          </div>
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <MonitorOff className="h-4 w-4" />
              أنت تتحكم
            </p>
            <p className="mt-2 text-xs leading-6 text-amber-900/80">
              أوقف المشاركة فورًا عند ظهور بيانات حساسة. الميزة لا تعمل بعد
              إغلاق التبويب أو إيقاف المشاركة من شريط المتصفح.
            </p>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Volume2 className="h-4 w-4" />
              حدود الميزة
            </p>
            <p className="mt-2 text-xs leading-6 text-slate-600">
              قد تخطئ في القراءة أو التصنيف، وقد تنتهي حصة Gemini. عندها نعرض
              تنبيهًا احتياطيًا محليًا بدلًا من ادعاء اليقين.
            </p>
          </div>
        </section>

        <section className="mt-6 rounded-3xl border border-slate-200 bg-slate-900 p-5 text-slate-200 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <p className="flex items-center gap-2 text-sm font-bold text-white">
                <ScanLine className="h-4 w-4 text-brand-300" />
                هل تريد فحص رابط بدل الشاشة؟
              </p>
              <p className="mt-1 text-xs leading-6 text-slate-400">
                الفحص التقليدي أسرع وأخف. استخدمه للروابط التي وصلتك، واحتفظ
                بالمراقبة المباشرة للحظات التي تفتح فيها موقعًا أو رسالة مشبوهة.
              </p>
            </div>
            <a
              href="/scan"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-900 transition hover:bg-slate-100"
            >
              افحص رابطًا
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
