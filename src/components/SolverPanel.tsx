import { useEffect, useRef, useState } from 'react';
import {
  Upload,
  Camera,
  Zap,
  X,
  FileText,
  Loader2,
  AlertCircle,
  CheckCircle2,
  History,
  Trash2,
} from 'lucide-react';
import type { MathSolution, SolverHistoryEntry } from '../types/math';
import { MathText } from './MathText';
import { MATH_TOPICS } from '../data/curriculum';
import { validateSolveInput } from '../utils/mathEngine';
import { solveMathLocally } from '../utils/localMathSolver';
import { mergeSolvedOverrides, partitionLocalSolveList } from '../utils/solveList';
import { prepareImageAttachment } from '../utils/imageEnhance';
import {
  classifyDocumentFile,
  formatDurationLabel,
  mergeExtractedTexts,
  relabelBatchProblems,
} from '../utils/documentBatch';
import { extractDocxTextOffline } from '../utils/offlineDocx';
import { extractPdfTextOffline } from '../utils/offlinePdf';
import { recognizeImageTextOffline } from '../utils/offlineOcr';
import {
  isNetworkOfflineError,
  lookupCachedSolution,
  saveCachedSolution,
} from '../utils/offlineStorage';

interface AttachmentItem {
  id: string;
  base64: string;
  mimeType: string;
  fileName: string;
  previewUrl: string | null;
  sourceFile: File | null;
  scanNote?: string;
}

interface SolveOptions {
  replaceHistory?: boolean;
  sourceLabel?: string;
}

interface SolverPanelProps {
  onSolved: (problems: MathSolution[], label?: string, options?: SolveOptions) => void;
  onLoadUnsolvedList?: (
    problems: MathSolution[],
    label: string,
    startUnsolved: boolean,
  ) => void;
  onStartUpload: (fileLabel: string) => void;
  onUploadFailed: () => void;
  history: SolverHistoryEntry[];
  onLoadHistory: (entry: SolverHistoryEntry) => void;
  onClearHistory: () => void;
}

const MAX_UPLOAD_BYTES = 24 * 1024 * 1024;
const MAX_BATCH_FILES = 10;
const MATH_SYMBOLS = ['+', '−', '×', '÷', '=', 'x', 'y', '²', '√(', '(', ')', '/', '^', '%'];

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      resolve(dataUrl.slice(dataUrl.indexOf(',') + 1));
    };
    reader.onerror = () => reject(new Error(`Could not read ${file.name || 'file'}.`));
    reader.readAsDataURL(file);
  });
}

