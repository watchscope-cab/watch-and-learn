import { cleanOfflineOcrText, recognizeImageTextOffline } from './offlineOcr';
import {
  formatBookStyleWriting,
  toSubscriptIfPossible,
  toSuperscriptIfPossible,
} from './bookStyleFormat.ts';

export interface PositionedPdfTextItem {
  str: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function joinRowItems(
  items: PositionedPdfTextItem[],
  rowBaseY: number,
  rowBaseHeight: number,
): string {
  const sorted = [...items].sort((a, b) => a.x - b.x);
  let out = '';
  let prev: PositionedPdfTextItem | null = null;

  for (const item of sorted) {
    let chunk = item.str.replace(/\s+/g, ' ').trim();
    if (!chunk) continue;

    if (!prev) {
      out = chunk;
      prev = item;
      continue;
    }

    // Reconstruct book-style superscripts/subscripts from raised/lowered smaller-height PDF glyphs
    let isScriptToken = false;
    const curHeight = typeof item.height === 'number' && item.height > 0 ? item.height : 0;
    if (
      rowBaseHeight > 0 &&
      curHeight > 0 &&
      curHeight <= rowBaseHeight * 0.82 &&
      !/^[.,;:!?%)\]}'°]+$/.test(chunk) &&
      /[A-Za-z0-9)\]}]$/.test(out)
    ) {
      const yOffset = item.y - rowBaseY;
      if (yOffset >= rowBaseHeight * 0.24) {
        const sup = toSuperscriptIfPossible(chunk);
        if (sup) {
          chunk = sup;
          isScriptToken = true;
        }
      } else if (yOffset <= -rowBaseHeight * 0.20) {
        const sub = toSubscriptIfPossible(chunk);
        if (sub) {
          chunk = sub;
          isScriptToken = true;
        }
      }
    }

    const prevEndKnown = typeof prev.width === 'number' && Number.isFinite(prev.width) && prev.width > 0;
    const prevHeight = typeof prev.height === 'number' && prev.height > 0 ? prev.height : 9;
    const gap = prevEndKnown ? item.x - (prev.x + (prev.width as number)) : Number.POSITIVE_INFINITY;

    const noSpaceBefore = isScriptToken || /^[.,;:!?%)\]}°']/.test(chunk);
    const noSpaceAfter = /[(\[{₹$£€]$/.test(out);

    let needsSpace = true;
    if (noSpaceBefore || noSpaceAfter) {
      needsSpace = false;
    } else if (prevEndKnown) {
      // Only insert a space when the actual horizontal gap between glyphs is wider than kerning
      const spaceThreshold = Math.max(1.2, prevHeight * 0.14);
      needsSpace = gap > spaceThreshold;
    }

    // Keep decimal numbers tight (e.g. "1." + "2" or "1" + ".2")
    if (/\d\.$/.test(out) && /^\d/.test(chunk) && prevEndKnown && gap <= prevHeight * 0.35) {
      needsSpace = false;
    }

    out = needsSpace ? `${out} ${chunk}` : `${out}${chunk}`;
    prev = item;
  }

  return formatBookStyleWriting(
    out
      .replace(/\s+/g, ' ')
      .replace(/\(\s+([a-zA-ZivxIVX]+|\d+)\s+\)/g, '($1)')
      .trim(),
  );
}

/**
 * Reconstructs natural top-to-bottom, left-to-right text lines from PDF.js text items.
 */
export function groupPdfTextItemsIntoLines(items: PositionedPdfTextItem[]): string {
  const valid = items.filter((item) => item && item.str && item.str.trim().length > 0);
  if (valid.length === 0) return '';

  const heights = valid
    .map((it) => (typeof it.height === 'number' && it.height > 0 ? it.height : 0))
    .filter((h) => h > 0);
  const medHeight = median(heights);
  // Dynamic baseline tolerance keeps superscripts/shifted math tokens on the same line
  // without merging tightly spaced textbook lines together.
  const yTolerance = medHeight > 0 ? Math.min(6, Math.max(2.5, medHeight * 0.42)) : 4;

  // Group items that share roughly the same baseline Y coordinate
  const rows: Array<{ y: number; items: PositionedPdfTextItem[] }> = [];
  for (const item of valid) {
    const existing = rows.find((row) => Math.abs(row.y - item.y) <= yTolerance);
    if (existing) {
      existing.items.push(item);
      existing.y = (existing.y * (existing.items.length - 1) + item.y) / existing.items.length;
    } else {
      rows.push({ y: item.y, items: [item] });
    }
  }

  // PDF coordinates grow upward, so sort rows descending by Y
  rows.sort((a, b) => b.y - a.y);

  return rows
    .map((row) => {
      const rowHeights = row.items
        .map((it) => (typeof it.height === 'number' && it.height > 0 ? it.height : 0))
        .filter((h) => h > 0);
      const rowBaseHeight = rowHeights.length > 0 ? Math.max(...rowHeights) : medHeight;
      const baseItems = row.items.filter(
        (it) => typeof it.height !== 'number' || it.height >= rowBaseHeight * 0.85,
      );
      const rowBaseY = baseItems.length > 0 ? median(baseItems.map((it) => it.y)) : row.y;
      return joinRowItems(row.items, rowBaseY, rowBaseHeight);
    })
    .filter(Boolean)
    .join('\n')
    .trim();
}

export interface OfflinePdfResult {
  text: string;
  pageCount: number;
  usedOcr: boolean;
}

const MAX_OFFLINE_OCR_PDF_PAGES = 6;

/**
 * Reads only the embedded selectable text layer from a PDF using PDF.js.
 * Runs in milliseconds with no OCR or server upload.
 */
export async function extractPdfTextLayerFast(
  file: File,
  onProgress?: (status: string) => void,
): Promise<{ text: string; pageCount: number; pdf: import('pdfjs-dist').PDFDocumentProxy }> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/offline-ocr/pdf.worker.min.mjs';

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const pageCount = pdf.numPages;

  const pageTexts: string[] = [];
  for (let p = 1; p <= pageCount; p++) {
    if (pageCount > 1 && (p === 1 || p % 3 === 0 || p === pageCount)) {
      onProgress?.(`Reading PDF page ${p}/${pageCount}...`);
    }
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items: PositionedPdfTextItem[] = [];
    for (const rawItem of content.items) {
      if ('str' in rawItem && typeof rawItem.str === 'string') {
        const transform = Array.isArray(rawItem.transform) ? rawItem.transform : [1, 0, 0, 1, 0, 0];
        const rawWidth = 'width' in rawItem ? Number(rawItem.width) : NaN;
        const rawHeight =
          'height' in rawItem && Number(rawItem.height) > 0
            ? Number(rawItem.height)
            : Math.abs(Number(transform[3]) || Number(transform[0]) || 0);
        items.push({
          str: rawItem.str,
          x: Number(transform[4]) || 0,
          y: Number(transform[5]) || 0,
          ...(Number.isFinite(rawWidth) && rawWidth > 0 ? { width: rawWidth } : {}),
          ...(Number.isFinite(rawHeight) && rawHeight > 0 ? { height: rawHeight } : {}),
        });
      }
    }
    const lineText = groupPdfTextItemsIntoLines(items);
    if (lineText) pageTexts.push(lineText);
  }

  return {
    text: cleanOfflineOcrText(pageTexts.join('\n\n')),
    pageCount,
    pdf,
  };
}

