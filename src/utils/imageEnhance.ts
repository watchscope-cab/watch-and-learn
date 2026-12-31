/**
 * Pure image & text quality utilities for improving low-resolution, dim, blurry,
 * shadowy, or garbled PDFs, camera scans, photos, and legacy documents before OCR / AI reading.
 */

/**
 * Detects whether a PDF page text layer looks garbled/broken (e.g., bad font encoding,
 * replacement characters, or mostly control/private-use glyphs) so we fall back to visual OCR.
 */
export function isGarbledPdfText(text: string): boolean {
  const clean = (text || '').trim();
  if (clean.length < 25) return true;
  let bad = 0;
  for (let i = 0; i < clean.length; i++) {
    const code = clean.charCodeAt(i);
    if (code === 0xfffd || (code >= 0xe000 && code <= 0xf8ff) || (code < 32 && code !== 10 && code !== 13 && code !== 9)) {
      bad++;
    }
  }
  return bad / clean.length > 0.08;
}

/**
 * Strips basic RTF control words so .rtf Word documents can be read cleanly.
 */
export function stripRtfFormatting(rtf: string): string {
  if (!rtf || typeof rtf !== 'string') return '';
  if (!rtf.trimStart().startsWith('{\\rtf')) return rtf;
  return rtf
    .replace(/\\par[d]?\b/g, '\n')
    .replace(/\\line\b/g, '\n')
    .replace(/\\tab\b/g, '\t')
    .replace(/\\'([0-9a-fA-F]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\u(-?\d+)\??/g, (_, num: string) => {
      const code = Number(num);
      return Number.isFinite(code) ? String.fromCharCode(code < 0 ? code + 65536 : code) : '';
    })
    .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Applies percentile-based contrast auto-leveling directly to RGBA pixel data
 * so dim, low-contrast, yellowed, or shadowy textbook photos become crisp and readable.
 * Returns true if the image had low contrast and was enhanced.
 */
export function stretchImageContrastRgba(
  data: Uint8ClampedArray,
  lowPercentile = 0.02,
  highPercentile = 0.98,
): boolean {
  const pixelCount = Math.floor(data.length / 4);
  if (pixelCount < 16) return false;

  const hist = new Uint32Array(256);
  // Sample up to ~200k pixels evenly for fast mobile execution
  const step = Math.max(1, Math.floor(pixelCount / 200000));
  let sampled = 0;

  for (let p = 0; p < pixelCount; p += step) {
    const i = p * 4;
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    hist[lum]++;
    sampled++;
  }

  const lowTarget = Math.max(1, Math.floor(sampled * lowPercentile));
  const highTarget = Math.max(lowTarget + 1, Math.floor(sampled * highPercentile));

  let acc = 0;
  let low = 0;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= lowTarget) {
      low = v;
      break;
    }
  }

  acc = 0;
  let high = 255;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= highTarget) {
      high = v;
      break;
    }
  }

  const span = high - low;
  // Already full-contrast crisp black-on-white image
  if (span >= 225 && low <= 15 && high >= 240) return false;
  if (span < 12) return false;

  const scale = 255 / span;
  const medianLow = low > 45;
  const isVeryDim = high < 185;
  for (let i = 0; i < data.length; i += 4) {
    // Gently push slightly grey/yellowed backgrounds toward clean white while preserving faint ink
    let r = (data[i] - low) * scale;
    let g = (data[i + 1] - low) * scale;
    let b = (data[i + 2] - low) * scale;
    if (isVeryDim || medianLow) {
      // Mild gamma brightening lifts shadowed paper without washing out thin pencil strokes
      r = r > 0 ? Math.pow(Math.min(255, r) / 255, 0.92) * 255 : 0;
      g = g > 0 ? Math.pow(Math.min(255, g) / 255, 0.92) * 255 : 0;
      b = b > 0 ? Math.pow(Math.min(255, b) / 255, 0.92) * 255 : 0;
    }
    data[i] = r < 0 ? 0 : r > 255 ? 255 : Math.round(r);
    data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : Math.round(g);
    data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : Math.round(b);
  }
  return true;
}

/**
 * Applies a gentle 3x3 sharpening pass over RGBA pixels to crispen blurry edges
 * on low-resolution camera scans and photos without creating heavy noise.
 */
