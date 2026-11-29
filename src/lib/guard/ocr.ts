import { repairArabicOcr } from "./arabic";

export interface OcrProgress {
  stage: "loading" | "reading" | "ready";
  progress: number;
}

export interface OcrResult {
  text: string;
  confidence: number;
}

type OcrWorker = {
  recognize(
    image: string | Blob | HTMLCanvasElement,
    options?: Record<string, unknown>,
    output?: Record<string, unknown>,
  ): Promise<{ data: { text: string; confidence?: number } }>;
  setParameters(params: Record<string, string>): Promise<unknown>;
  terminate(): Promise<unknown>;
};

let workerPromise: Promise<OcrWorker> | null = null;
let progressListener: ((progress: OcrProgress) => void) | null = null;

export function setOcrProgressListener(
  listener: ((progress: OcrProgress) => void) | null,
) {
  progressListener = listener;
}

async function createOcrWorker(): Promise<OcrWorker> {
  const tesseract = await import("tesseract.js");

  // نستخدم بيانات Tesseract الرسمية بنسخة best_int المحلية:
  // دقة أعلى من النسخة السريعة، وحجم أقل من النسخة الكاملة.
  // الملفات في public/tessdata ومصدرها حزم @tesseract.js-data الرسمية.
  const langPath = new URL("/tessdata/", window.location.origin).toString();
  // نستضيف سكربت العامل ونواة WASM على نطاقنا (public/tesseract) بدل CDN،
  // حتى لا يتوقف الفحص على شبكة العرض أو حجب طرف ثالث.
  const coreBase = new URL("/tesseract/", window.location.origin).toString();

  const worker = await tesseract.createWorker("ara+eng", tesseract.OEM.LSTM_ONLY, {
    langPath,
    workerPath: `${coreBase}worker.min.js`,
    corePath: coreBase,
    logger: (message) => {
      if (!progressListener) return;
      const stage = message.status === "recognizing text" ? "reading" : "loading";
      progressListener({ stage, progress: message.progress });
    },
  });

  await worker.setParameters({
    preserve_interword_spaces: "1",
    // الشاشات مليئة بنصوص متفرقة، وليس بفقرة واحدة.
    tessedit_pageseg_mode: tesseract.PSM.SPARSE_TEXT,
    user_defined_dpi: "300",
  });

  progressListener?.({ stage: "ready", progress: 1 });

  return worker as unknown as OcrWorker;
}

export async function warmupOcr(): Promise<void> {
  if (!workerPromise) {
    workerPromise = createOcrWorker().catch((error) => {
      workerPromise = null;
      throw error;
    });
  }

  await workerPromise;
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      // الصورة بعد العتبة أبيض/أسود، وPNG يحفظ حدود الحروف من
      // ضجيج JPEG. وحجمه هنا أصغر غالبًا من JPEG بجودة عالية.
      canvas.toBlob((blob) => resolve(blob), "image/png");
    } catch {
      resolve(null);
    }
  });
}

export async function recognizeFrame(
  canvas: HTMLCanvasElement,
): Promise<OcrResult> {
  await warmupOcr();
  const worker = await workerPromise;
  if (!worker) return { text: "", confidence: 0 };

  const blob = await canvasToBlob(canvas);
  const result = await worker.recognize(blob ?? canvas, {}, { text: true });

  return {
    // نصلح حدود الكلمات وأخطاء العربية الشائعة قبل أي تحليل.
    text: repairArabicOcr(result.data.text ?? ""),
    confidence: result.data.confidence ?? 0,
  };
}

export async function recognizeImage(image: Blob): Promise<OcrResult> {
  await warmupOcr();
  const worker = await workerPromise;
  if (!worker) return { text: "", confidence: 0 };

  const result = await worker.recognize(image, {}, { text: true });

  return {
    text: repairArabicOcr(result.data.text ?? ""),
    confidence: result.data.confidence ?? 0,
  };
}

export async function terminateOcr(): Promise<void> {
  const current = workerPromise;
  workerPromise = null;

  if (!current) return;

  try {
    const worker = await current;
    await worker.terminate();
  } catch {
    // لا شيء نفعله إن فشل الإغلاق.
  }
}
