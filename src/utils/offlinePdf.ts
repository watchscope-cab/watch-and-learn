import { cleanOfflineOcrText, recognizeImageTextOffline } from './offlineOcr';
import {
  formatBookStyleWriting,
  toSubscriptIfPossible,
  toSuperscriptIfPossible,
} from './bookStyleFormat.ts';
import { enhanceCanvasForOcr, isGarbledPdfText } from './imageEnhance.ts';

export interface PositionedPdfTextItem {
  str: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  hasEOL?: boolean;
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

export interface PdfTextLayerQuality {
  reliable: boolean;
  reasons: string[];
}

function normalizeNativePdfText(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]{2,}/g, ' ').trim())
    .filter((line) => line.length > 0)
    .join('\n')
    .trim();
}

function buildRowsFromItems(
  items: PositionedPdfTextItem[],
  medHeight: number,
  yTolerance: number,
): string {
  const rows: Array<{ y: number; items: PositionedPdfTextItem[] }> = [];
  for (const item of items) {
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

/**
 * Detects a clean two-column worksheet/textbook gutter so left column is read
 * top-to-bottom before the right column instead of mashing two questions on one line.
 */
function detectTwoColumnSplitX(
  items: PositionedPdfTextItem[],
  yTolerance: number,
): number | null {
  if (items.length < 6) return null;
  const minX = Math.min(...items.map((it) => it.x));
  const maxX = Math.max(
    ...items.map((it) => it.x + (typeof it.width === 'number' && it.width > 0 ? it.width : 10)),
  );
  const pageSpan = maxX - minX;
  if (pageSpan < 260) return null;

  const rows: Array<{ y: number; items: PositionedPdfTextItem[] }> = [];
  for (const item of items) {
    const existing = rows.find((row) => Math.abs(row.y - item.y) <= yTolerance);
    if (existing) {
      existing.items.push(item);
      existing.y = (existing.y * (existing.items.length - 1) + item.y) / existing.items.length;
    } else {
      rows.push({ y: item.y, items: [item] });
    }
  }
  if (rows.length < 3) return null;

  const minGutter = Math.max(48, pageSpan * 0.11);
  const gapMidpoints: number[] = [];
  const searchMin = minX + pageSpan * 0.30;
  const searchMax = minX + pageSpan * 0.70;

  for (const row of rows) {
    if (row.items.length < 2) continue;
    const sorted = [...row.items].sort((a, b) => a.x - b.x);
    let bestGap = 0;
    let bestMid = -1;
    for (let i = 0; i < sorted.length - 1; i++) {
      const left = sorted[i];
      const right = sorted[i + 1];
      const leftEnd = left.x + (typeof left.width === 'number' && left.width > 0 ? left.width : 0);
      const gap = right.x - leftEnd;
      const mid = (leftEnd + right.x) / 2;
      if (gap >= minGutter && mid >= searchMin && mid <= searchMax && gap > bestGap) {
        bestGap = gap;
        bestMid = mid;
      }
    }
    if (bestMid >= 0) {
      gapMidpoints.push(bestMid);
    }
  }

  if (gapMidpoints.length < 3) return null;
  const splitX = median(gapMidpoints);
  // Require the column gutter to be consistent across rows and avoid splitting wide full-width equations
  const alignedGaps = gapMidpoints.filter((m) => Math.abs(m - splitX) <= pageSpan * 0.08).length;
  if (alignedGaps < 3 || alignedGaps / rows.length < 0.45) return null;

  // Ensure very few items span straight across the column divider
  const crossing = items.filter((it) => {
    const end = it.x + (typeof it.width === 'number' && it.width > 0 ? it.width : 0);
    return it.x < splitX - 10 && end > splitX + 10;
  }).length;
  if (crossing > 1) return null;

  return splitX;
}

/**
 * Checks whether an extracted PDF text layer is accurate enough to use directly,
 * or whether the PDF should be read visually (OCR / AI vision) to capture scanned
 * text, embedded formula images, custom math fonts, or stacked fractions as-is.
 */
export function assessPdfTextLayerQuality(
  text: string,
  pageCount = 1,
): PdfTextLayerQuality {
  const clean = String(text || '').trim();
  const reasons: string[] = [];

  if (!clean || clean.length < 25) {
    reasons.push('Sparse or empty PDF text layer');
    return { reliable: false, reasons };
  }

  if (isGarbledPdfText(clean)) {
    reasons.push('Garbled or custom font encoding in PDF text layer');
  }

  const nonWsLen = clean.replace(/\s+/g, '').length;
  if (pageCount >= 1 && nonWsLen / pageCount < 25) {
    reasons.push('Very little selectable text per PDF page');
  }

  // Flag suspicious broken stacked fractions or vertical character fragments (e.g. "3\n4\n+\n1\n2")
  const lines = clean.split('\n').map((l) => l.trim()).filter(Boolean);
  const tinyMathLines = lines.filter((l) => l.length <= 2 && /^[0-9a-zA-Z+\-−×÷=_/().]$/.test(l));
  if (tinyMathLines.length >= 4 || (lines.length >= 5 && tinyMathLines.length / lines.length >= 0.25)) {
    reasons.push('Broken vertical math or stacked fractions in PDF text layer');
  }

  // Flag repeated missing-glyph/placeholder symbols common in broken math PDFs
  const placeholderMatches = clean.match(/[\uFFFD\uE000-\uF8FF□■◊▪]/g) || [];
  if (placeholderMatches.length >= 2) {
    reasons.push('Missing math glyphs or placeholder symbols in PDF text layer');
  }

  // Flag multiple question labels mashed onto the same line (unsplit multi-column PDF)
  const collidedRows = lines.filter((l) => {
    const matches = l.match(/(?:^|\s{2,})(?:Q(?:uestion)?\.?\s*\d+|\d+[.)])\s+/gi);
    return matches !== null && matches.length >= 2;
  });
  if (collidedRows.length >= 2) {
    reasons.push('Multiple columns or questions merged on the same line');
  }

  // Flag dangling or broken operators typical when a PDF drops graphic fractions/radicals
  const brokenMathRows = lines.filter((l) =>
    /(?:[=×÷]\s*[=+×÷]|[+\-−×÷*/]\s*$|^\s*[×÷*/])/.test(l) && !/^\s*[-*]\s+/.test(l),
  );
  if (brokenMathRows.length >= 2) {
    reasons.push('Broken math operators or missing fraction parts in PDF text layer');
  }

  return {
    reliable: reasons.length === 0,
    reasons,
  };
}

/**
 * Reconstructs natural top-to-bottom, left-to-right text lines from PDF.js text items,
 * including automatic two-column reading order for textbook worksheets.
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

  const splitX = detectTwoColumnSplitX(valid, yTolerance);
  if (splitX !== null) {
    const leftItems = valid.filter((it) => it.x < splitX);
    const rightItems = valid.filter((it) => it.x >= splitX);
    const leftText = buildRowsFromItems(leftItems, medHeight, yTolerance);
    const rightText = buildRowsFromItems(rightItems, medHeight, yTolerance);
    return [leftText, rightText].filter(Boolean).join('\n').trim();
  }

  return buildRowsFromItems(valid, medHeight, yTolerance);
}

export interface OfflinePdfResult {
  text: string;
  pageCount: number;
  usedOcr: boolean;
}

const MAX_OFFLINE_OCR_PDF_PAGES = 10;

async function countPageEmbeddedImages(
  page: import('pdfjs-dist').PDFPageProxy,
  pdfjs: typeof import('pdfjs-dist'),
): Promise<number> {
  try {
    const ops = await page.getOperatorList();
    if (!ops || !Array.isArray(ops.fnArray)) return 0;
    const opsMap = (pdfjs.OPS || {}) as Record<string, unknown>;
    const imgCodes = new Set<number>(
      [
        opsMap.paintImageXObject,
        opsMap.paintInlineImageXObject,
        opsMap.paintImageMaskXObject,
        opsMap.paintJpegXObject,
      ].filter((code): code is number => typeof code === 'number'),
    );
    let count = 0;
    for (const fn of ops.fnArray) {
      if (imgCodes.has(fn)) count++;
    }
    return count;
  } catch {
    return 0;
  }
}

/**
 * Reads the embedded selectable text layer from a PDF using PDF.js and checks
 * whether the extracted text is genuinely reliable or requires visual PDF OCR.
 */
export async function extractPdfTextLayerFast(
  file: File,
  onProgress?: (status: string) => void,
): Promise<{
  text: string;
  pageCount: number;
  pdf: import('pdfjs-dist').PDFDocumentProxy;
  reliable: boolean;
  reasons: string[];
}> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/offline-ocr/pdf.worker.min.mjs';

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const pageCount = pdf.numPages;

  const pageTexts: string[] = [];
  const allReasons: string[] = [];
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
          ...('hasEOL' in rawItem && rawItem.hasEOL ? { hasEOL: true } : {}),
        });
      }
    }
    const lineText = groupPdfTextItemsIntoLines(items);
    if (lineText) pageTexts.push(lineText);

    const pageQuality = assessPdfTextLayerQuality(lineText, 1);
    if (!pageQuality.reliable) {
      allReasons.push(...pageQuality.reasons);
    } else {
      const imageCount = await countPageEmbeddedImages(page, pdfjs);
      // Flag pages with embedded equation/formula images or scanned pages containing sparse text
      if (imageCount >= 3 || (imageCount >= 1 && lineText.replace(/\s+/g, '').length < 350)) {
        allReasons.push(`PDF page ${p} contains embedded images or scanned math`);
      }
    }
    page.cleanup?.();
  }

  const combinedText = normalizeNativePdfText(pageTexts.join('\n\n'));
  const overallQuality = assessPdfTextLayerQuality(combinedText, pageCount);
  const uniqueReasons = Array.from(new Set([...overallQuality.reasons, ...allReasons]));

  return {
    text: combinedText,
    pageCount,
    pdf,
    reliable: uniqueReasons.length === 0,
    reasons: uniqueReasons,
  };
}