export function sharpenImageRgba(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount = 0.45,
): void {
  if (width < 3 || height < 3 || amount <= 0) return;
  const copy = new Uint8ClampedArray(data);
  const stride = width * 4;
  const centerWeight = 1 + 4 * amount;

  for (let y = 1; y < height - 1; y++) {
    const row = y * stride;
    for (let x = 1; x < width - 1; x++) {
      const i = row + x * 4;
      for (let c = 0; c < 3; c++) {
        const val =
          copy[i + c] * centerWeight -
          amount *
            (copy[i - 4 + c] + copy[i + 4 + c] + copy[i - stride + c] + copy[i + stride + c]);
        data[i + c] = val < 0 ? 0 : val > 255 ? 255 : Math.round(val);
      }
    }
  }
}

/**
 * Enhances a canvas in-place for high-accuracy OCR / multimodal reading of low-quality
 * PDFs, blurry photos, and shadowy camera scans.
 */
export function enhanceCanvasForOcr(canvas: HTMLCanvasElement, aggressive = false): void {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || canvas.width < 4 || canvas.height < 4) return;
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const stretched = stretchImageContrastRgba(imageData.data);
  if (aggressive || stretched) {
    sharpenImageRgba(imageData.data, canvas.width, canvas.height, aggressive ? 0.6 : 0.4);
  }
  ctx.putImageData(imageData, 0, 0);
}

export interface PreparedImageAttachment {
  base64: string;
  mimeType: string;
  previewUrl: string | null;
  summaryNote: string;
  wasUpscaled: boolean;
  width: number;
  height: number;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error || new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image could not be decoded in browser.'));
    };
    img.src = url;
  });
}

function guessImageMime(file: File): string {
  if (file.type && file.type.startsWith('image/')) return file.type;
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  if (name.endsWith('.gif')) return 'image/gif';
  if (name.endsWith('.bmp')) return 'image/bmp';
  if (name.endsWith('.heic')) return 'image/heic';
  if (name.endsWith('.heif')) return 'image/heif';
  if (name.endsWith('.tif') || name.endsWith('.tiff')) return 'image/tiff';
  if (name.endsWith('.avif')) return 'image/avif';
  return 'image/jpeg';
}

/**
 * Prepares any uploaded image, photo, or camera scan for OCR/AI reading.
 * Upscales low-resolution shots, applies auto-contrast + sharpening when enabled,
 * and falls back to raw bytes for formats browsers cannot decode directly (e.g., HEIC/TIFF).
 */
export async function prepareImageAttachment(
  file: File,
  autoEnhance = true,
): Promise<PreparedImageAttachment> {
  try {
    const img = await loadImageFromFile(file);
    const srcW = Math.max(1, img.naturalWidth || img.width || 1);
    const srcH = Math.max(1, img.naturalHeight || img.height || 1);
    const maxDim = Math.max(srcW, srcH);

    let scale = 1;
    let wasUpscaled = false;
    if (maxDim < 1800) {
      scale = Math.min(2.5, 1900 / maxDim);
      wasUpscaled = scale > 1.05;
    } else if (maxDim > 2400) {
      scale = 2400 / maxDim;
    }

    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let enhanced = false;
    if (autoEnhance) {
      const imageData = ctx.getImageData(0, 0, targetW, targetH);
      const stretched = stretchImageContrastRgba(imageData.data, 0.015, 0.985);
      // Sharpen softly on low-contrast or upscaled scans so tiny exponents, signs & fractions stay crisp
      if (stretched || wasUpscaled) {
        sharpenImageRgba(imageData.data, targetW, targetH, wasUpscaled ? 0.65 : 0.45);
        ctx.putImageData(imageData, 0, 0);
        enhanced = true;
      }
    }

    const mimeType = 'image/jpeg';
    const dataUrl = canvas.toDataURL(mimeType, 0.95);
    const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;

    const tags: string[] = [];
    if (wasUpscaled) tags.push('upscaled');
    if (enhanced) tags.push('enhanced');
    else if (!autoEnhance) tags.push('original');
    else tags.push('clear');
    const summaryNote = `${tags.join(' · ')} · ${targetW}×${targetH}`;

    return {
      base64,
      mimeType,
      previewUrl: dataUrl,
      summaryNote,
      wasUpscaled,
      width: targetW,
      height: targetH,
    };
  } catch {
    const dataUrl = await readFileAsDataUrl(file);
    const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    const mimeType = guessImageMime(file);
    return {
      base64,
      mimeType,
      previewUrl: null,
      summaryNote: 'raw file · OCR ready',
      wasUpscaled: false,
      width: 0,
      height: 0,
    };
  }
}

