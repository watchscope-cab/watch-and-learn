import { cleanOfflineOcrText, recognizeImageTextOffline } from './offlineOcr';

export interface PositionedPdfTextItem {
  str: string;
  x: number;
  y: number;
}

/**
 * Reconstructs natural top-to-bottom, left-to-right text lines from PDF.js text items.
 */
export function groupPdfTextItemsIntoLines(items: PositionedPdfTextItem[]): string {
  const valid = items.filter((item) => item && item.str && item.str.trim().length > 0);
  if (valid.length === 0) return '';

  // Group items that share roughly the same baseline Y coordinate (within 4px)
  const rows: Array<{ y: number; items: PositionedPdfTextItem[] }> = [];
  for (const item of valid) {
    const existing = rows.find((row) => Math.abs(row.y - item.y) <= 4);
    if (existing) {
      existing.items.push(item);
      existing.y = (existing.y + item.y) / 2;
    } else {
      rows.push({ y: item.y, items: [item] });
    }
  }

  // PDF coordinates grow upward, so sort rows descending by Y
  rows.sort((a, b) => b.y - a.y);

  return rows
    .map((row) => {
      row.items.sort((a, b) => a.x - b.x);
      return row.items
        .map((it) => it.str.trim())
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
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
        items.push({
          str: rawItem.str,
          x: Number(transform[4]) || 0,
          y: Number(transform[5]) || 0,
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