function makeAttachmentId(name: string) {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${name}`;
}

async function extractAttachmentsOffline(
  mediaItems: AttachmentItem[],
  onStatus?: (message: string) => void,
): Promise<{
  entries: Array<{ fileName: string; text: string }>;
  updatedItems: AttachmentItem[];
  warnings: string[];
}> {
  const entries: Array<{ fileName: string; text: string }> = [];
  const updatedItems: AttachmentItem[] = [];
  const warnings: string[] = [];

  for (const item of mediaItems) {
    if (item.mimeType === 'application/pdf') {
      if (!item.sourceFile) {
        updatedItems.push(item);
        warnings.push(`Could not read ${item.fileName} offline.`);
        continue;
      }
      try {
        const result = await extractPdfTextOffline(item.sourceFile, (status) => {
          onStatus?.(status);
        });
        if (result.text) {
          entries.push({ fileName: item.fileName, text: result.text });
          updatedItems.push({
            ...item,
            scanNote: result.usedOcr ? 'OCR read offline' : 'read offline',
          });
        } else {
          updatedItems.push(item);
          warnings.push(`No readable text found in ${item.fileName} offline.`);
        }
      } catch (err) {
        updatedItems.push(item);
        warnings.push(
          err instanceof Error
            ? `Could not read ${item.fileName}: ${err.message}`
            : `Could not read ${item.fileName} offline.`,
        );
      }
      continue;
    }

    // Image / photo attachment: prefer original anti-aliased image for Tesseract LSTM accuracy
    const source: File | string =
      item.sourceFile ||
      item.previewUrl ||
      `data:${item.mimeType};base64,${item.base64}`;
    try {
      const text = await recognizeImageTextOffline(source, (pct) => {
        onStatus?.(`Scanning ${item.fileName} offline (${pct}%)...`);
      });
      if (text) {
        entries.push({ fileName: item.fileName, text });
        updatedItems.push({
          ...item,
          scanNote: 'OCR read offline',
        });
      } else {
        updatedItems.push(item);
        warnings.push(`No readable text detected in ${item.fileName} offline.`);
      }
    } catch (err) {
      updatedItems.push(item);
      warnings.push(
        err instanceof Error
          ? `Could not scan ${item.fileName}: ${err.message}`
          : `Could not scan ${item.fileName} offline.`,
      );
    }
  }

  return { entries, updatedItems, warnings };
}

export function SolverPanel({
  onSolved,
  onLoadUnsolvedList,
  onStartUpload,
  onUploadFailed,
  history,
  onLoadHistory,
  onClearHistory,
}: SolverPanelProps) {
  const [query, setQuery] = useState('');
  const [extractedFromFile, setExtractedFromFile] = useState(false);
  const selectedUnsolvedClass = 6;
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [autoEnhanceScan, setAutoEnhanceScan] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [banner, setBanner] = useState<{
    type: 'info' | 'success' | 'error';
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const autoEnhanceRef = useRef(autoEnhanceScan);
  autoEnhanceRef.current = autoEnhanceScan;
  const activeRunIdRef = useRef(0);
  const activeAbortRef = useRef<AbortController | null>(null);
  const processFilesRef = useRef<(fileList: File[] | FileList) => Promise<void>>(async () => {});

  const insertSymbol = (sym: string) => {
    const el = textareaRef.current;
    if (!el) {
      setQuery((q) => q + sym);
      return;
    }
    const start = el.selectionStart ?? query.length;
    const end = el.selectionEnd ?? query.length;
    const next = query.slice(0, start) + sym + query.slice(end);
    setQuery(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + sym.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const processFiles = async (fileList: File[] | FileList) => {
    const incoming = Array.from(fileList).slice(0, MAX_BATCH_FILES);
    if (incoming.length === 0) return;

    const startedAt = performance.now();
    const skipped: string[] = [];
    const textFiles: File[] = [];
    const docxFiles: File[] = [];
    const pdfFiles: File[] = [];
    const imageFiles: File[] = [];

    for (const file of incoming) {
      const name = file.name || 'uploaded-file';
      if (file.size > MAX_UPLOAD_BYTES) {
        skipped.push(`${name} (over 24 MB)`);
        continue;
      }
      const kind = classifyDocumentFile(name, file.type || '');
      if (kind === 'text') textFiles.push(file);
      else if (kind === 'docx') docxFiles.push(file);
      else if (kind === 'pdf') pdfFiles.push(file);
      else if (kind === 'image') imageFiles.push(file);
      else skipped.push(`${name} (unsupported)`);
    }

    const totalAccepted =
      textFiles.length + docxFiles.length + pdfFiles.length + imageFiles.length;
    if (totalAccepted === 0) {
      setBanner({
        type: 'error',
        text:
          skipped.length > 0
            ? `Skipped ${skipped.join(', ')}. Supported: .pdf, .docx, .doc, .txt, .md, .csv, and images.`
            : 'Unsupported file type. Upload .pdf, .docx, .doc, .txt, or an image (PNG, JPG, WebP).',
      });
      return;
    }

    setBanner({
      type: 'info',
      text:
        totalAccepted > 1
          ? `Reading ${totalAccepted} documents in parallel...`
          : `Reading ${incoming[0].name || 'document'} fast...`,
    });

    const textEntries: Array<{ fileName: string; text: string }> = [];
    const newMediaItems: AttachmentItem[] = [];
    const warnings: string[] = [...skipped];

    const textTask = Promise.allSettled(
      textFiles.map(async (f) => ({
        fileName: f.name || 'Text file',
        text: (await f.text()).trim(),
      })),
    );

    const docxTask =
      docxFiles.length > 0
        ? (async () => {
            const parsedResults: Array<{ fileName: string; text: string }> = [];
            const fallbackFiles: File[] = [];

            for (const f of docxFiles) {
              const name = f.name || 'Word Document.docx';
              try {
                const text = await extractDocxTextOffline(f);
                parsedResults.push({ fileName: name, text });
              } catch {
                fallbackFiles.push(f);
              }
            }

            if (fallbackFiles.length > 0) {
              if (typeof navigator !== 'undefined' && !navigator.onLine) {
                for (const f of fallbackFiles) {
                  warnings.push(`Could not read ${f.name || 'Word document'} offline.`);
                }
                return parsedResults;
              }
              const filesPayload = await Promise.all(
                fallbackFiles.map(async (f) => ({
                  fileName: f.name || 'Word Document.docx',
                  base64: await readFileAsBase64(f),
                })),
              );
              const controller = new AbortController();
              const timer = window.setTimeout(() => controller.abort(), 20000);
              try {
                const res = await fetch('/api/parse-docx', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  signal: controller.signal,
                  body: JSON.stringify({ files: filesPayload }),
                });
                const data = (await res.json()) as {
                  results?: Array<{ fileName: string; text: string }>;
                  text?: string;
                  warnings?: string[];
                  error?: string;
                };
                if (!res.ok) {
                  throw new Error(data.error || 'Could not read Word document(s).');
                }
                if (Array.isArray(data.warnings)) warnings.push(...data.warnings);
                if (Array.isArray(data.results)) parsedResults.push(...data.results);
                else if (data.text) {
                  parsedResults.push({ fileName: filesPayload[0].fileName, text: data.text });
                }
              } finally {
                window.clearTimeout(timer);
              }
            }

            return parsedResults;
          })()
        : Promise.resolve([]);

    const pdfTask = Promise.allSettled(
      pdfFiles.map(async (f): Promise<AttachmentItem> => {
        const name = f.name || 'document.pdf';
        const base64 = await readFileAsBase64(f);
        return {
          id: makeAttachmentId(name),
          base64,
          mimeType: 'application/pdf',
          fileName: name,
          previewUrl: null,
          sourceFile: f,
          scanNote: 'multi-page OCR ready',
        };
      }),
    );

    const imageTask = Promise.allSettled(
      imageFiles.map(async (f): Promise<AttachmentItem> => {
        const name = f.name || 'image.png';
        const prepared = await prepareImageAttachment(f, autoEnhanceRef.current);
        return {
          id: makeAttachmentId(name),
          base64: prepared.base64,
          mimeType: prepared.mimeType,
          fileName: name,
          previewUrl: prepared.previewUrl,
          sourceFile: f,
          scanNote: prepared.summaryNote,
        };
      }),
    );

    const [textRes, docxRes, pdfRes, imageRes] = await Promise.allSettled([
      textTask,
      docxTask,
      pdfTask,
      imageTask,
    ]);

    if (textRes.status === 'fulfilled') {
      textRes.value.forEach((r, idx) => {
        if (r.status === 'fulfilled' && r.value.text) textEntries.push(r.value);
        else if (r.status === 'rejected') warnings.push(`Could not read ${textFiles[idx].name}`);
      });
    }

    if (docxRes.status === 'fulfilled') {
      textEntries.push(...docxRes.value);
    } else {
      warnings.push(
        docxRes.reason instanceof Error ? docxRes.reason.message : 'Could not read .docx file(s).',
      );
    }

    if (pdfRes.status === 'fulfilled') {
      pdfRes.value.forEach((r, idx) => {
        if (r.status === 'fulfilled') newMediaItems.push(r.value);
        else warnings.push(`Could not read ${pdfFiles[idx].name}`);
      });
    }

    if (imageRes.status === 'fulfilled') {
      imageRes.value.forEach((r, idx) => {
        if (r.status === 'fulfilled') newMediaItems.push(r.value);
        else warnings.push(`Could not enhance ${imageFiles[idx].name}`);
      });
    }

    const timing = formatDurationLabel(performance.now() - startedAt);
    const mergedText = mergeExtractedTexts(textEntries);

    if (mergedText || newMediaItems.length > 0) {
      // Cancel any previous in-flight upload solve so stale responses never overwrite this upload
      activeAbortRef.current?.abort();
      const runId = ++activeRunIdRef.current;

      const allNames = [
        ...textEntries.map((t) => t.fileName),
        ...newMediaItems.map((m) => m.fileName),
      ];
      const uploadLabel =
        allNames.length === 1
          ? allNames[0]
          : `${allNames.length} files: ${allNames.slice(0, 2).join(', ')}${allNames.length > 2 ? '…' : ''}`;

      // Immediately replace old attached list, old text, old board questions, and old history
      setQuery(mergedText);
      setExtractedFromFile(Boolean(mergedText.trim()));
      setAttachments(newMediaItems.slice(0, MAX_BATCH_FILES));
      onStartUpload(uploadLabel);

      // Instant 0ms offline solve when all uploaded text/DOCX questions are locally solvable
      if (mergedText && newMediaItems.length === 0) {
        const solvedGroups: Array<{ fileName: string; problems: MathSolution[] }> = [];
        let allLocallySolved = true;
        for (const entry of textEntries) {
          const solved = solveMathLocally(entry.text);
          if (!solved || solved.length === 0) {
            allLocallySolved = false;
            break;
          }
          solvedGroups.push({ fileName: entry.fileName, problems: solved });
        }
        if (allLocallySolved && solvedGroups.length > 0) {
          const mergedSolved = relabelBatchProblems(solvedGroups);
          onSolved(mergedSolved, uploadLabel, {
            replaceHistory: true,
            sourceLabel: uploadLabel,
          });
          setBanner({
            type: 'success',
            text: `Showing ${uploadLabel}: solved all ${mergedSolved.length} ${mergedSolved.length === 1 ? 'question' : 'questions & parts'} ${timing}!${warnings.length ? ` (${warnings[0]})` : ''}`,
          });
          return;
        }
      }

      // Offline-first handling for PDFs, photos, and Word/text docs with word problems
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        await solveOfflineWithAttachments(textEntries, newMediaItems, {
          runId,
          sourceLabel: uploadLabel,
          replaceHistory: true,
          startedAtOverride: startedAt,
          extraWarnings: warnings,
        });
        return;
      }

      await runSolveRequest(mergedText, newMediaItems, {
        runId,
        sourceLabel: uploadLabel,
        replaceHistory: true,
        startedAtOverride: startedAt,
        extraWarnings: warnings,
        textEntries,
      });
    } else {
      setBanner({
        type: 'error',
        text: warnings[0] || 'Could not read the selected file(s).',
      });
    }
  };

  processFilesRef.current = processFiles;

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pastedImages: File[] = [];
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) pastedImages.push(file);
        }
      }
      if (pastedImages.length > 0) {
        e.preventDefault();
        void processFilesRef.current(pastedImages);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const clearAllAttachments = () => {
    setAttachments([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleToggleAutoEnhance = async (checked: boolean) => {
    setAutoEnhanceScan(checked);
    const hasImages = attachments.some(
      (item) => item.sourceFile && item.mimeType !== 'application/pdf',
    );
    if (!hasImages) return;

    setBanner({
      type: 'info',
      text: checked ? 'Enhancing attached photo(s)...' : 'Restoring original photo(s)...',
    });
    const updated = await Promise.all(
      attachments.map(async (item) => {
        if (!item.sourceFile || item.mimeType === 'application/pdf') return item;
        try {
          const prepared = await prepareImageAttachment(item.sourceFile, checked);
          return {
            ...item,
            base64: prepared.base64,
            mimeType: prepared.mimeType,
            previewUrl: prepared.previewUrl,
            scanNote: prepared.summaryNote,
          };
        } catch {
          return item;
        }
      }),
    );
    setAttachments(updated);
    setBanner({ type: 'success', text: 'Photo clarity updated.' });
  };

  const runOfflineExtractIntoQuery = async (
    items: AttachmentItem[],
    startedAt: number,
  ) => {
    const offline = await extractAttachmentsOffline(items, (status) => {
      setBanner({ type: 'info', text: status });
    });
    setAttachments(offline.updatedItems);
    const merged = mergeExtractedTexts(offline.entries);
    if (!merged) {
      setBanner({
        type: 'error',
        text:
          offline.warnings[0] ||
          'No readable text detected offline. Try a clearer photo or text-based PDF.',
      });
      return;
    }
    setQuery(merged);
    setExtractedFromFile(true);
    const timing = formatDurationLabel(performance.now() - startedAt);
    setBanner({
      type: 'success',
      text: `Read ${offline.entries.length} ${offline.entries.length === 1 ? 'document' : 'documents'} offline ${timing}! Click Solve All below to solve every extracted question.${
        offline.warnings.length ? ` Note: ${offline.warnings[0]}` : ''
      }`,
    });
  };

  const handleExtractOnly = async () => {
    if (attachments.length === 0) return;
    setExtracting(true);
    const startedAt = performance.now();
    setBanner({
      type: 'info',
      text:
        attachments.length > 1
          ? `Reading all ${attachments.length} documents in parallel...`
          : 'Reading document fast...',
    });

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      try {
        await runOfflineExtractIntoQuery(attachments, startedAt);
      } finally {
        setExtracting(false);
      }
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 35000);

    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          attachments: attachments.map((a) => ({
            base64: a.base64,
            mimeType: a.mimeType,
            fileName: a.fileName,
          })),
        }),
      });
      const data = (await res.json()) as {
        text?: string;
        warnings?: string[];
        error?: string;
      };
      if (!res.ok || !data.text) {
        throw new Error(data.error || 'Could not extract text.');
      }
      setQuery(data.text);
      setExtractedFromFile(true);
      const timing = formatDurationLabel(performance.now() - startedAt);
      setBanner({
        type: 'success',
        text: `Read ${attachments.length} ${attachments.length === 1 ? 'document' : 'documents'} ${timing}! Click Solve All below to solve every extracted question.${
          data.warnings?.length ? ` Note: ${data.warnings[0]}` : ''
        }`,
      });
    } catch (err) {
      if (isNetworkOfflineError(err)) {
        await runOfflineExtractIntoQuery(attachments, startedAt);
      } else {
        const isTimeout = err instanceof Error && err.name === 'AbortError';
        setBanner({
          type: 'error',
          text: isTimeout
            ? 'Reading took too long. Try again or upload fewer pages at once.'
            : err instanceof Error
              ? err.message
              : 'Unable to extract text.',
        });
      }
    } finally {
      window.clearTimeout(timeoutId);
      setExtracting(false);
    }
  };

  const solveOfflineWithAttachments = async (
    baseTextEntries: Array<{ fileName: string; text: string }>,
    mediaItems: AttachmentItem[],
    opts: {
      runId: number;
      sourceLabel: string;
      replaceHistory: boolean;
      startedAtOverride?: number;
      extraWarnings?: string[];
    },
  ) => {
    const startedAt = opts.startedAtOverride ?? performance.now();
    const warnings = [...(opts.extraWarnings || [])];
    const allEntries = [...baseTextEntries];

    if (mediaItems.length > 0) {
      setLoading(true);
      setBanner({
        type: 'info',
        text:
          mediaItems.length > 1
            ? `Reading ${mediaItems.length} files offline...`
            : `Reading ${mediaItems[0].fileName} offline...`,
      });
      const offline = await extractAttachmentsOffline(mediaItems, (status) => {
        if (opts.runId === activeRunIdRef.current) {
          setBanner({ type: 'info', text: status });
        }
      });
      if (opts.runId !== activeRunIdRef.current) return;
      setAttachments(offline.updatedItems);
      allEntries.push(...offline.entries);
      warnings.push(...offline.warnings);
      setLoading(false);
    }

    const merged = mergeExtractedTexts(allEntries);
    if (merged) {
      setQuery(merged);
      setExtractedFromFile(true);
    }

    if (!merged) {
      onUploadFailed();
      setBanner({
        type: 'error',
        text:
          warnings[0] ||
          'No readable text found offline. Try a clearer photo or text-based PDF.',
      });
      return;
    }

    const timing = formatDurationLabel(performance.now() - startedAt);

    // 1. Try full local solve across every extracted file
    const solvedGroups: Array<{ fileName: string; problems: MathSolution[] }> = [];
    let allLocallySolved = true;
    for (const entry of allEntries) {
      const stripped = entry.text.replace(/^---\s+.+?\s+---\s*$/gm, '').trim();
      const solved = solveMathLocally(stripped || entry.text);
      if (!solved || solved.length === 0) {
        allLocallySolved = false;
        break;
      }
      solvedGroups.push({ fileName: entry.fileName, problems: solved });
    }
    if (allLocallySolved && solvedGroups.length > 0) {
      const mergedSolved = relabelBatchProblems(solvedGroups);
      onSolved(mergedSolved, opts.sourceLabel, {
        replaceHistory: opts.replaceHistory,
        sourceLabel: opts.sourceLabel,
      });
      setBanner({
        type: 'success',
        text: `Read & solved ${opts.sourceLabel} offline (${mergedSolved.length} ${mergedSolved.length === 1 ? 'question' : 'questions & parts'}) ${timing}!${warnings.length ? ` (${warnings[0]})` : ''}`,
      });
      return;
    }

    // 2. Hybrid local solve: solve every supported question (plus per-item offline cache), keep remaining on left list
    const strippedMerged = merged.replace(/^---\s+.+?\s+---\s*$/gm, '').trim();
    const parsed = partitionLocalSolveList(
      strippedMerged || merged,
      `Class ${selectedUnsolvedClass} Practice`,
    );
    let offlineSolvedCount = parsed.solvedCount;
    const offlineItems = [...parsed.items];
    const offlineUnresolved: number[] = [];
    for (const uIdx of parsed.unresolvedIndices) {
      const cachedItem = lookupCachedSolution(offlineItems[uIdx].question)?.[0];
      if (cachedItem && cachedItem.answer?.trim() && cachedItem.steps?.length > 0) {
        offlineItems[uIdx] = {
          ...cachedItem,
          questionNumber: offlineItems[uIdx].questionNumber || cachedItem.questionNumber || `Q${uIdx + 1}`,
        };
        offlineSolvedCount += 1;
      } else {
        offlineUnresolved.push(uIdx);
      }
    }
    if (offlineItems.length > 0 && offlineSolvedCount > 0) {
      onSolved(offlineItems, opts.sourceLabel, {
        replaceHistory: opts.replaceHistory,
        sourceLabel: opts.sourceLabel,
      });
      setBanner({
        type: 'success',
        text:
          offlineUnresolved.length === 0
            ? `Read & solved all ${offlineSolvedCount} questions offline ${timing}!`
            : `Read offline ${timing}: solved ${offlineSolvedCount} of ${offlineItems.length} questions. ${offlineUnresolved.length} kept as Unsolved on the left list.`,
      });
      return;
    }

    // 3. Offline cache check
    const cached = lookupCachedSolution(strippedMerged || merged);
    if (cached && cached.length > 0) {
      onSolved(cached, opts.sourceLabel, {
        replaceHistory: opts.replaceHistory,
        sourceLabel: opts.sourceLabel,
      });
      setBanner({
        type: 'success',
        text: `Loaded ${cached.length} saved solution${cached.length === 1 ? '' : 's'} from offline cache.`,
      });
      return;
    }

    // 4. Keep extracted lines in the box and optionally load them as unsolved list
    if (parsed.items.length > 0 && onLoadUnsolvedList) {
      onLoadUnsolvedList(parsed.items, opts.sourceLabel, true);
      setBanner({
        type: 'success',
        text: `Extracted ${parsed.items.length} ${parsed.items.length === 1 ? 'question' : 'questions'} offline ${timing} to the left list. Edit any OCR text above or connect for word problems.`,
      });
      return;
    }

    onUploadFailed();
    setBanner({
      type: 'error',
      text:
        warnings[0] ||
        'Text extracted offline into the box above. Edit to a math expression to solve offline, or connect for complex word problems.',
    });
  };

  const runSolveRequest = async (
    queryText: string,
    mediaItems: AttachmentItem[],
    opts: {
      runId: number;
      sourceLabel: string;
      replaceHistory: boolean;
      startedAtOverride?: number;
      extraWarnings?: string[];
      textEntries?: Array<{ fileName: string; text: string }>;
    },
  ) => {
    const hasMedia = mediaItems.length > 0;
    const solveStartedAt = opts.startedAtOverride ?? performance.now();

    const controller = new AbortController();
    activeAbortRef.current = controller;
    const timeoutMs = hasMedia ? 40000 : 22000;
    const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

    setLoading(true);
    setBanner({
      type: 'info',
      text:
        mediaItems.length > 1
          ? `Reading & solving all ${mediaItems.length} files (${opts.sourceLabel})...`
          : hasMedia
            ? `Reading & solving ${opts.sourceLabel}...`
            : 'Solving fast...',
    });

    try {
      const res = await fetch('/api/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          query: queryText,
          attachments: hasMedia
            ? mediaItems.map((a) => ({
                base64: a.base64,
                mimeType: a.mimeType,
                fileName: a.fileName,
              }))
            : [],
        }),
      });
      const data = (await res.json()) as {
        problems?: MathSolution[];
        warnings?: string[];
        error?: string;
      };
      if (opts.runId !== activeRunIdRef.current) return;
      if (!res.ok || !data.problems?.length) {
        throw new Error(data.error || 'Could not solve this problem.');
      }
      const timingLabel = formatDurationLabel(performance.now() - solveStartedAt);
      const mergedWarnings = [...(opts.extraWarnings || []), ...(data.warnings || [])];
      if (!hasMedia && queryText.trim()) {
        saveCachedSolution(queryText, data.problems);
      }
      if (!queryText.trim() && hasMedia && data.problems.length > 0) {
        const extractedLines = data.problems
          .map((p, idx) => `${idx + 1}. ${(p.question || '').trim()}`)
          .filter((line) => !/^\d+\.\s*$/.test(line))
          .join('\n');
        if (extractedLines) {
          setQuery(extractedLines);
          setExtractedFromFile(true);
        }
      }
      onSolved(data.problems, opts.sourceLabel, {
        replaceHistory: opts.replaceHistory,
        sourceLabel: opts.sourceLabel,
      });
      const isSingleTopic = data.problems.length === 1 && data.problems[0].kind === 'topic';
      setBanner({
        type: 'success',
        text: isSingleTopic
          ? `Showing definition, explanation & example for ${data.problems[0].topic} ${timingLabel}!`
          : data.problems.length > 1
            ? `Showing ${opts.sourceLabel}: solved all ${data.problems.length} questions & parts ${timingLabel}!${
                mergedWarnings.length ? ` (${mergedWarnings[0]})` : ''
              }`
            : `Showing ${opts.sourceLabel}: solved ${timingLabel}!${
                mergedWarnings.length ? ` (${mergedWarnings[0]})` : ''
              }`,
      });
    } catch (err) {
      if (opts.runId !== activeRunIdRef.current) return;
      const isOffline = isNetworkOfflineError(err);
      if (isOffline && hasMedia) {
        await solveOfflineWithAttachments(
          opts.textEntries || (queryText.trim() ? [{ fileName: 'Text', text: queryText }] : []),
          mediaItems,
          opts,
        );
        return;
      }
      onUploadFailed();
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      setBanner({
        type: 'error',
        text: isTimeout
          ? 'The online solver took too long to respond. Please tap Solve again, or type an equation to solve instantly offline.'
          : isOffline
            ? 'No internet connection. Built-in solver still works offline for PDFs, Word (.docx/.doc), images, equations, fractions, percentages, BODMAS, and geometry.'
            : err instanceof Error
              ? err.message
              : 'Unable to solve right now. Try entering a math equation or arithmetic expression.',
      });
    } finally {
      window.clearTimeout(timeoutId);
      if (opts.runId === activeRunIdRef.current) {
        activeAbortRef.current = null;
        setLoading(false);
      }
    }
  };

  const handleSolve = async () => {
    const hasMedia = attachments.length > 0;
    const validationErr = validateSolveInput(query, hasMedia);
    if (validationErr) {
      setBanner({ type: 'error', text: validationErr });
      return;
    }

    if (!hasMedia) {
      const strippedQuery = query.replace(/^---\s+.+?\s+---\s*$/gm, '').trim();
      const localSolved = solveMathLocally(strippedQuery || query);
      if (localSolved && localSolved.length > 0) {
        onSolved(localSolved, localSolved.length > 1 ? `Solved Output (${localSolved.length})` : query.trim().slice(0, 60));
        const isSingleTopic = localSolved.length === 1 && localSolved[0].kind === 'topic';
        setBanner({
          type: 'success',
          text: isSingleTopic
            ? `Showing definition, explanation & example for ${localSolved[0].topic} instantly (offline mode).`
            : localSolved.length > 1
              ? `Solved all ${localSolved.length} of ${localSolved.length} questions — see full steps on the whiteboard and list on the left.`
              : 'Solved instantly on the whiteboard (offline mode).',
        });
        return;
      }

      // Hybrid mode for multi-question lists: solve every supported question offline
      // immediately and only send unresolved ones to /api/solve.
      const parsedCheck = partitionLocalSolveList(strippedQuery || query);
      if (parsedCheck.items.length > 1) {
        await handleSolveGivenList();
        return;
      }

      // Check offline cache of previously solved problems/topics
      const cached = lookupCachedSolution(strippedQuery || query);
      if (cached && cached.length > 0) {
        onSolved(
          cached,
          cached.length > 1 ? `Solved Output (${cached.length})` : query.trim().slice(0, 60),
        );
        setBanner({
          type: 'success',
          text:
            cached.length > 1
              ? `Loaded all ${cached.length} saved solutions from offline cache.`
              : 'Loaded saved solution from offline cache.',
        });
        return;
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setBanner({
          type: 'error',
          text: 'You are offline. Built-in solver supports equations, fractions, percentages, BODMAS, and common word problems (speed, discount, profit/loss, interest, geometry, ratio, mean, probability).',
        });
        return;
      }
    } else if (typeof navigator !== 'undefined' && !navigator.onLine) {
      activeAbortRef.current?.abort();
      const runId = ++activeRunIdRef.current;
      const sourceLabel =
        attachments.length > 1
          ? `${attachments.length} files: ${attachments.slice(0, 2).map((a) => a.fileName).join(', ')}${attachments.length > 2 ? '…' : ''}`
          : attachments[0].fileName;
      onStartUpload(sourceLabel);
      await solveOfflineWithAttachments(
        query.trim() ? [{ fileName: 'Text', text: query.trim() }] : [],
        attachments,
        {
          runId,
          sourceLabel,
          replaceHistory: true,
        },
      );
      return;
    }

    activeAbortRef.current?.abort();
    const runId = ++activeRunIdRef.current;
    const sourceLabel =
      attachments.length > 1
        ? `${attachments.length} files: ${attachments.slice(0, 2).map((a) => a.fileName).join(', ')}${attachments.length > 2 ? '…' : ''}`
        : attachments.length === 1
          ? attachments[0].fileName
          : query.trim().slice(0, 60);

    if (hasMedia) {
      onStartUpload(sourceLabel);
    }

    await runSolveRequest(query, attachments, {
      runId,
      sourceLabel,
      replaceHistory: hasMedia,
    });
  };

  const handleSolveGivenList = async () => {
    const clean = query.replace(/^---\s+.+?\s+---\s*$/gm, '').trim();
    if (!clean) {
      setBanner({
        type: 'error',
        text: 'Type or paste one or more unsolved questions in the box above first.',
      });
      return;
    }

    const { items: rawItems, unresolvedIndices: rawUnresolved, solvedCount: rawSolvedCount } =
      partitionLocalSolveList(clean, `Class ${selectedUnsolvedClass} Practice`);

    if (rawItems.length === 0) {
      setBanner({
        type: 'error',
        text: 'Could not detect any questions. Put one question per line or number them (1., 2., 3.).',
      });
      return;
    }

    const items = [...rawItems];
    const unresolvedIndices: number[] = [];
    let solvedCount = rawSolvedCount;
    for (const uIdx of rawUnresolved) {
      const cachedItem = lookupCachedSolution(items[uIdx].question)?.[0];
      if (cachedItem && cachedItem.answer?.trim() && cachedItem.steps?.length > 0) {
        items[uIdx] = {
          ...cachedItem,
          questionNumber: items[uIdx].questionNumber || cachedItem.questionNumber || `Q${uIdx + 1}`,
        };
        solvedCount += 1;
      } else {
        unresolvedIndices.push(uIdx);
      }
    }

    const outputLabel = extractedFromFile
      ? `Extracted Questions (${items.length})`
      : `Solved Output (${items.length})`;
    const shouldReplaceHistory = extractedFromFile;

    if (unresolvedIndices.length === 0) {
      onSolved(items, outputLabel, {
        replaceHistory: shouldReplaceHistory,
        sourceLabel: outputLabel,
      });
      setBanner({
        type: 'success',
        text: `Solved all ${solvedCount} of ${items.length} ${items.length === 1 ? 'question' : 'questions'} — view steps on the whiteboard and list on the left.`,
      });
      return;
    }

    // Show immediately solved items even before/without network
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      onSolved(items, outputLabel, {
        replaceHistory: shouldReplaceHistory,
        sourceLabel: outputLabel,
      });
      setBanner({
        type: solvedCount > 0 ? 'success' : 'error',
        text:
          solvedCount > 0
            ? `Solved ${solvedCount} of ${items.length} questions offline. Connect to internet to solve the remaining ${unresolvedIndices.length}.`
            : 'You are offline. Connect to internet to solve word problems, or enter equations/fractions/BODMAS to solve offline.',
      });
      return;
    }

    activeAbortRef.current?.abort();
    const runId = ++activeRunIdRef.current;
    const controller = new AbortController();
    activeAbortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 30000);

    setLoading(true);
    setBanner({
      type: 'info',
      text:
        solvedCount > 0
          ? `Solved ${solvedCount} offline; solving remaining ${unresolvedIndices.length}...`
          : `Solving all ${items.length} questions...`,
    });

    try {
      const promptLines = unresolvedIndices
        .map((idx, pos) => `${pos + 1}. ${items[idx].question}`)
        .join('\n');
      const res = await fetch('/api/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ query: promptLines, attachments: [] }),
      });
      const data = (await res.json()) as {
        problems?: MathSolution[];
        error?: string;
      };
      if (runId !== activeRunIdRef.current) return;
      if (!res.ok || !Array.isArray(data.problems) || data.problems.length === 0) {
        throw new Error(data.error || 'Could not solve remaining questions.');
      }

      const { merged, stillUnsolvedCount } = mergeSolvedOverrides(
        items,
        unresolvedIndices,
        data.problems,
      );
      unresolvedIndices.forEach((targetIdx, pos) => {
        const solvedItem = data.problems?.[pos];
        if (solvedItem && solvedItem.answer?.trim() && solvedItem.steps?.length > 0) {
          saveCachedSolution(items[targetIdx].question, [solvedItem]);
        }
      });
      const totalSolved = merged.length - stillUnsolvedCount;
      onSolved(merged, outputLabel, {
        replaceHistory: shouldReplaceHistory,
        sourceLabel: outputLabel,
      });
      setBanner({
        type: totalSolved > 0 ? 'success' : 'error',
        text:
          stillUnsolvedCount === 0
            ? `Solved all ${totalSolved} of ${merged.length} questions — view steps on the whiteboard and list on the left.`
            : `Solved ${totalSolved} of ${merged.length} questions. ${stillUnsolvedCount} kept as Unsolved on the left list.`,
      });
    } catch (err) {
      if (runId !== activeRunIdRef.current) return;
      // Preserve every question that DID solve offline instead of losing the whole list
      if (solvedCount > 0) {
        onSolved(items, outputLabel, {
          replaceHistory: shouldReplaceHistory,
          sourceLabel: outputLabel,
        });
        setBanner({
          type: 'success',
          text: `Solved ${solvedCount} of ${items.length} questions offline. ${unresolvedIndices.length} kept as Unsolved on the left list.`,
        });
      } else {
        setBanner({
          type: 'error',
          text: isNetworkOfflineError(err)
            ? 'No internet connection. Connect to internet for multi-step word problems, or enter equations/fractions/BODMAS/geometry to solve offline.'
            : err instanceof Error
              ? err.message
              : 'Could not solve the given questions right now.',
        });
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (runId === activeRunIdRef.current) {
        activeAbortRef.current = null;
        setLoading(false);
      }
    }
  };

  const handleSolveWordPreset = async (problemText: string, presetLabel: string) => {
    activeAbortRef.current?.abort();
    const runId = ++activeRunIdRef.current;
    setAttachments([]);
    setQuery(problemText);
    setExtractedFromFile(false);

    const localSolved = solveMathLocally(problemText);
    if (localSolved && localSolved.length > 0) {
      onSolved(localSolved, presetLabel);
      const isSingleTopic = localSolved.length === 1 && localSolved[0].kind === 'topic';
      setBanner({
        type: 'success',
        text: isSingleTopic
          ? `Showing definition, explanation & example for ${localSolved[0].topic} instantly (offline mode).`
          : `Solved ${presetLabel} instantly on the whiteboard (offline mode).`,
      });
      return;
    }

    const cached = lookupCachedSolution(problemText);
    if (cached && cached.length > 0) {
      onSolved(cached, presetLabel);
      setBanner({
        type: 'success',
        text: `Loaded ${presetLabel} from offline cache.`,
      });
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setBanner({
        type: 'error',
        text: 'This multi-step word problem needs an internet connection to solve.',
      });
      return;
    }

    await runSolveRequest(problemText, [], {
      runId,
      sourceLabel: presetLabel,
      replaceHistory: false,
    });
  };

  const wordProblemExamples: Array<{ label: string; text: string }> = [
    {
      label: 'Speed & Time',
      text: 'A train travels 180 km in 3 hours. What is its average speed?',
    },
    {
      label: 'Profit & Loss',
      text: 'A shopkeeper bought a bag for $500 and sold it for $625. Find the profit percent.',
    },
    {
      label: 'Simple Interest',
      text: 'Find the simple interest on a principal of $1000 at 5% for 3 years.',
    },
    {
      label: 'Age (Algebra)',
      text: 'Maria is 4 years older than twice her brother Sam. The sum of their ages is 34. How old is each?',
    },
    {
      label: 'Work & Time',
      text: 'Pipe A fills a tank in 6 hours and Pipe B fills it in 3 hours. How long to fill it together?',
    },
    {
      label: 'Probability',
      text: 'A bag has 3 red and 5 blue balls. Find the probability of picking a red ball.',
    },
  ];

  const geometryProblemExamples = [
    {
      label: 'Cylinder Volume',
      text: 'Find the volume of a cylinder with radius 7 cm and height 10 cm.',
    },
    {
      label: 'Cone Volume',
      text: 'Find the volume of a cone with radius 3 cm and height 12 cm.',
    },
    {
      label: 'Trapezoid Area',
      text: 'Find the area of a trapezoid with bases 8 cm and 12 cm and height 5 cm.',
    },
    {
      label: 'Pythagoras',
      text: 'Find the hypotenuse of a right triangle with legs 6 cm and 8 cm.',
    },
    {
      label: 'Circle Area',
      text: 'Find the area of a circle with diameter 14 cm.',
    },
    {
      label: 'Cuboid Volume',
      text: 'Find the volume of a cuboid 5 cm × 4 cm × 3 cm.',
    },
    {
      label: 'Coordinate Distance',
      text: 'Find the distance between (1, 2) and (4, 6).',
    },
    {
      label: 'Complement Angle',
      text: 'Find the complementary angle of 35°.',
    },
  ];

  const basicGeoExamples = [
    {
      label: 'Clock 9:00',
      text: 'Find the two angles between hour and minute hands of a clock at 9 o’clock.',
    },
    {
      label: 'Clock 2:35',
      text: 'Find the angle between the hands of a clock at 2:35.',
    },
    {
      label: 'Compass NE→NW',
      text: 'Through what angle do you turn clockwise from North-East to North-West?',
    },
    {
      label: '5 Points Segments',
      text: 'Find the number of line segments formed by 5 points A, B, C, D, E on a line.',
    },
    {
      label: '4 Rays Angles',
      text: 'Find the number of angles formed by 4 rays AB, AC, AD, AE from vertex A.',
    },
    {
      label: '48 Spokes',
      text: 'If a bicycle wheel has 48 spokes, find the angle between two consecutive spokes.',
    },
    {
      label: 'Ruler Cut-off',
      text: 'From line segment AB = 8.2 cm cut off AC = 3.7 cm. Measure the remaining CB.',
    },
    {
      label: 'Ruler Midpoint',
      text: 'Draw a line segment PQ = 7.2 cm and mark its midpoint O.',
    },
    {
      label: 'Classify 230°',
      text: 'Classify the angle 230°.',
    },
    {
      label: 'Line Endpoints',
      text: 'How many endpoints does a ray have?',
    },
  ];

  const quickExamples = [
    MATH_TOPICS[0].workedExamples[0],
    MATH_TOPICS[6].workedExamples[0],
    MATH_TOPICS[1].workedExamples[0],
    MATH_TOPICS[3].workedExamples[0],
    MATH_TOPICS[8].workedExamples[0],
    MATH_TOPICS[10].workedExamples[0],
  ];

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer?.files?.length) {
          void processFiles(e.dataTransfer.files);
        }
      }}
      className={`bg-white rounded-xl border p-4 sm:p-5 space-y-4 transition-colors ${
        isDragging ? 'border-blue-600 bg-blue-50/40' : 'border-slate-200'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".docx,.doc,application/msword,.pdf,.txt,.md,.csv,.tsv,image/png,image/jpeg,image/jpg,image/webp,image/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            void processFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            void processFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />

      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
        <label htmlFor="custom-problem-input" className="font-semibold text-slate-900 text-sm">
          Solve Any Math Problem
        </label>
        <span>Multi-file: .pdf · .docx/.doc · .txt · Photos</span>
      </div>

      <div className="space-y-2">
        <div className="relative">
          <textarea
            ref={textareaRef}
            id="custom-problem-input"
            rows={4}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' && !e.shiftKey) || (e.ctrlKey && e.key === 'Enter')) {
                e.preventDefault();
                void handleSolve();
              }
            }}
            placeholder="Type any topic name for definition & example (e.g. Prime Numbers, Pythagoras Theorem), equation, word problem, or drop PDFs/Word/photos..."
            className="w-full pl-3.5 pr-9 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y min-h-[104px]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setExtractedFromFile(false);
              }}
              aria-label="Clear problem input"
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 p-0.5"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Live Book-Style Preview for extracted file text or typed fractions/exponents */}
        {query.trim() &&
          (extractedFromFile ||
            /[\/^⁰¹²³⁴⁵⁶⁷⁸⁹¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞√∛∜]|(?:sqrt|cbrt)\s*\(/i.test(query)) && (() => {
            const previewLines = query
              .split(/\r?\n/)
              .map((line) => line.trim())
              .filter(Boolean);
            return (
              <div
                data-testid="extracted-book-preview"
                className="rounded-lg border border-blue-200 bg-blue-50/40 px-3.5 py-2.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-blue-900">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="truncate">
                      {extractedFromFile ? 'Extracted Data (Book Style)' : 'Book-Style Preview'}
                    </span>
                    <span className="text-blue-700/80 tabular-nums shrink-0">
                      {previewLines.length} {previewLines.length === 1 ? 'line' : 'lines'}
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="solve-all-extracted-btn"
                    onClick={() => void handleSolveGivenList()}
                    disabled={loading || extracting}
                    className="shrink-0 inline-flex items-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white px-2.5 py-1 text-[11px] font-semibold transition-colors"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                        <span>Solving...</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-3 h-3" aria-hidden="true" />
                        <span>
                          {previewLines.length > 1
                            ? `Solve All (${previewLines.length})`
                            : 'Solve'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1 font-math text-sm text-slate-900 leading-[2]">
                  {previewLines.map((line, idx) => (
                    <div
                      key={`prev-${idx}`}
                      className="rounded bg-white/90 border border-blue-100 px-2.5 py-1 break-words"
                    >
                      <MathText text={line} />
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

        {/* Quick Math Symbol Pad */}
        <div className="flex flex-wrap gap-1" role="group" aria-label="Insert math symbols">
          {MATH_SYMBOLS.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => insertSymbol(sym)}
              aria-label={`Insert ${sym}`}
              className="min-w-[2rem] h-7 px-2 rounded border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-800 text-xs font-math font-semibold text-slate-700 transition-colors"
            >
              {sym}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-3 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <Upload className="w-4 h-4" aria-hidden="true" />
          <span>Upload Files</span>
        </button>

        <button
          type="button"
          onClick={() => cameraInputRef.current?.click()}
          className="px-3 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <Camera className="w-4 h-4" aria-hidden="true" />
          <span>Scan Camera</span>
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={autoEnhanceScan}
            onChange={(e) => void handleToggleAutoEnhance(e.target.checked)}
            className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
          />
          <span>Auto-enhance blurry or dark photos</span>
        </label>
        <span className="text-slate-400">Up to 10 files</span>
      </div>

      <button
        type="button"
        onClick={() => void handleSolve()}
        disabled={loading}
        className="w-full px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>
              {attachments.length > 1
                ? `Reading & Solving ${attachments.length} Files...`
                : attachments.length === 1
                  ? 'Scanning & Solving...'
                  : 'Solving Fast...'}
            </span>
          </>
        ) : (
          <>
            <Zap className="w-4 h-4" aria-hidden="true" />
            <span>
              {attachments.length > 1
                ? `Scan & Solve All (${attachments.length})`
                : attachments.length === 1
                  ? 'Scan & Solve on Board'
                  : 'Solve on Whiteboard'}
            </span>
          </>
        )}
      </button>



      {/* Attachments List */}
      {attachments.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Attached ({attachments.length})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleExtractOnly()}
                disabled={extracting}
                className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 disabled:opacity-50"
              >
                {extracting
                  ? 'Reading...'
                  : attachments.length > 1
                    ? 'Read All Text'
                    : 'Extract Text Only'}
              </button>
              {attachments.length > 1 && (
                <button
                  type="button"
                  onClick={clearAllAttachments}
                  className="text-xs font-semibold text-rose-700 hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2 max-h-52 overflow-y-auto pr-0.5">
            {attachments.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2.5 rounded-md border border-slate-200 bg-white p-2"
              >
                {item.previewUrl ? (
                  <img
                    src={item.previewUrl}
                    alt={item.fileName}
                    referrerPolicy="no-referrer"
                    className="h-11 w-14 object-contain rounded border border-slate-200 bg-white shrink-0"
                  />
                ) : (
                  <div className="h-11 w-11 rounded border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-rose-600" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-800 truncate">
                    {item.fileName}
                  </div>
                  {item.scanNote && (
                    <div className="text-[11px] text-slate-500 truncate">{item.scanNote}</div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeAttachment(item.id)}
                  aria-label={`Remove ${item.fileName}`}
                  className="p-1 text-slate-400 hover:text-rose-700 shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Status Banner */}
      {banner && (
        <div
          role={banner.type === 'error' ? 'alert' : 'status'}
          className={`rounded-lg px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 border ${
            banner.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : banner.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-blue-50 text-blue-800 border-blue-200'
          }`}
        >
          {banner.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : banner.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
          )}
          <span className="min-w-0 break-words leading-relaxed">
            <MathText text={banner.text} />
          </span>
        </div>
      )}

      {/* Geometry Problems (with Figure) */}
      <div className="pt-2 border-t border-slate-100 space-y-2" data-testid="geometry-presets">
        <div className="text-xs font-semibold text-slate-600">
          Geometry Problems (Solved with Figure)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {geometryProblemExamples.map((gp) => (
            <button
              key={gp.label}
              type="button"
              disabled={loading}
              onClick={() => void handleSolveWordPreset(gp.text, gp.label)}
              title={gp.text}
              className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-indigo-50/80 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {gp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Basic Geometry (Chapter 9) */}
      <div className="pt-2 border-t border-slate-100 space-y-2" data-testid="basic-geo-presets">
        <div className="text-xs font-semibold text-slate-600">
          Basic Geometric Figures (Ch. 9)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {basicGeoExamples.map((bg) => (
            <button
              key={bg.label}
              type="button"
              disabled={loading}
              onClick={() => void handleSolveWordPreset(bg.text, bg.label)}
              title={bg.text}
              className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-amber-50/80 hover:bg-amber-100 text-amber-900 border border-amber-200 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {bg.label}
            </button>
          ))}
        </div>
      </div>

      {/* Word Problem Examples */}
      <div className="pt-2 border-t border-slate-100 space-y-2">
        <div className="text-xs font-semibold text-slate-600">Word Problem Examples</div>
        <div className="flex flex-wrap gap-1.5">
          {wordProblemExamples.map((wp) => (
            <button
              key={wp.label}
              type="button"
              disabled={loading}
              onClick={() => void handleSolveWordPreset(wp.text, wp.label)}
              title={wp.text}
              className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-blue-50/70 hover:bg-blue-100 text-blue-900 border border-blue-200 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {wp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Classroom Examples */}
      <div className="pt-2 border-t border-slate-100 space-y-2">
        <div className="text-xs font-semibold text-slate-600">Quick Classroom Examples</div>
        <div className="flex flex-wrap gap-1.5">
          {quickExamples.map((ex, i) => (
            <button
              key={`quick-${i}`}
              type="button"
              onClick={() => {
                setQuery(ex.question);
                setExtractedFromFile(false);
                onSolved([ex], ex.question);
                setBanner(null);
              }}
              className="px-2.5 py-2 rounded-md text-xs font-medium bg-slate-100 hover:bg-blue-50 hover:text-blue-800 text-slate-800 border border-slate-200 transition-colors text-left max-w-full leading-relaxed"
            >
              <MathText text={ex.question} />
            </button>
          ))}
        </div>
      </div>

      {/* Saved Solution History */}
      {history.length > 0 && (
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <History className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Recent Solved ({history.length})</span>
            </span>
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-rose-700"
            >
              <Trash2 className="w-3 h-3" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
            {history.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => {
                  onLoadHistory(entry);
                  setBanner({
                    type: 'success',
                    text: `Loaded saved solution (${entry.problems.length} ${entry.problems.length === 1 ? 'question' : 'questions'}).`,
                  });
                }}
                className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 truncate leading-relaxed py-0.5">
                    <MathText text={entry.label} />
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {entry.problems.length} {entry.problems.length === 1 ? 'item' : 'items'} ·{' '}
                    {entry.savedAt}
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-blue-700 shrink-0">Load</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
