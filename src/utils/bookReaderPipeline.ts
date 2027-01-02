import type {
  BookReaderAttachmentPayload,
  ExtractedReaderBook,
  ReaderChapter,
} from '../types/bookReader';
import {
  countReaderQuestionItems,
  detectBookMetadataFromText,
  detectDocumentFileType,
  mergeReaderChapters,
  normalizeReaderChapters,
  parseReaderBookFromText,
  READER_PAGE_PREFIX,
} from './bookReaderHelpers';
import { formatBookStyleWriting } from './bookStyleFormat';
import { extractDocxTextOffline } from './offlineDocx';
import { recognizeImageTextOffline } from './offlineOcr';
import {
  assessPdfTextLayerQuality,
  groupPdfTextItemsIntoLines,
  type PositionedPdfTextItem,
} from './offlinePdf';
import {
  enhanceCanvasForOcr,
  isGarbledPdfText,
  stripRtfFormatting,
} from './imageEnhance';

export interface ExtractionProgress {
  stage: string;
  percent: number;
}

export interface BookPageRange {
  from?: number;
  to?: number;
}

const MAX_TEXT_CHUNK_CHARS = 6500;
const MAX_SCANNED_PDF_PAGES = 30;
const MAX_IMAGES_PER_AI_BATCH = 2;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function compressImageFileToBase64(
  file: File,
  maxDimension = 2200,
  minDimension = 1400,
  quality = 0.92,
): Promise<{ base64: string; mimeType: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not decode image ${file.name}.`));
      el.src = objectUrl;
    });
    const natW = Math.max(1, img.naturalWidth || 1);
    const natH = Math.max(1, img.naturalHeight || 1);
    const longest = Math.max(natW, natH);
    // Upscale tiny low-resolution photos so faint math symbols & Urdu dots stay crisp
    const scale =
      longest < minDimension
        ? Math.min(2.2, minDimension / longest)
        : Math.min(1, maxDimension / longest);
    const width = Math.max(1, Math.round(natW * scale));
    const height = Math.max(1, Math.round(natH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas is unavailable.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);
    // Auto-level dim/shadowy pages and gently sharpen blurry text
    enhanceCanvasForOcr(canvas, longest < 1000);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const base64 = dataUrl.split(',')[1] || '';
    return { base64, mimeType: 'image/jpeg' };
  } catch {
    // Fallback: send raw image bytes directly (supports HEIC/TIFF/exotic formats AI can decode)
    const buffer = await file.arrayBuffer();
    return {
      base64: arrayBufferToBase64(buffer),
      mimeType: file.type && file.type.startsWith('image/') ? file.type : 'image/jpeg',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function splitTextIntoPageChunks(fullText: string, maxChars = MAX_TEXT_CHUNK_CHARS): string[] {
  const trimmed = fullText.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxChars) return [trimmed];

  const blocks = trimmed.split(/(?=\[\[PAGE:\d+\]\])/g);
  const chunks: string[] = [];
  let current = '';

  for (const block of blocks) {
    if (current.length + block.length > maxChars && current.trim().length > 0) {
      chunks.push(current.trim());
      current = block;
    } else {
      current += (current ? '\n\n' : '') + block;
    }
  }
  if (current.trim()) chunks.push(current.trim());

  // Safety split if a single page is larger than maxChars
  const safeChunks: string[] = [];
  for (const chunk of chunks) {
    if (chunk.length <= maxChars * 1.25) {
      safeChunks.push(chunk);
    } else {
      for (let i = 0; i < chunk.length; i += maxChars) {
        safeChunks.push(chunk.slice(i, i + maxChars));
      }
    }
  }
  return safeChunks;
}

interface AiExtractResponse {
  bookName: string;
  subject: string;
  classLevel: number;
  warnings: string[];
  chapters: ReaderChapter[];
}

async function callServerBookExtract(payload: {
  textChunk?: string;
  files?: BookReaderAttachmentPayload[];
  fileName: string;
  classHint?: number;
  subjectHint?: string;
}): Promise<AiExtractResponse> {
  const res = await fetch('/api/book-reader/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<AiExtractResponse> & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || `AI extraction failed (${res.status}).`);
  }
  return {
    bookName:
      typeof data.bookName === 'string' && data.bookName.trim()
        ? data.bookName.trim()
        : payload.fileName,
    subject:
      typeof data.subject === 'string' && data.subject.trim()
        ? data.subject.trim()
        : payload.subjectHint || 'Mathematics',
    classLevel:
      typeof data.classLevel === 'number' && data.classLevel >= 1 && data.classLevel <= 12
        ? Math.floor(data.classLevel)
        : payload.classHint || 9,
    warnings: Array.isArray(data.warnings) ? data.warnings : [],
    chapters: normalizeReaderChapters(Array.isArray(data.chapters) ? data.chapters : []),
  };
}

function base64JpegToCanvas(base64: string, mimeType: string): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, img.naturalWidth || 1);
      canvas.height = Math.max(1, img.naturalHeight || 1);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas unavailable.'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      resolve(canvas);
    };
    img.onerror = () => reject(new Error('Image decode failed.'));
    img.src = `data:${mimeType};base64,${base64}`;
  });
}

async function readPdfFile(
  file: File,
  onProgress?: (p: ExtractionProgress) => void,
  pageRange?: BookPageRange,
): Promise<{
  text: string;
  pageCount: number;
  selectedCount: number;
  scannedImages: BookReaderAttachmentPayload[];
  usedOcr: boolean;
  truncatedScannedCount: number;
}> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/offline-ocr/pdf.worker.min.mjs';

  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const pageCount = pdf.numPages;

  const startPage =
    pageRange?.from && pageRange.from >= 1
      ? Math.min(pageCount, Math.floor(pageRange.from))
      : 1;
  const endPage =
    pageRange?.to && pageRange.to >= startPage
      ? Math.min(pageCount, Math.floor(pageRange.to))
      : pageCount;
  const selectedCount = Math.max(0, endPage - startPage + 1);

  const pageBlocks: string[] = [];
  const scannedPageNums: number[] = [];

  for (let p = startPage; p <= endPage; p++) {
    onProgress?.({
      stage: `Reading ${file.name} (page ${p} of ${endPage})…`,
      percent: 5 + Math.round(((p - startPage + 1) / Math.max(1, selectedCount)) * 24),
    });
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
    page.cleanup?.();
    // Per-page check: only trust text layer when it's dense, ungarbled, and free of broken math/column collisions
    const pageQuality = lineText ? assessPdfTextLayerQuality(lineText, 1) : { reliable: false };
    if (lineText && !isGarbledPdfText(lineText) && pageQuality.reliable) {
      pageBlocks.push(`${READER_PAGE_PREFIX}${p}]]\n${lineText}`);
    } else {
      scannedPageNums.push(p);
    }
  }

  if (scannedPageNums.length === 0) {
    pdf.cleanup?.();
    return {
      text: pageBlocks.join('\n\n'),
      pageCount,
      selectedCount,
      scannedImages: [],
      usedOcr: false,
      truncatedScannedCount: 0,
    };
  }

  // Render sparse, low-quality, image-only, or garbled PDF pages with contrast/sharpen enhancement
  const pagesToScan = scannedPageNums.slice(0, MAX_SCANNED_PDF_PAGES);
  const truncatedScannedCount = Math.max(0, scannedPageNums.length - pagesToScan.length);
  const scannedImages: BookReaderAttachmentPayload[] = [];
  const offlineOcrBlocks: string[] = [];
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;

  for (let i = 0; i < pagesToScan.length; i++) {
    const p = pagesToScan[i];
    onProgress?.({
      stage: `Enhancing & scanning PDF page ${p} (${i + 1} of ${pagesToScan.length})…`,
      percent: 29 + Math.round(((i + 1) / Math.max(1, pagesToScan.length)) * 18),
    });
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 2.35 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      page.cleanup?.();
      continue;
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    enhanceCanvasForOcr(canvas, true);
    page.cleanup?.();

    if (isOnline) {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.93);
      const base64 = dataUrl.split(',')[1] || '';
      if (base64) {
        scannedImages.push({
          base64,
          mimeType: 'image/jpeg',
          fileName: file.name,
          pageNumber: p,
        });
      }
    } else {
      const ocrText = await recognizeImageTextOffline(canvas);
      if (ocrText) {
        offlineOcrBlocks.push(`${READER_PAGE_PREFIX}${p}]]\n${formatBookStyleWriting(ocrText)}`);
      }
    }
  }

  pdf.cleanup?.();

  return {
    text: [...pageBlocks, ...offlineOcrBlocks].join('\n\n'),
    pageCount,
    selectedCount,
    scannedImages,
    usedOcr: true,
    truncatedScannedCount,
  };
}

async function readWordFile(file: File): Promise<string> {
  const lowerName = (file.name || '').toLowerCase();
  if (
    lowerName.endsWith('.txt') ||
    lowerName.endsWith('.md') ||
    lowerName.endsWith('.csv') ||
    file.type.startsWith('text/')
  ) {
    const plain = await file.text();
    if (plain.trim()) return formatBookStyleWriting(plain);
  }
  if (lowerName.endsWith('.rtf') || file.type === 'application/rtf') {
    const rtf = await file.text();
    const plain = stripRtfFormatting(rtf);
    if (plain.trim()) return formatBookStyleWriting(plain);
  }

  try {
    const localText = await extractDocxTextOffline(file);
    if (localText && localText.trim().length > 0) {
      return formatBookStyleWriting(localText);
    }
  } catch {
    // Fall back to server-side mammoth / legacy .doc extraction
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error(`Could not read ${file.name} offline. Please save it as .docx and try again.`);
  }

  const buffer = await file.arrayBuffer();
  const base64 = arrayBufferToBase64(buffer);
  const res = await fetch('/api/book-reader/parse-doc', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ base64, fileName: file.name }),
  });
  const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!res.ok || !data.text) {
    throw new Error(data.error || `Could not read ${file.name}.`);
  }
  return formatBookStyleWriting(data.text);
}

/**
 * Shared AI + automatic offline fallback orchestration for text chunks and page images.
 */
async function buildBookFromExtractedContent(params: {
  combinedText: string;
  pageImages: BookReaderAttachmentPayload[];
  primaryName: string;
  sourceFiles: string[];
  totalPageCount: number;
  usedOcr: boolean;
  warnings: string[];
  classHint?: number;
  subjectHint?: string;
  onProgress?: (p: ExtractionProgress) => void;
}): Promise<ExtractedReaderBook> {
  const {
    combinedText,
    pageImages,
    primaryName,
    sourceFiles,
    totalPageCount,
    usedOcr,
    classHint,
    subjectHint,
    onProgress,
  } = params;
  const warnings = [...params.warnings];
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;

  if (!isOnline) {
    onProgress?.({ stage: 'Organizing chapters offline…', percent: 85 });
    const offlineBook = parseReaderBookFromText(combinedText, {
      fileName: primaryName,
      sourceFiles,
      classLevel: classHint,
      subject: subjectHint,
      pageCount: Math.max(1, totalPageCount),
      usedOcr,
    });
    offlineBook.warnings = [
      'Extracted in offline mode (connect to the internet for AI chapter & Urdu OCR analysis).',
      ...warnings,
    ];
    onProgress?.({ stage: 'Done!', percent: 100 });
    return offlineBook;
  }

  const textChunks = splitTextIntoPageChunks(combinedText);
  const imageBatches: BookReaderAttachmentPayload[][] = [];
  for (let i = 0; i < pageImages.length; i += MAX_IMAGES_PER_AI_BATCH) {
    imageBatches.push(pageImages.slice(i, i + MAX_IMAGES_PER_AI_BATCH));
  }

  const totalCalls = Math.max(1, textChunks.length + imageBatches.length);
  let completedCalls = 0;
  let usedAiAny = false;
  let fallbackUsed = false;
  const chapterBatches: ReaderChapter[][] = [];
  const metaGuess = detectBookMetadataFromText(combinedText, primaryName, classHint || 0);
  let detectedBookName = metaGuess.bookName;
  let detectedSubject = subjectHint || metaGuess.subject;
  let detectedClass = classHint && classHint >= 1 ? classHint : metaGuess.classLevel;

  for (let i = 0; i < textChunks.length; i++) {
    onProgress?.({
      stage: `AI extracting chapters & exercises (${completedCalls + 1} of ${totalCalls})…`,
      percent: 48 + Math.round((completedCalls / totalCalls) * 44),
    });
    try {
      const result = await callServerBookExtract({
        textChunk: textChunks[i],
        fileName: primaryName,
        classHint: classHint || detectedClass,
        subjectHint: subjectHint || (i > 0 ? detectedSubject : undefined),
      });
      usedAiAny = true;
      if (completedCalls === 0) {
        if (result.bookName) detectedBookName = result.bookName;
        if (result.subject) detectedSubject = result.subject;
        if (result.classLevel >= 1 && result.classLevel <= 12) detectedClass = result.classLevel;
      }
      if (result.warnings.length > 0) warnings.push(...result.warnings);
      if (result.chapters.length > 0) {
        chapterBatches.push(result.chapters);
        // Completeness check: if local parser detects additional questions AI skipped, merge them in
        const localCheck = parseReaderBookFromText(textChunks[i], {
          fileName: primaryName,
          classLevel: detectedClass,
          subject: detectedSubject,
        });
        if (countReaderQuestionItems(localCheck.chapters) > countReaderQuestionItems(result.chapters)) {
          chapterBatches.push(localCheck.chapters);
        }
      } else {
        // Safety net: if AI returned empty chapters for readable text, try local parser
        const localFallback = parseReaderBookFromText(textChunks[i], {
          fileName: primaryName,
          classLevel: detectedClass,
          subject: detectedSubject,
        });
        if (localFallback.chapters.length > 0) {
          chapterBatches.push(localFallback.chapters);
          fallbackUsed = true;
        }
      }
    } catch {
      // Automatic fallback to local textbook parser so users never lose readable text
      const localFallback = parseReaderBookFromText(textChunks[i], {
        fileName: primaryName,
        classLevel: detectedClass,
        subject: detectedSubject,
      });
      if (localFallback.chapters.length > 0) {
        chapterBatches.push(localFallback.chapters);
      }
      fallbackUsed = true;
    }
    completedCalls++;
  }

  for (let i = 0; i < imageBatches.length; i++) {
    onProgress?.({
      stage: `AI scanning page images (${completedCalls + 1} of ${totalCalls})…`,
      percent: 48 + Math.round((completedCalls / totalCalls) * 44),
    });
    const runOfflineImageFallback = async () => {
      const ocrLines: string[] = [];
      for (const img of imageBatches[i]) {
        try {
          const canvas = await base64JpegToCanvas(img.base64, img.mimeType);
          const text = await recognizeImageTextOffline(canvas);
          if (text.trim()) {
            const pNum = img.pageNumber || i + 1;
            ocrLines.push(`${READER_PAGE_PREFIX}${pNum}]]\n${formatBookStyleWriting(text)}`);
          }
        } catch {
          // skip unreadable individual image gracefully
        }
      }
      if (ocrLines.length > 0) {
        const localFallback = parseReaderBookFromText(ocrLines.join('\n\n'), {
          fileName: primaryName,
          classLevel: detectedClass,
          subject: detectedSubject,
          usedOcr: true,
        });
        if (localFallback.chapters.length > 0) {
          chapterBatches.push(localFallback.chapters);
        }
      }
      fallbackUsed = true;
    };
    try {
      const result = await callServerBookExtract({
        files: imageBatches[i],
        fileName: primaryName,
        classHint: classHint || detectedClass,
        subjectHint: subjectHint || (completedCalls > 0 ? detectedSubject : undefined),
      });
      usedAiAny = true;
      if (completedCalls === 0) {
        if (result.bookName) detectedBookName = result.bookName;
        if (result.subject) detectedSubject = result.subject;
        if (result.classLevel >= 1 && result.classLevel <= 12) detectedClass = result.classLevel;
      }
      if (result.warnings.length > 0) warnings.push(...result.warnings);
      if (result.chapters.length > 0) {
        chapterBatches.push(result.chapters);
      } else {
        // AI returned empty chapters for image batch — rescue via offline OCR
        await runOfflineImageFallback();
      }
    } catch {
      await runOfflineImageFallback();
    }
    completedCalls++;
  }

  let mergedChapters = mergeReaderChapters(chapterBatches);

  // Final safety net: if combined text exists but nothing survived, run full local pass once
  if (mergedChapters.length === 0 && combinedText.trim()) {
    const localBook = parseReaderBookFromText(combinedText, {
      fileName: primaryName,
      sourceFiles,
      classLevel: detectedClass,
      subject: detectedSubject,
      pageCount: Math.max(1, totalPageCount),
      usedOcr,
    });
    mergedChapters = mergeReaderChapters([localBook.chapters]);
    if (mergedChapters.length > 0) fallbackUsed = true;
  }

  if (fallbackUsed) {
    warnings.push(
      'Some pages were organized with fast local reading because AI was temporarily busy or returned partial output. Review unclear items.',
    );
  }

  onProgress?.({ stage: 'Done!', percent: 100 });

  return {
    id: `reader_${Date.now()}`,
    bookName: detectedBookName,
    subject: detectedSubject,
    classLevel: detectedClass,
    curriculum: 'Pakistan Curriculum (Class 1–12)',
    pageCount: Math.max(1, totalPageCount),
    sourceFiles,
    usedAi: usedAiAny,
    usedOcr,
    extractedAt: new Date().toISOString(),
    warnings: Array.from(new Set(warnings)),
    chapters: mergedChapters,
  };
}

/**
 * Full AI Educational Book Reader & Exercise Extractor pipeline.
 * Supports PDFs (with optional page range), Word (DOC/DOCX/RTF/TXT), scanned PDFs,
 * JPG/JPEG/PNG/WEBP/HEIC/TIFF photos, and multi-file batches with automatic fallback.
 */
export async function extractEducationalBookFiles(
  files: File[],
  options: {
    classHint?: number;
    subjectHint?: string;
    pageRange?: BookPageRange;
    onProgress?: (p: ExtractionProgress) => void;
  } = {},
): Promise<ExtractedReaderBook> {
  if (!files.length) {
    throw new Error('Please upload at least one PDF, Word document, or book page photo.');
  }

  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  const sourceFiles = files.map((f) => f.name);
  const warnings: string[] = [];
  const textSections: string[] = [];
  const pageImages: BookReaderAttachmentPayload[] = [];
  let totalPageCount = 0;
  let usedOcr = false;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const kind = detectDocumentFileType(file);
    options.onProgress?.({
      stage: `Preparing file ${i + 1} of ${files.length}: ${file.name}`,
      percent: 4 + Math.round((i / Math.max(1, files.length)) * 30),
    });

    try {
      if (kind === 'pdf') {
        const pdfData = await readPdfFile(file, options.onProgress, options.pageRange);
        totalPageCount += pdfData.selectedCount || pdfData.pageCount;
        if (pdfData.usedOcr) usedOcr = true;
        if (pdfData.text.trim()) textSections.push(pdfData.text.trim());
        if (pdfData.scannedImages.length > 0) pageImages.push(...pdfData.scannedImages);
        if (pdfData.truncatedScannedCount > 0) {
          warnings.push(
            `${file.name} had more than ${MAX_SCANNED_PDF_PAGES} scanned pages in the selected range; use the Page Range box to extract the remaining pages.`,
          );
        }
      } else if (kind === 'word') {
        const wordText = await readWordFile(file);
        totalPageCount += 1;
        textSections.push(`${READER_PAGE_PREFIX}${totalPageCount}]]\n${wordText}`);
      } else if (kind === 'image' || kind === 'photo') {
        usedOcr = true;
        totalPageCount += 1;
        if (isOnline) {
          const imgPayload = await compressImageFileToBase64(file);
          pageImages.push({
            ...imgPayload,
            fileName: file.name,
            pageNumber: totalPageCount,
          });
        } else {
          options.onProgress?.({
            stage: `Running offline OCR on ${file.name}…`,
            percent: 15 + Math.round((i / Math.max(1, files.length)) * 35),
          });
          const ocrText = await recognizeImageTextOffline(file);
          if (ocrText) {
            textSections.push(`${READER_PAGE_PREFIX}${totalPageCount}]]\n${formatBookStyleWriting(ocrText)}`);
          }
        }
      } else {
        warnings.push(`Unsupported file type skipped: ${file.name}`);
      }
    } catch (fileErr) {
      warnings.push(
        `Could not read ${file.name}: ${fileErr instanceof Error ? fileErr.message : 'unreadable file'}.`,
      );
    }
  }

  const combinedText = textSections.join('\n\n');
  if (!combinedText.trim() && pageImages.length === 0) {
    throw new Error('No readable text or image pages were found in the uploaded file(s).');
  }

  const primaryName =
    files.length === 1
      ? files[0].name
      : `${files[0].name.replace(/\.[^.]+$/, '')} (+${files.length - 1})`;

  return buildBookFromExtractedContent({
    combinedText,
    pageImages,
    primaryName,
    sourceFiles,
    totalPageCount,
    usedOcr,
    warnings,
    classHint: options.classHint,
    subjectHint: options.subjectHint,
    onProgress: options.onProgress,
  });
}

/**
 * Extracts each uploaded file independently into its own ExtractedReaderBook so
 * chapters, exercises, questions, and page numbers from one file NEVER mix into another.
 */
export async function extractEducationalBookFilesBatch(
  files: File[],
  options: {
    classHint?: number;
    subjectHint?: string;
    pageRange?: BookPageRange;
    onProgress?: (p: ExtractionProgress) => void;
  } = {},
): Promise<ExtractedReaderBook[]> {
  if (!files.length) {
    throw new Error('Please upload at least one PDF, Word document, or book page photo.');
  }
  if (files.length === 1) {
    const single = await extractEducationalBookFiles(files, options);
    return [single];
  }

  const books: ExtractedReaderBook[] = [];
  const baseStamp = Date.now();
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const startPct = Math.round((i / files.length) * 100);
    const spanPct = Math.max(1, Math.round(100 / files.length));
    const book = await extractEducationalBookFiles([file], {
      classHint: options.classHint,
      subjectHint: options.subjectHint,
      pageRange: options.pageRange,
      onProgress: (p) => {
        options.onProgress?.({
          stage: `[${i + 1}/${files.length}] ${p.stage}`,
          percent: Math.min(99, startPct + Math.round((p.percent / 100) * spanPct)),
        });
      },
    });
    books.push({
      ...book,
      id: `reader_${baseStamp}_${i}`,
      sourceFiles: [file.name],
    });
  }
  options.onProgress?.({ stage: 'Done!', percent: 100 });
  return books;
}

/**
 * Extracts chapters, solved examples, and exercises directly from pasted textbook text.
 */
export async function extractEducationalBookFromText(
  rawText: string,
  options: {
    bookName?: string;
    classHint?: number;
    subjectHint?: string;
    onProgress?: (p: ExtractionProgress) => void;
  } = {},
): Promise<ExtractedReaderBook> {
  const clean = (rawText || '').trim();
  if (!clean) {
    throw new Error('Please paste textbook text first.');
  }
  const primaryName = options.bookName?.trim() || 'Pasted Textbook Notes';
  const withPageMarker = clean.includes(READER_PAGE_PREFIX)
    ? clean
    : `${READER_PAGE_PREFIX}1]]\n${clean}`;

  return buildBookFromExtractedContent({
    combinedText: withPageMarker,
    pageImages: [],
    primaryName,
    sourceFiles: [primaryName],
    totalPageCount: 1,
    usedOcr: false,
    warnings: [],
    classHint: options.classHint,
    subjectHint: options.subjectHint,
    onProgress: options.onProgress,
  });
}
