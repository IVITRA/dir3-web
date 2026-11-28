export interface CapturedFrame {
  dataUrl: string;
  width: number;
  height: number;
  signature: string;
}

const MAX_WIDTH = 1180;
const JPEG_QUALITY = 0.72;

function averageHash(source: HTMLCanvasElement): string {
  const small = document.createElement("canvas");
  small.width = 16;
  small.height = 16;

  const context = small.getContext("2d", { willReadFrequently: true });
  if (!context) return "";

  context.drawImage(source, 0, 0, 16, 16);
  const pixels = context.getImageData(0, 0, 16, 16).data;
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

  for (let index = 0; index < 64; index += 4) {
    let nibble = 0;
    for (let bit = 0; bit < 4; bit += 1) {
      const sample = gray[(index + bit) * 4] ?? 0;
      nibble = (nibble << 1) | (sample >= average ? 1 : 0);
    }
    hash += nibble.toString(16);
  }

  return hash;
}

export function captureVideoFrame(
  video: HTMLVideoElement,
): CapturedFrame | null {
  if (!video.videoWidth || !video.videoHeight) return null;

  const scale = Math.min(1, MAX_WIDTH / video.videoWidth);
  const width = Math.max(1, Math.round(video.videoWidth * scale));
  const height = Math.max(1, Math.round(video.videoHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d", { alpha: false });
  if (!context) return null;

  try {
    context.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
    const signature = averageHash(canvas);
    return { dataUrl, width, height, signature };
  } catch {
    return null;
  }
}

const NIBBLE_BITS = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];

export function signatureDistance(first: string, second: string): number {
  if (!first || !second || first.length !== second.length) return 64;

  let distance = 0;
  for (let index = 0; index < first.length; index += 1) {
    const a = Number.parseInt(first[index], 16);
    const b = Number.parseInt(second[index], 16);
    if (Number.isNaN(a) || Number.isNaN(b)) return 64;
    distance += NIBBLE_BITS[a ^ b];
  }

  return distance;
}
