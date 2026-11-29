export interface CapturedFrame {
  /** نسخة مضغوطة للمعاينة والإرسال إلى Gemini فقط. */
  dataUrl: string;
  /** نسخة عالية الدقة، مُحسّنة للقراءة المحلية. لا تُرسل إلى الخادم. */
  ocrCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  ocrWidth: number;
  ocrHeight: number;
  signature: string;
}

// نسخة Gemini تُصغّر إلى 960px: سياق كافٍ للتحليل، وحمولة أصغر تعني
// زمن رد أقل وتقلّبًا أقل في الشبكة.
const PREVIEW_MAX_WIDTH = 960;
const PREVIEW_JPEG_QUALITY = 0.62;
// دقة أعلى للنص الصغير. الشاشات 4K تُصغّر إلى 3200px بدل 2400px.
const OCR_MAX_WIDTH = 3200;
const OCR_MIN_WIDTH = 1600;
const OCR_MAX_SCALE = 2;
// بصمة 64×64 ترى تغيّرات النص الصغير التي تفوت البصمة 16×16.
const SIGNATURE_GRID = 64;

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function drawSource(
  source: CanvasImageSource,
  width: number,
  height: number,
): HTMLCanvasElement {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("تعذّر إنشاء سياق الرسم");

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, width, height);

  return canvas;
}

function averageLuminance(source: HTMLCanvasElement): number {
  const sample = createCanvas(16, 16);
  const context = sample.getContext("2d", { willReadFrequently: true });
  if (!context) return 255;

  context.drawImage(source, 0, 0, 16, 16);
  const pixels = context.getImageData(0, 0, 16, 16).data;
  let total = 0;

  for (let index = 0; index < pixels.length; index += 4) {
    total +=
      pixels[index] * 0.299 +
      pixels[index + 1] * 0.587 +
      pixels[index + 2] * 0.114;
  }

  return total / (pixels.length / 4);
}

const OCR_CONTRAST = 1.35;
// العتبة تحوّل النص إلى أبيض/أسود، فتقرأ Tesseract خطوط الواجهات
// الرقيقة أوضح بكثير من التدرج الرمادي وحده.
const OCR_THRESHOLD = 170;

/**
 * تكبير النص الصغير، تحويله لتدرج رمادي، رفع التباين، عكس الوضع الداكن،
 * ثم عتبة ثنائية. Tesseract نفسه يوصي برفع دقة الصورة قبل القراءة.
 */
function enhanceForOcr(source: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = createCanvas(source.width, source.height);
  const context = canvas.getContext("2d", {
    alpha: false,
    willReadFrequently: true,
  });
  if (!context) return source;

  const isDark = averageLuminance(source) < 105;

  context.drawImage(source, 0, 0);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = image.data;

  for (let index = 0; index < data.length; index += 4) {
    let gray =
      data[index] * 0.299 +
      data[index + 1] * 0.587 +
      data[index + 2] * 0.114;

    if (isDark) gray = 255 - gray;
    gray = (gray - 128) * OCR_CONTRAST + 128;

    const value = gray >= OCR_THRESHOLD ? 255 : 0;
    data[index] = value;
    data[index + 1] = value;
    data[index + 2] = value;
    data[index + 3] = 255;
  }

  context.putImageData(image, 0, 0);
  return canvas;
}

/**
 * بصمة إدراكية على شبكة 64×64. النص الصغير يغيّر عدة خلايا،
 * لذلك نستطيع التقاط ظهور رمز أو سطر قصير حتى لو بقيت معظم الشاشة ثابتة.
 */
