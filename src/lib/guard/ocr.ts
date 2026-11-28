export interface OcrProgress {
  stage: "loading" | "reading" | "ready";
  progress: number;
}

type OcrWorker = {
  recognize(
    image: string,
    options?: Record<string, unknown>,
    output?: Record<string, unknown>,
  ): Promise<{ data: { text: string } }>;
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

  const worker = await tesseract.createWorker("ara+eng", tesseract.OEM.LSTM_ONLY, {
    logger: (message) => {
      if (!progressListener) return;
      const stage = message.status === "recognizing text" ? "reading" : "loading";
      progressListener({ stage, progress: message.progress });
    },
  });

  await worker.setParameters({
    preserve_interword_spaces: "1",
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

export async function recognizeFrame(dataUrl: string): Promise<string> {
  await warmupOcr();
  const worker = await workerPromise;
  if (!worker) return "";

  const result = await worker.recognize(dataUrl, {}, { text: true });
  return result.data.text ?? "";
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
