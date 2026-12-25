export interface EnhancedDimensions {
  width: number;
  height: number;
  wasUpscaled: boolean;
  wasDownscaled: boolean;
}

export interface EnhancedImageResult {
  base64: string;
  mimeType: string;
  previewUrl: string;
  width: number;
  height: number;
  enhanced: boolean;
  wasUpscaled: boolean;
  summaryNote: string;
}

/**
 * Computes optimal canvas target dimensions for reading low-quality or oversized math photos.
 * - Upscales small/pixelated screenshots (< 1400px longest side) up to 2.5x (capped at 1800px)
 *   so tiny fractions, negative signs, and exponents become easier to distinguish.
 * - Caps giant camera photos (> 2200px longest side) so JSON payloads remain fast and reliable.
 */
export function computeEnhancedDimensions(
  width: number,
  height: number,
): EnhancedDimensions {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const longest = Math.max(safeW, safeH);

  if (longest < 1000) {
    const scale = Math.min(2, 1280 / longest);
    return {
      width: Math.max(1, Math.round(safeW * scale)),
      height: Math.max(1, Math.round(safeH * scale)),
      wasUpscaled: scale > 1.05,
      wasDownscaled: false,
    };
  }

  if (longest > 1600) {
    const scale = 1600 / longest;
    return {
      width: Math.max(1, Math.round(safeW * scale)),
      height: Math.max(1, Math.round(safeH * scale)),
      wasUpscaled: false,
      wasDownscaled: true,
    };
  }

  return {
    width: safeW,
    height: safeH,
    wasUpscaled: false,
    wasDownscaled: false,
  };
}

function percentileFromHistogram(hist: Uint32Array, total: number, pct: number): number {
  const target = Math.max(1, Math.min(total, Math.ceil(total * pct)));
  let acc = 0;
  for (let i = 0; i < 256; i++) {
    acc += hist[i];
    if (acc >= target) return i;
  }
  return 255;
}

/**
 * Pure pixel-level enhancement for blurry, dim, shadowed, or low-contrast math photos.
 * 1. Normalizes uneven lighting / shadows on paper via an O(N) 2D integral image.
 * 2. Stretches global black-to-white contrast using 2nd/96th luminance percentiles.
 * 3. Applies a 3x3 unsharp mask to crisp up blurry numbers, fractions, and operators.
 */