function frameSignature(source: HTMLCanvasElement): string {
  const small = createCanvas(SIGNATURE_GRID, SIGNATURE_GRID);
  const context = small.getContext("2d", { willReadFrequently: true });
  if (!context) return "";

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, SIGNATURE_GRID, SIGNATURE_GRID);
  const pixels = context.getImageData(
    0,
    0,
    SIGNATURE_GRID,
    SIGNATURE_GRID,
  ).data;
  const gray: number[] = [];

  for (let index = 0; index < pixels.length; index += 4) {
    gray.push(
      pixels[index] * 0.299 +
        pixels[index + 1] * 0.587 +
        pixels[index + 2] * 0.114,
    );
  }

  const average = gray.reduce((sum, value) => sum + value, 0) / gray.length;
  let hash = "";

  for (let index = 0; index < gray.length; index += 4) {
    let nibble = 0;
    for (let bit = 0; bit < 4; bit += 1) {
      const sample = gray[index + bit] ?? 0;
      nibble = (nibble << 1) | (sample >= average ? 1 : 0);
    }
    hash += nibble.toString(16);
  }

  return hash;
}

function buildCapturedFrame(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
): CapturedFrame | null {
  if (!sourceWidth || !sourceHeight) return null;

  try {
    const previewScale = Math.min(1, PREVIEW_MAX_WIDTH / sourceWidth);
    const width = Math.max(1, Math.round(sourceWidth * previewScale));
    const height = Math.max(1, Math.round(sourceHeight * previewScale));
    const previewCanvas = drawSource(source, width, height);
    const dataUrl = previewCanvas.toDataURL(
      "image/jpeg",
      PREVIEW_JPEG_QUALITY,
    );

    // النص الصغير يحتاج دقة أعلى من نسخة Gemini. نكبّر الشاشات الصغيرة
    // حتى 3200px، ونُبقي الشاشات الكبيرة دون تصغير قاسٍ.
    let ocrCanvas = previewCanvas;
    let ocrWidth = width;
    let ocrHeight = height;

    try {
      const ocrScale =
        sourceWidth < OCR_MIN_WIDTH
          ? Math.min(OCR_MAX_SCALE, OCR_MAX_WIDTH / sourceWidth)
          : Math.min(1, OCR_MAX_WIDTH / sourceWidth);
      ocrWidth = Math.max(1, Math.round(sourceWidth * ocrScale));
      ocrHeight = Math.max(1, Math.round(sourceHeight * ocrScale));
      ocrCanvas = enhanceForOcr(drawSource(source, ocrWidth, ocrHeight));
    } catch {
      // إن فشل التحسين نستخدم نسخة المعاينة؛ الأفضل من فقدان اللقطة.
      ocrCanvas = previewCanvas;
      ocrWidth = width;
      ocrHeight = height;
    }

    return {
      dataUrl,
      ocrCanvas,
      width,
      height,
      ocrWidth,
      ocrHeight,
      signature: frameSignature(ocrCanvas),
    };
  } catch {
    return null;
  }
}

export function captureVideoFrame(
  video: HTMLVideoElement,
): CapturedFrame | null {
  return buildCapturedFrame(video, video.videoWidth, video.videoHeight);
}

export async function captureImageFile(
  file: Blob,
): Promise<CapturedFrame | null> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      try {
        return buildCapturedFrame(bitmap, bitmap.width, bitmap.height);
      } finally {
        bitmap.close();
      }
    } catch {
      // fallback to HTMLImageElement
    }
  }

  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const frame = buildCapturedFrame(
        img,
        img.naturalWidth || img.width,
        img.naturalHeight || img.height,
      );
      URL.revokeObjectURL(url);
      resolve(frame);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

const NIBBLE_BITS = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];

export function signatureDistance(first: string, second: string): number {
  if (!first || !second || first.length !== second.length) {
    return Number.MAX_SAFE_INTEGER;
  }

  let distance = 0;
  for (let index = 0; index < first.length; index += 1) {
    const a = Number.parseInt(first[index], 16);
    const b = Number.parseInt(second[index], 16);
    if (Number.isNaN(a) || Number.isNaN(b)) {
      return Number.MAX_SAFE_INTEGER;
    }
    distance += NIBBLE_BITS[a ^ b];
  }

  return distance;
}
