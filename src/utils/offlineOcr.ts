/**
 * 100% offline image/photo OCR engine powered by locally hosted Tesseract.js WASM assets
 * under `/offline-ocr/` — zero external CDN calls or internet required.
 */

export const OFFLINE_OCR_CACHE_NAME = 'mathboard-offline-ocr';
export const OFFLINE_OCR_ASSET_URLS = [
  '/offline-ocr/pdf.worker.min.mjs',
  '/offline-ocr/worker.min.js',
  '/offline-ocr/tesseract-core-lstm.wasm.js',
  '/offline-ocr/eng.traineddata.gz',
] as const;

let cachedWorkerPromise: Promise<import('tesseract.js').Worker> | null = null;
let prewarmStarted = false;

/**
 * Cleans raw OCR output into crisp math-ready lines without corrupting English words.
 */
export function cleanOfflineOcrText(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/\s+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]{2,}/g, ' ').trim())
    .filter((line) => line.length > 0 && !/^[~`'"_|\\]+$/.test(line))
    .join('\n')
    .trim();
}

/**
 * Silently downloads and caches the local PDF worker + OCR model files in Cache Storage
 * so offline PDF/image/photo input works even if the user loses internet before first scan.
 */
export function prewarmOfflineOcrAssets(): void {
  if (prewarmStarted) return;
  if (typeof window === 'undefined' || !('caches' in window)) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  prewarmStarted = true;

  const run = async () => {
    try {
      const cache = await caches.open(OFFLINE_OCR_CACHE_NAME);
      await Promise.allSettled([
        ...OFFLINE_OCR_ASSET_URLS.map(async (url) => {
          const hit = await cache.match(url);
          if (hit) return;
          const res = await fetch(url);
          if (res.ok) {
            await cache.put(url, res);
          }
        }),
        import('pdfjs-dist'),
        import('tesseract.js'),
      ]);
    } catch {
      // Ignore cache quota or offline errors during background prewarm
    }
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(() => void run(), { timeout: 5000 });
  } else {
    globalThis.setTimeout(() => void run(), 2500);
  }
}

async function getOfflineOcrWorker(): Promise<import('tesseract.js').Worker> {
  if (!cachedWorkerPromise) {
    cachedWorkerPromise = (async () => {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng', 1, {
        workerPath: '/offline-ocr/worker.min.js',
        corePath: '/offline-ocr/tesseract-core-lstm.wasm.js',
        langPath: '/offline-ocr',
        workerBlobURL: false,
        gzip: true,
        cacheMethod: 'write',
      });
      return worker;
    })().catch((err) => {
      cachedWorkerPromise = null;
      throw err;
    });
  }
  return cachedWorkerPromise;
}

/**
 * Runs local browser OCR on an image File, Blob, or Canvas element completely offline.
 */
export async function recognizeImageTextOffline(
  source: File | Blob | HTMLCanvasElement | string,
  onProgress?: (percent: number) => void,
): Promise<string> {
  onProgress?.(10);
  const worker = await getOfflineOcrWorker();
  onProgress?.(45);
  const result = await worker.recognize(source);
  onProgress?.(95);
  const cleaned = cleanOfflineOcrText(result.data?.text || '');
  onProgress?.(100);
  return cleaned;
}