export function enhanceLowQualityPixels(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): Uint8ClampedArray {
  const n = width * height;
  if (width < 3 || height < 3 || rgba.length < n * 4) {
    return rgba;
  }

  const lum = new Float32Array(n);
  const hist = new Uint32Array(256);

  for (let i = 0; i < n; i++) {
    const idx = i * 4;
    const l = 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
    lum[i] = l;
    const bin = Math.max(0, Math.min(255, Math.round(l)));
    hist[bin]++;
  }

  const p2 = percentileFromHistogram(hist, n, 0.02);
  const p50 = percentileFromHistogram(hist, n, 0.5);
  const p96 = percentileFromHistogram(hist, n, 0.96);
  const dynamicRange = p96 - p2;

  // Flat uniform frames do not benefit from contrast stretching
  if (dynamicRange < 8) {
    return rgba;
  }

  const isLightPaper = p50 >= 95;
  const stride = width + 1;
  const integral = new Float64Array((width + 1) * (height + 1));

  if (isLightPaper) {
    for (let y = 0; y < height; y++) {
      let rowSum = 0;
      const rowOffset = y * width;
      const intRow = (y + 1) * stride;
      const prevRow = y * stride;
      for (let x = 0; x < width; x++) {
        rowSum += lum[rowOffset + x];
        integral[intRow + x + 1] = integral[prevRow + x + 1] + rowSum;
      }
    }
  }

  const radius = Math.max(6, Math.min(48, Math.round(Math.min(width, height) / 14)));
  const invRange = 255 / Math.max(12, dynamicRange);
  const contrasted = new Uint8ClampedArray(n * 4);

  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(height - 1, y + radius);
    const rowTop = y0 * stride;
    const rowBottom = (y1 + 1) * stride;

    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const idx = i * 4;
      const origL = lum[i];

      let globalL = (origL - p2) * invRange;
      if (globalL < 0) globalL = 0;
      if (globalL > 255) globalL = 255;

      let targetL = globalL;
      if (isLightPaper) {
        const x0 = Math.max(0, x - radius);
        const x1 = Math.min(width - 1, x + radius);
        const area = (x1 - x0 + 1) * (y1 - y0 + 1);
        const sum =
          integral[rowBottom + x1 + 1] -
          integral[rowTop + x1 + 1] -
          integral[rowBottom + x0] +
          integral[rowTop + x0];
        const localMean = Math.max(24, sum / area);
        const localRatioL = Math.min(255, (origL / localMean) * 224);
        targetL = 0.52 * localRatioL + 0.48 * globalL;
      }

      // Gentle S-curve push on dark ink vs light paper
      const norm = targetL / 255;
      const boosted =
        norm < 0.45
          ? norm * 0.85
          : norm > 0.72
            ? Math.min(1, norm * 1.07)
            : norm;
      const finalL = Math.max(0, Math.min(255, boosted * 255));

      if (origL < 8) {
        const delta = finalL - origL;
        contrasted[idx] = Math.max(0, Math.min(255, rgba[idx] + delta));
        contrasted[idx + 1] = Math.max(0, Math.min(255, rgba[idx + 1] + delta));
        contrasted[idx + 2] = Math.max(0, Math.min(255, rgba[idx + 2] + delta));
      } else {
        const ratio = finalL / origL;
        // Blend luminance shift cleanly so pen color hints stay readable
        contrasted[idx] = Math.max(0, Math.min(255, Math.round(rgba[idx] * ratio)));
        contrasted[idx + 1] = Math.max(0, Math.min(255, Math.round(rgba[idx + 1] * ratio)));
        contrasted[idx + 2] = Math.max(0, Math.min(255, Math.round(rgba[idx + 2] * ratio)));
      }
      contrasted[idx + 3] = rgba[idx + 3];
    }
  }

  // 3x3 unsharp mask to sharpen soft focus / JPEG-blurred text edges
  const sharpened = new Uint8ClampedArray(contrasted);
  const amount = 0.45;
  const centerWeight = 1 + 4 * amount;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      const up = ((y - 1) * width + x) * 4;
      const down = ((y + 1) * width + x) * 4;
      const left = (y * width + (x - 1)) * 4;
      const right = (y * width + (x + 1)) * 4;

      for (let c = 0; c < 3; c++) {
        const val =
          contrasted[idx + c] * centerWeight -
          (contrasted[up + c] +
            contrasted[down + c] +
            contrasted[left + c] +
            contrasted[right + c]) *
            amount;
        sharpened[idx + c] = val < 0 ? 0 : val > 255 ? 255 : Math.round(val);
      }
    }
  }

  return sharpened;
}

function loadFileAsImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode this image file.'));
    };
    img.src = url;
  });
}

/**
 * Browser-side enhancement pipeline for uploaded / photographed / pasted math images.
 */
export async function prepareImageAttachment(
  file: File,
  autoEnhance = true,
): Promise<EnhancedImageResult> {
  const img = await loadFileAsImage(file);
  const origW = img.naturalWidth || img.width || 1;
  const origH = img.naturalHeight || img.height || 1;

  const dims = autoEnhance
    ? computeEnhancedDimensions(origW, origH)
    : {
        width: Math.min(origW, 2400),
        height: Math.min(origH, Math.round((origH * Math.min(origW, 2400)) / origW)),
        wasUpscaled: false,
        wasDownscaled: origW > 2400,
      };

  const canvas = document.createElement('canvas');
  canvas.width = dims.width;
  canvas.height = dims.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  if (!ctx) {
    throw new Error('Canvas image processing is unavailable in this browser.');
  }

  // Paint white backing first so transparent PNGs remain clearly readable
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, dims.width, dims.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, dims.width, dims.height);

  if (autoEnhance) {
    const imgData = ctx.getImageData(0, 0, dims.width, dims.height);
    const cleaned = enhanceLowQualityPixels(imgData.data, dims.width, dims.height);
    imgData.data.set(cleaned);
    ctx.putImageData(imgData, 0, 0);
  }

  // Use crisp PNG only for compact screenshots, fast high-quality JPEG for larger scans/photos
  const pixelCount = dims.width * dims.height;
  const outputMime = pixelCount <= 600_000 ? 'image/png' : 'image/jpeg';
  const dataUrl =
    outputMime === 'image/png'
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', 0.86);

  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const notes: string[] = [];
  if (autoEnhance) notes.push('contrast & sharpness boosted');
  if (dims.wasUpscaled) notes.push('upscaled for tiny symbols');
  if (dims.wasDownscaled) notes.push('resized for fast upload');

  return {
    base64,
    mimeType: outputMime,
    previewUrl: dataUrl,
    width: dims.width,
    height: dims.height,
    enhanced: autoEnhance,
    wasUpscaled: dims.wasUpscaled,
    summaryNote: notes.length > 0 ? notes.join(', ') : 'original quality preserved',
  };
}