/**
 * Extracts text from a PDF file 100% offline using bundled PDF.js.
 * - Clean native text PDFs extract faithfully and instantly across all pages.
 * - Scanned, image-only, or garbled PDFs automatically fall back to crisp 2.4x local OCR per page.
 */
export async function extractPdfTextOffline(
  file: File,
  onProgress?: (status: string) => void,
): Promise<OfflinePdfResult> {
  // 1. Try fast native text-layer extraction only when the text layer is reliable
  const { text: combinedText, pageCount, pdf, reliable } = await extractPdfTextLayerFast(
    file,
    onProgress,
  );
  if (reliable && combinedText.length >= 25) {
    return { text: combinedText, pageCount, usedOcr: false };
  }

  // 2. Scanned/image-only/garbled PDF: render pages at crisp 2.4x scale and run local offline OCR
  const ocrPages = Math.min(pageCount, MAX_OFFLINE_OCR_PDF_PAGES);
  const ocrTexts: string[] = [];
  for (let p = 1; p <= ocrPages; p++) {
    onProgress?.(`Scanning PDF page ${p}/${ocrPages} offline (OCR)...`);
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 2.4 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) continue;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    enhanceCanvasForOcr(canvas, true);
    const pageOcr = await recognizeImageTextOffline(canvas);
    page.cleanup?.();
    if (pageOcr) ocrTexts.push(pageOcr);
  }
  pdf.cleanup?.();

  const ocrCombined = cleanOfflineOcrText(ocrTexts.join('\n\n'));
  return {
    text: ocrCombined || combinedText,
    pageCount,
    usedOcr: ocrCombined.length > 0,
  };
}