/**
 * Extracts text from a PDF file 100% offline using bundled PDF.js.
 * - Text-based PDFs extract cleanly and instantly across all pages.
 * - Scanned image-only PDFs automatically fall back to local offline OCR per page.
 */
export async function extractPdfTextOffline(
  file: File,
  onProgress?: (status: string) => void,
): Promise<OfflinePdfResult> {
  // 1. Try fast native text-layer extraction across all pages
  const { text: combinedText, pageCount, pdf } = await extractPdfTextLayerFast(file, onProgress);
  if (combinedText.length >= 12) {
    return { text: combinedText, pageCount, usedOcr: false };
  }

  // 2. Scanned/image-only PDF: render pages to canvas and run local offline OCR
  const ocrPages = Math.min(pageCount, MAX_OFFLINE_OCR_PDF_PAGES);
  const ocrTexts: string[] = [];
  for (let p = 1; p <= ocrPages; p++) {
    onProgress?.(`Scanning PDF page ${p}/${ocrPages} offline (OCR)...`);
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 1.8 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    const pageOcr = await recognizeImageTextOffline(canvas);
    if (pageOcr) ocrTexts.push(pageOcr);
  }

  return {
    text: cleanOfflineOcrText(ocrTexts.join('\n\n')),
    pageCount,
    usedOcr: true,
  };
}
