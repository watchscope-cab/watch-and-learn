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
  ListChecks,
  GraduationCap,
} from 'lucide-react';
import type { MathSolution, SolverHistoryEntry } from '../types/math';
import { MathText } from './MathText';
import { parseUnsolvedQuestionList, validateSolveInput } from '../utils/mathEngine';
import { solveMathLocally } from '../utils/localMathSolver';
import { mergeSolvedOverrides, partitionLocalSolveList } from '../utils/solveList';
import { formatSelectedClassLabel } from '../utils/curriculumFilters';
import { isValidSelectedClass } from '../utils/classSolveGuide';
import { prepareImageAttachment } from '../utils/imageEnhance';
import {
  MAX_UPLOAD_MB,
  classifyDocumentFile,
  formatDurationLabel,
  isFileWithinUploadLimit,
  mergeExtractedTexts,
  relabelBatchProblems,
  runWithConcurrency,
  splitMergedFileTexts,
} from '../utils/documentBatch';
import { extractDocxTextOffline } from '../utils/offlineDocx';
import { extractPdfTextLayerFast, extractPdfTextOffline } from '../utils/offlinePdf';
import {
  asksForExampleOrDefinition,
  deduplicateExerciseProblems,
  detectExerciseHeading,
  explicitlyRequestsDefinitionsOrExamples,
  isExerciseOnlyText,
  isPassiveTheoryOrExampleLine,
  parseQuestionPartLabel,
  sortExerciseProblemsByQuestionAndPart,
  stripUnrequestedExerciseTheory,
} from '../utils/exerciseHelpers';
import { looksLikeTheoryLine } from '../utils/localTopicExplainer';
import { recognizeImageTextOffline } from '../utils/offlineOcr';
import {
  isNetworkOfflineError,
  lookupCachedSolution,
  saveCachedSolution,
} from '../utils/offlineStorage';
import {
  assessInputQuality,
  parseRawTextIntoEditableRows,
  serializeEditableRows,
  type EditableQuestionRow,
} from '../utils/inputQuality';

interface AttachmentItem {
  id: string;
  base64: string;
  mimeType: string;
  fileName: string;
  previewUrl: string | null;
  sourceFile: File | null;
  scanNote?: string;
  wasUpscaled?: boolean;
  width?: number;
  height?: number;
  fileSize?: number;
  pdfTextUnreliable?: boolean;
}

interface SolveOptions {
  replaceHistory?: boolean;
  sourceLabel?: string;
  showAllOnBoard?: boolean;
}

interface SolverPanelProps {
  onSolved: (problems: MathSolution[], label?: string, options?: SolveOptions) => void;
  onLoadUnsolvedList?: (
    problems: MathSolution[],
    label: string,
    startUnsolved: boolean,
  ) => void;
  onStartUpload: (
    fileLabel: string,
    options?: { savePrevious?: boolean; previousQuery?: string; previousFileNames?: string[] },
  ) => void;
  onUploadFailed: () => void;
  history: SolverHistoryEntry[];
  onLoadHistory: (entry: SolverHistoryEntry) => void;
  onDeleteHistoryItem?: (entryId: string) => void;
  onClearHistory: () => void;
  layout?: 'side' | 'bottom';
  incomingFiles?: { id: number; files: File[] } | null;
  onIncomingFilesConsumed?: () => void;
  selectedClass?: number;
  onOpenClassPicker?: () => void;
  clearInputSignal?: number;
  hasOutput?: boolean;
  onDeleteAll?: () => void;
  onInputPresenceChange?: (hasInput: boolean) => void;
}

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

function partitionTextByFileSections(
  rawText: string,
  classLabel?: string,
) {
  const sections = splitMergedFileTexts(rawText);
  if (sections.length <= 1) {
    return partitionLocalSolveList(sections[0]?.text ?? rawText, classLabel);
  }
  const combinedItems: MathSolution[] = [];
  const unresolvedIndices: number[] = [];
  let solvedCount = 0;

  sections.forEach((sec, docIdx) => {
    const part = partitionLocalSolveList(sec.text, classLabel);
    const offset = combinedItems.length;
    const docPrefix = `D${docIdx + 1}`;
    part.items.forEach((item, idx) => {
      const qLabel = (item.questionNumber || '').trim() || `Q${idx + 1}`;
      const exLabel = (item.exercise || '').trim();
      combinedItems.push({
        ...item,
        questionNumber: qLabel.startsWith('D') ? qLabel : `${docPrefix}·${qLabel}`,
        exercise: exLabel ? `${sec.fileName} — ${exLabel}` : sec.fileName,
      });
    });
    part.unresolvedIndices.forEach((uIdx) => unresolvedIndices.push(offset + uIdx));
    solvedCount += part.solvedCount;
  });

  return { items: combinedItems, unresolvedIndices, solvedCount };
}

function tagGroupsWithFileName(
  groups: Array<{ fileName: string; problems: MathSolution[] }>,
): Array<{ fileName: string; problems: MathSolution[] }> {
  if (groups.length <= 1) return groups;
  return groups.map((g) => ({
    fileName: g.fileName,
    problems: g.problems.map((p) => {
      const ex = (p.exercise || '').trim();
      return {
        ...p,
        exercise: ex ? `${g.fileName} — ${ex}` : g.fileName,
      };
    }),
  }));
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
  onDeleteHistoryItem,
  onClearHistory,
  layout = 'side',
  incomingFiles,
  onIncomingFilesConsumed,
  selectedClass = 0,
  onOpenClassPicker,
  clearInputSignal = 0,
  hasOutput = false,
  onDeleteAll,
  onInputPresenceChange,
}: SolverPanelProps) {
  const [query, setQuery] = useState('');
  const [extractedFromFile, setExtractedFromFile] = useState(false);
  const [editableQuestions, setEditableQuestions] = useState<EditableQuestionRow[]>([]);
  const [lowQualityNotice, setLowQualityNotice] = useState<string[] | null>(null);
  const selectedClassLabel = formatSelectedClassLabel(selectedClass) || undefined;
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
  const lastClearSignalRef = useRef(clearInputSignal);
  const activeAbortRef = useRef<AbortController | null>(null);
  const activeExtractAbortRef = useRef<AbortController | null>(null);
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

  const ensureClassSelected = (): boolean => {
    if (isValidSelectedClass(selectedClass)) return true;
    setBanner({
      type: 'error',
      text: 'Please select your class (Class 1 to Class 12) first so every solution matches your class.',
    });
    onOpenClassPicker?.();
    return false;
  };

  const processFiles = async (fileList: File[] | FileList) => {
    if (!ensureClassSelected()) return;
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
      if (!isFileWithinUploadLimit(file.size)) {
        skipped.push(`${name} (over ${MAX_UPLOAD_MB} MB)`);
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

    // Cancel any previous upload, extraction, or solve immediately so files never mix
    activeAbortRef.current?.abort();
    activeAbortRef.current = null;
    activeExtractAbortRef.current?.abort();
    const extractAbortController = new AbortController();
    activeExtractAbortRef.current = extractAbortController;
    const uploadRunId = ++activeRunIdRef.current;

    const acceptedFiles = [...textFiles, ...docxFiles, ...pdfFiles, ...imageFiles];
    const incomingLabel =
      acceptedFiles.length === 1
        ? acceptedFiles[0].name || 'Uploaded file'
        : `${acceptedFiles.length} files: ${acceptedFiles
            .slice(0, 2)
            .map((f) => f.name || 'file')
            .join(', ')}${acceptedFiles.length > 2 ? '…' : ''}`;

    // Auto-save previous input data, extracted list, or unworked uploaded file(s) to My Documents,
    // then immediately wipe state for the new file only so two files never mix
    const previousQuerySnapshot = query.trim()
      ? query
      : editableQuestions.length > 0
        ? serializeEditableRows(editableQuestions)
        : '';
    const previousFileNamesSnapshot = attachments
      .map((a) => (a.fileName || '').trim())
      .filter(Boolean);
    const hasPreviousWork =
      Boolean(previousQuerySnapshot.trim()) ||
      editableQuestions.length > 0 ||
      previousFileNamesSnapshot.length > 0;
    setQuery('');
    setExtractedFromFile(false);
    setAttachments([]);
    setEditableQuestions([]);
    setLowQualityNotice(null);
    setLoading(false);
    setExtracting(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    onStartUpload(incomingLabel, {
      savePrevious: true,
      previousQuery: previousQuerySnapshot,
      previousFileNames: previousFileNamesSnapshot,
    });

    setBanner({
      type: 'info',
      text: hasPreviousWork
        ? totalAccepted > 1
          ? `Previous file saved to My Documents. Reading ${totalAccepted} new files...`
          : `Previous file saved to My Documents. Reading ${acceptedFiles[0].name || 'new file'}...`
        : totalAccepted > 1
          ? `Reading ${totalAccepted} documents in parallel...`
          : `Reading ${acceptedFiles[0].name || 'document'} fast...`,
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
              const abortFromParent = () => controller.abort();
              extractAbortController.signal.addEventListener('abort', abortFromParent, { once: true });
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
                extractAbortController.signal.removeEventListener('abort', abortFromParent);
                window.clearTimeout(timer);
              }
            }

            return parsedResults;
          })()
        : Promise.resolve([]);

    const pdfTask = Promise.allSettled(
      pdfFiles.map(
        async (
          f,
        ): Promise<
          | { kind: 'text'; fileName: string; text: string }
          | { kind: 'media'; item: AttachmentItem }
        > => {
          const name = f.name || 'document.pdf';
          let pdfNote = 'scanned PDF · OCR ready';
          try {
            const fast = await extractPdfTextLayerFast(f, (status) => {
              if (uploadRunId === activeRunIdRef.current) {
                setBanner({ type: 'info', text: status });
              }
            });
            if (fast.reliable && fast.text && fast.text.length >= 25) {
              return { kind: 'text', fileName: name, text: fast.text };
            }
            if (fast.reasons.length > 0) {
              pdfNote = `${fast.reasons[0]} · exact PDF reader`;
            }
          } catch {
            // Fall through to exact visual PDF reader if native PDF text layer fails
          }
          const base64 = await readFileAsBase64(f);
          return {
            kind: 'media',
            item: {
              id: makeAttachmentId(name),
              base64,
              mimeType: 'application/pdf',
              fileName: name,
              previewUrl: null,
              sourceFile: f,
              scanNote: pdfNote,
              fileSize: f.size,
              pdfTextUnreliable: true,
            },
          };
        },
      ),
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
          wasUpscaled: prepared.wasUpscaled,
          width: prepared.width,
          height: prepared.height,
          fileSize: f.size,
        };
      }),
    );

    const [textRes, docxRes, pdfRes, imageRes] = await Promise.allSettled([
      textTask,
      docxTask,
      pdfTask,
      imageTask,
    ]);

    if (uploadRunId !== activeRunIdRef.current) return;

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
        if (r.status === 'fulfilled') {
          if (r.value.kind === 'text') {
            textEntries.push({ fileName: r.value.fileName, text: r.value.text });
          } else {
            newMediaItems.push(r.value.item);
          }
        } else {
          warnings.push(`Could not read ${pdfFiles[idx].name}`);
        }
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
      if (uploadRunId !== activeRunIdRef.current) return;
      const runId = uploadRunId;

      const allNames = [
        ...textEntries.map((t) => t.fileName),
        ...newMediaItems.map((m) => m.fileName),
      ];
      const uploadLabel =
        allNames.length === 1
          ? allNames[0]
          : `${allNames.length} files: ${allNames.slice(0, 2).join(', ')}${allNames.length > 2 ? '…' : ''}`;

      // Immediately replace old attached list, old text, old extracted list
      setQuery(mergedText);
      setExtractedFromFile(Boolean(mergedText.trim()));
      setAttachments(newMediaItems.slice(0, MAX_BATCH_FILES));
      setEditableQuestions([]);
      setLowQualityNotice(null);

      // Check if input looks low quality (photos, camera scans, scanned PDFs, upscaled images, or noisy text)
      const collectedReasons: string[] = [];
      for (const m of newMediaItems) {
        const assessment = assessInputQuality({
          fileName: m.fileName,
          mimeType: m.mimeType,
          scanNote: m.scanNote,
          hasNativePdfText: m.mimeType === 'application/pdf' ? false : undefined,
          wasUpscaled: m.wasUpscaled,
          width: m.width,
          height: m.height,
          fileSize: m.fileSize,
        });
        collectedReasons.push(...assessment.reasons);
      }
      if (mergedText) {
        const textCheck = assessInputQuality({ extractedText: mergedText });
        collectedReasons.push(...textCheck.reasons);
      }
      const uniqueReasons = Array.from(new Set(collectedReasons));

      // Low-quality input → FIRST extract text into an editable Question List (with delete/edit per row)
      if (uniqueReasons.length > 0) {
        if (newMediaItems.length > 0) {
          await extractIntoQuestionListFirst(textEntries, newMediaItems, {
            runId,
            signal: extractAbortController.signal,
            sourceLabel: uploadLabel,
            startedAt,
            warnings,
            lowQualityReasons: uniqueReasons,
          });
        } else {
          applyExtractedQuestionList(mergedText, uploadLabel, uniqueReasons, {
            sendToBoard: true,
            timingLabel: timing,
            extraWarnings: warnings,
          });
        }
        return;
      }

      onStartUpload(uploadLabel, { savePrevious: false });

      // Instant 0ms offline solve + batched hybrid solve for multi-question text/DOCX/PDF uploads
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
          const mergedSolved = relabelBatchProblems(tagGroupsWithFileName(solvedGroups));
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
        // If there are multiple questions in clean text/DOCX/PDF, keep file sections isolated while solving
        const parsedUpload = partitionTextByFileSections(mergedText, selectedClassLabel);
        if (
          parsedUpload.items.length >= 2 &&
          (typeof navigator === 'undefined' || navigator.onLine !== false)
        ) {
          await handleSolveGivenList(mergedText, uploadLabel, true, runId);
          return;
        }
      }

      // Offline-first handling for clean PDFs and Word/text docs with word problems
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
      if (uploadRunId !== activeRunIdRef.current) return;
      onUploadFailed();
      setBanner({
        type: 'error',
        text: warnings[0] || 'Could not read the selected file(s).',
      });
    }
  };

  processFilesRef.current = processFiles;

  useEffect(() => {
    if (!incomingFiles || incomingFiles.files.length === 0) return;
    const filesToProcess = incomingFiles.files;
    onIncomingFilesConsumed?.();
    void processFilesRef.current(filesToProcess);
  }, [incomingFiles, onIncomingFilesConsumed]);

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
    const runIdAtStart = activeRunIdRef.current;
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
    if (runIdAtStart !== activeRunIdRef.current) return;
    setAttachments(updated);
    setBanner({ type: 'success', text: 'Photo clarity updated.' });
  };

  const applyExtractedQuestionList = (
    mergedText: string,
    sourceLabel: string,
    reasons: string[],
    opts?: {
      sendToBoard?: boolean;
      timingLabel?: string;
      extraWarnings?: string[];
      usedOfflineFallback?: boolean;
    },
  ) => {
    const rows = parseRawTextIntoEditableRows(mergedText);
    const cleanedText = serializeEditableRows(rows) || mergedText;
    setQuery(cleanedText);
    setExtractedFromFile(true);
    setEditableQuestions(rows);
    setLowQualityNotice(reasons.length > 0 ? reasons : null);

    const questionRows = rows.filter((r) => r.kind === 'question');
    const unsolvedItems = parseUnsolvedQuestionList(cleanedText, selectedClassLabel);
    const displayCount = unsolvedItems.length > 0 ? unsolvedItems.length : questionRows.length || rows.length;

    if (opts?.sendToBoard && unsolvedItems.length > 0 && onLoadUnsolvedList) {
      onLoadUnsolvedList(unsolvedItems, sourceLabel, true);
    }

    const timingPart = opts?.timingLabel ? ` ${opts.timingLabel}` : '';
    const warnPart = opts?.extraWarnings?.length ? ` Note: ${opts.extraWarnings[0]}` : '';
    const fallbackPart = opts?.usedOfflineFallback ? ' (local OCR)' : '';

    if (reasons.length > 0) {
      setBanner({
        type: 'info',
        text: `Low-quality scan found — extracted ${displayCount} ${displayCount === 1 ? 'question' : 'questions'} into a Question List first${fallbackPart}${timingPart}. Edit or delete bad lines below, then click Solve All Qs.${warnPart}`,
      });
    } else {
      setBanner({
        type: 'success',
        text: `Extracted ${displayCount} ${displayCount === 1 ? 'question' : 'questions'} into a Question List${fallbackPart}${timingPart}. Review, edit, or delete lines, then click Solve All Qs.${warnPart}`,
      });
    }
  };

  const handleClearInputAll = () => {
    activeAbortRef.current?.abort();
    activeAbortRef.current = null;
    activeExtractAbortRef.current?.abort();
    activeExtractAbortRef.current = null;
    activeRunIdRef.current += 1;
    setLoading(false);
    setExtracting(false);
    setQuery('');
    setAttachments([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    setExtractedFromFile(false);
    setEditableQuestions([]);
    setLowQualityNotice(null);
    setBanner(null);
  };

  const handleDeleteInputAndOutput = () => {
    handleClearInputAll();
    onDeleteAll?.();
  };

  const hasAnyInput = Boolean(
    query.trim() || attachments.length > 0 || editableQuestions.length > 0 || loading || extracting,
  );

  useEffect(() => {
    onInputPresenceChange?.(hasAnyInput);
  }, [hasAnyInput, onInputPresenceChange]);

  useEffect(() => {
    if (clearInputSignal === lastClearSignalRef.current) return;
    lastClearSignalRef.current = clearInputSignal;
    handleClearInputAll();
  }, [clearInputSignal]);

  const handleUpdateEditableRow = (id: string, nextText: string) => {
    setEditableQuestions((prev) => {
      const updated = prev.map((row) => (row.id === id ? { ...row, text: nextText } : row));
      setQuery(serializeEditableRows(updated));
      return updated;
    });
  };

  const handleDeleteEditableRow = (id: string) => {
    setEditableQuestions((prev) => {
      const updated = prev.filter((row) => row.id !== id);
      const nextText = serializeEditableRows(updated);
      setQuery(nextText);
      if (updated.length === 0) {
        setExtractedFromFile(false);
        setLowQualityNotice(null);
      }
      return updated;
    });
  };

  const handleSendEditableListToBoard = () => {
    const clean = serializeEditableRows(editableQuestions) || query.trim();
    if (!clean) {
      setBanner({ type: 'error', text: 'No questions to send. Type or upload a file first.' });
      return;
    }
    const items = parseUnsolvedQuestionList(clean, selectedClassLabel);
    if (items.length === 0) {
      setBanner({ type: 'error', text: 'Could not find any questions in the list.' });
      return;
    }
    const label =
      attachments.length === 1
        ? `${attachments[0].fileName} (Question List)`
        : `Question List (${items.length})`;
    if (onLoadUnsolvedList) {
      onLoadUnsolvedList(items, label, true);
      setBanner({
        type: 'success',
        text: `Loaded ${items.length} ${items.length === 1 ? 'question' : 'questions'} to the board list as Unsolved.`,
      });
    }
  };

  const extractIntoQuestionListFirst = async (
    baseTextEntries: Array<{ fileName: string; text: string }>,
    mediaItems: AttachmentItem[],
    opts: {
      runId: number;
      signal?: AbortSignal;
      sourceLabel: string;
      startedAt: number;
      warnings: string[];
      lowQualityReasons: string[];
    },
  ) => {
    if (opts.runId !== activeRunIdRef.current) return;
    setExtracting(true);
    setBanner({
      type: 'info',
      text: `Low-quality file detected — extracting text into a Question List first (${opts.sourceLabel})...`,
    });

    const warnings = [...opts.warnings];
    const extractedEntries: Array<{ fileName: string; text: string }> = [...baseTextEntries];
    let usedOfflineFallback = false;

    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const offline = await extractAttachmentsOffline(mediaItems, (status) => {
          if (opts.runId === activeRunIdRef.current) {
            setBanner({ type: 'info', text: status });
          }
        });
        if (opts.runId !== activeRunIdRef.current) return;
        setAttachments(offline.updatedItems);
        extractedEntries.push(...offline.entries);
        warnings.push(...offline.warnings);
        usedOfflineFallback = true;
      } else {
        const settled = await runWithConcurrency(mediaItems, 3, async (item) => {
          if (opts.runId !== activeRunIdRef.current || opts.signal?.aborted) {
            throw new DOMException('Aborted', 'AbortError');
          }
          if (item.mimeType === 'application/pdf' && item.sourceFile && !item.pdfTextUnreliable) {
            try {
              const fast = await extractPdfTextLayerFast(item.sourceFile);
              if (fast.reliable && fast.text && fast.text.length >= 25) {
                return { fileName: item.fileName, text: fast.text, source: 'native' as const };
              }
            } catch {
              // Fall through to exact visual PDF reader
            }
          }

          if (opts.runId !== activeRunIdRef.current || opts.signal?.aborted) {
            throw new DOMException('Aborted', 'AbortError');
          }

          const controller = new AbortController();
          const abortFromParent = () => controller.abort();
          opts.signal?.addEventListener('abort', abortFromParent, { once: true });
          const timeoutId = window.setTimeout(() => controller.abort(), 55000);
          try {
            const res = await fetch('/api/extract', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: controller.signal,
              body: JSON.stringify({
                base64: item.base64,
                mimeType: item.mimeType,
                fileName: item.fileName,
                includeTheory: false,
              }),
            });
            const data = (await res.json()) as {
              text?: string;
              warnings?: string[];
              error?: string;
            };
            if (opts.runId !== activeRunIdRef.current || opts.signal?.aborted) {
              throw new DOMException('Aborted', 'AbortError');
            }
            if (!res.ok || !data.text) {
              throw new Error(data.error || `Could not read ${item.fileName}.`);
            }
            if (data.warnings?.length) warnings.push(...data.warnings);
            return { fileName: item.fileName, text: data.text, source: 'online' as const };
          } catch (err) {
            if (opts.runId !== activeRunIdRef.current || opts.signal?.aborted) {
              throw err;
            }
            // Fall back to local OCR automatically so users still get a Question List
            setBanner({
              type: 'info',
              text: `Reading ${item.fileName} with local OCR to build Question List...`,
            });
            const offline = await extractAttachmentsOffline([item], (status) => {
              if (opts.runId === activeRunIdRef.current) {
                setBanner({ type: 'info', text: status });
              }
            });
            if (opts.runId !== activeRunIdRef.current || opts.signal?.aborted) {
              throw new DOMException('Aborted', 'AbortError');
            }
            if (offline.entries.length > 0) {
              if (offline.warnings.length) warnings.push(...offline.warnings);
              return {
                fileName: offline.entries[0].fileName,
                text: offline.entries[0].text,
                source: 'offline' as const,
              };
            }
            throw new Error(`Could not read ${item.fileName}.`);
          } finally {
            opts.signal?.removeEventListener('abort', abortFromParent);
            window.clearTimeout(timeoutId);
          }
        });

        if (opts.runId !== activeRunIdRef.current) return;

        settled.forEach((result, idx) => {
          if (result.status === 'fulfilled' && result.value.text) {
            extractedEntries.push({ fileName: result.value.fileName, text: result.value.text });
            if (result.value.source === 'offline') usedOfflineFallback = true;
          } else if (result.status === 'rejected') {
            warnings.push(
              result.reason instanceof Error
                ? result.reason.message
                : `Could not read ${mediaItems[idx].fileName}.`,
            );
          }
        });
      }

      if (opts.runId !== activeRunIdRef.current) return;

      const merged = mergeExtractedTexts(extractedEntries);
      if (!merged) {
        onUploadFailed();
        setBanner({
          type: 'error',
          text:
            warnings[0] ||
            'Could not read text from this low-quality file. Try a clearer photo or type questions above.',
        });
        return;
      }

      const textReasons = assessInputQuality({ extractedText: merged }).reasons;
      const allReasons = Array.from(new Set([...opts.lowQualityReasons, ...textReasons]));
      const timing = formatDurationLabel(performance.now() - opts.startedAt);
      applyExtractedQuestionList(merged, `${opts.sourceLabel} (Question List)`, allReasons, {
        sendToBoard: true,
        timingLabel: timing,
        extraWarnings: warnings,
        usedOfflineFallback,
      });
    } finally {
      if (opts.runId === activeRunIdRef.current) {
        setExtracting(false);
      }
    }
  };

  const runOfflineExtractIntoQuery = async (
    items: AttachmentItem[],
    startedAt: number,
    runId: number,
  ) => {
    const offline = await extractAttachmentsOffline(items, (status) => {
      if (runId === activeRunIdRef.current) {
        setBanner({ type: 'info', text: status });
      }
    });
    if (runId !== activeRunIdRef.current) return;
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
    const timing = formatDurationLabel(performance.now() - startedAt);
    const reasons = assessInputQuality({ extractedText: merged }).reasons;
    const label =
      items.length === 1 ? `${items[0].fileName} (Question List)` : `Question List (${items.length} files)`;
    applyExtractedQuestionList(merged, label, reasons, {
      sendToBoard: true,
      timingLabel: timing,
      extraWarnings: offline.warnings,
      usedOfflineFallback: true,
    });
  };

  const handleExtractOnly = async () => {
    if (!ensureClassSelected()) return;
    if (attachments.length === 0) {
      const trimmed = query.trim();
      if (!trimmed) {
        setBanner({
          type: 'error',
          text: 'Upload a file or paste/type questions above first to extract a Question List.',
        });
        return;
      }
      const reasons = assessInputQuality({ extractedText: trimmed }).reasons;
      applyExtractedQuestionList(trimmed, 'Question List', reasons, {
        sendToBoard: true,
      });
      return;
    }
    activeAbortRef.current?.abort();
    activeAbortRef.current = null;
    activeExtractAbortRef.current?.abort();
    const extractAbortController = new AbortController();
    activeExtractAbortRef.current = extractAbortController;
    const extractRunId = ++activeRunIdRef.current;
    const currentAttachments = [...attachments];

    setExtracting(true);
    const startedAt = performance.now();
    const totalCount = currentAttachments.length;
    setBanner({
      type: 'info',
      text:
        totalCount > 1
          ? `Reading ${totalCount} documents quickly in parallel...`
          : 'Reading document fast...',
    });

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      try {
        await runOfflineExtractIntoQuery(currentAttachments, startedAt, extractRunId);
      } finally {
        if (extractRunId === activeRunIdRef.current) {
          setExtracting(false);
        }
      }
      return;
    }

    try {
      let completedCount = 0;
      const warnings: string[] = [];
      const extractedEntries: Array<{ fileName: string; text: string }> = [];

      const settled = await runWithConcurrency(currentAttachments, 3, async (item) => {
        if (extractRunId !== activeRunIdRef.current || extractAbortController.signal.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }
        // 1. Instant native PDF text layer check only when reliable (no garbled/image/column issues)
        if (item.mimeType === 'application/pdf' && item.sourceFile && !item.pdfTextUnreliable) {
          try {
            const fast = await extractPdfTextLayerFast(item.sourceFile);
            if (fast.reliable && fast.text && fast.text.length >= 25) {
              completedCount += 1;
              if (totalCount > 1 && extractRunId === activeRunIdRef.current) {
                setBanner({
                  type: 'info',
                  text: `Read ${completedCount}/${totalCount} documents...`,
                });
              }
              return { fileName: item.fileName, text: fast.text, source: 'native' as const };
            }
          } catch {
            // Fall through to exact visual PDF reader
          }
        }

        if (extractRunId !== activeRunIdRef.current || extractAbortController.signal.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }

        // 2. Per-file online OCR with generous timeout so one slow file never cancels the batch
        const controller = new AbortController();
        const abortFromParent = () => controller.abort();
        extractAbortController.signal.addEventListener('abort', abortFromParent, { once: true });
        const timeoutId = window.setTimeout(() => controller.abort(), 55000);
        try {
          const res = await fetch('/api/extract', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              base64: item.base64,
              mimeType: item.mimeType,
              fileName: item.fileName,
              includeTheory: !extractedFromFile && explicitlyRequestsDefinitionsOrExamples(query),
            }),
          });
          const data = (await res.json()) as {
            text?: string;
            warnings?: string[];
            error?: string;
          };
          if (extractRunId !== activeRunIdRef.current || extractAbortController.signal.aborted) {
            throw new DOMException('Aborted', 'AbortError');
          }
          if (!res.ok || !data.text) {
            throw new Error(data.error || `Could not read ${item.fileName}.`);
          }
          if (data.warnings?.length) warnings.push(...data.warnings);
          completedCount += 1;
          if (totalCount > 1) {
            setBanner({
              type: 'info',
              text: `Read ${completedCount}/${totalCount} documents...`,
            });
          }
          return { fileName: item.fileName, text: data.text, source: 'online' as const };
        } catch (onlineErr) {
          if (extractRunId !== activeRunIdRef.current || extractAbortController.signal.aborted) {
            throw onlineErr;
          }
          // 3. Automatic fallback to built-in local OCR when online extraction times out or stalls
          const isTimeout = onlineErr instanceof Error && onlineErr.name === 'AbortError';
          if (isTimeout || isNetworkOfflineError(onlineErr)) {
            setBanner({
              type: 'info',
              text: `Online OCR busy — finishing ${item.fileName} with fast local OCR...`,
            });
            const offline = await extractAttachmentsOffline([item], (status) => {
              if (extractRunId === activeRunIdRef.current) {
                setBanner({ type: 'info', text: status });
              }
            });
            if (extractRunId !== activeRunIdRef.current || extractAbortController.signal.aborted) {
              throw new DOMException('Aborted', 'AbortError');
            }
            if (offline.entries.length > 0) {
              if (offline.warnings.length) warnings.push(...offline.warnings);
              completedCount += 1;
              return {
                fileName: offline.entries[0].fileName,
                text: offline.entries[0].text,
                source: 'offline' as const,
              };
            }
          }
          throw onlineErr;
        } finally {
          extractAbortController.signal.removeEventListener('abort', abortFromParent);
          window.clearTimeout(timeoutId);
        }
      });

      if (extractRunId !== activeRunIdRef.current) return;

      let usedOfflineFallback = false;
      settled.forEach((result, idx) => {
        const label = currentAttachments[idx].fileName || `Document ${idx + 1}`;
        if (result.status === 'fulfilled' && result.value.text) {
          extractedEntries.push({ fileName: result.value.fileName, text: result.value.text });
          if (result.value.source === 'offline') usedOfflineFallback = true;
        } else if (result.status === 'rejected') {
          const isTimeout =
            result.reason instanceof Error && result.reason.name === 'AbortError';
          warnings.push(
            isTimeout
              ? `${label}: timed out — try splitting into fewer pages.`
              : result.reason instanceof Error
                ? result.reason.message
                : `Could not read ${label}.`,
          );
        }
      });

      if (extractedEntries.length === 0) {
        setBanner({
          type: 'error',
          text:
            warnings[0] ||
            'Could not read text from the file(s). Please try a clearer image or fewer pages.',
        });
        return;
      }

      const merged = mergeExtractedTexts(extractedEntries);
      const timing = formatDurationLabel(performance.now() - startedAt);
      const textReasons = assessInputQuality({ extractedText: merged }).reasons;
      const mediaReasons = currentAttachments.flatMap(
        (m) =>
          assessInputQuality({
            fileName: m.fileName,
            mimeType: m.mimeType,
            scanNote: m.scanNote,
            wasUpscaled: m.wasUpscaled,
            width: m.width,
            height: m.height,
            fileSize: m.fileSize,
          }).reasons,
      );
      const allReasons = Array.from(new Set([...mediaReasons, ...textReasons]));
      const label =
        currentAttachments.length === 1
          ? `${currentAttachments[0].fileName} (Question List)`
          : `Question List (${currentAttachments.length} files)`;
      applyExtractedQuestionList(merged, label, allReasons, {
        sendToBoard: true,
        timingLabel: timing,
        extraWarnings: warnings,
        usedOfflineFallback,
      });
    } catch (err) {
      if (extractRunId !== activeRunIdRef.current) return;
      setBanner({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to extract text. Please try again.',
      });
    } finally {
      if (extractRunId === activeRunIdRef.current) {
        setExtracting(false);
      }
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
      const mergedSolved = relabelBatchProblems(tagGroupsWithFileName(solvedGroups));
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

    // 2. Hybrid local solve: keep each file section isolated so data never mixes
    const strippedMerged = merged.replace(/^---\s+.+?\s+---\s*$/gm, '').trim();
    const parsed = partitionTextByFileSections(merged, selectedClassLabel);
    let offlineSolvedCount = parsed.solvedCount;
    const offlineItems = [...parsed.items];
    const offlineUnresolved: number[] = [];
    for (const uIdx of parsed.unresolvedIndices) {
      const cachedItem = lookupCachedSolution(
        offlineItems[uIdx].question,
        undefined,
        undefined,
        selectedClass,
      )?.[0];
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
    const cached = lookupCachedSolution(strippedMerged || merged, undefined, undefined, selectedClass);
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
    const timeoutMs = hasMedia ? 75000 : 28000;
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
      const userExplicitlyAskedTheory = queryText
        ? explicitlyRequestsDefinitionsOrExamples(queryText)
        : false;
      const mergedWarnings: string[] = [...(opts.extraWarnings || [])];
      let orderedProblems: MathSolution[] = [];

      if (hasMedia && mediaItems.length > 1) {
        // Solve each file separately in isolation so File A and File B questions NEVER mix
        const perFileResults = await runWithConcurrency(mediaItems, 2, async (item) => {
          if (opts.runId !== activeRunIdRef.current || controller.signal.aborted) {
            throw new DOMException('Aborted', 'AbortError');
          }
          const singleRes = await fetch('/api/solve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              query: '',
              selectedClass,
              exerciseOnly: true,
              includeTheory: userExplicitlyAskedTheory,
              attachments: [
                {
                  base64: item.base64,
                  mimeType: item.mimeType,
                  fileName: item.fileName,
                },
              ],
            }),
          });
          const singleData = (await singleRes.json()) as {
            problems?: MathSolution[];
            warnings?: string[];
            error?: string;
          };
          if (!singleRes.ok || !singleData.problems?.length) {
            throw new Error(singleData.error || `Could not solve ${item.fileName}.`);
          }
          if (singleData.warnings?.length) mergedWarnings.push(...singleData.warnings);
          const cleaned = deduplicateExerciseProblems(
            userExplicitlyAskedTheory
              ? singleData.problems
              : stripUnrequestedExerciseTheory(singleData.problems, {
                  forceExerciseStrict: true,
                }),
          );
          const sorted = cleaned.some((p) => Boolean((p.exercise || '').trim()))
            ? sortExerciseProblemsByQuestionAndPart(
                cleaned,
                (p) => p.exercise,
                (p) => p.questionNumber,
              ).map((p, idx) => ({
                ...p,
                questionNumber: p.questionNumber
                  ? parseQuestionPartLabel(p.questionNumber, idx).displayLabel
                  : p.questionNumber,
              }))
            : cleaned;
          return { fileName: item.fileName, problems: sorted };
        });
        if (opts.runId !== activeRunIdRef.current) return;

        const solvedGroups: Array<{ fileName: string; problems: MathSolution[] }> = [];
        perFileResults.forEach((r, idx) => {
          if (r.status === 'fulfilled' && r.value.problems.length > 0) {
            solvedGroups.push(r.value);
          } else if (r.status === 'rejected') {
            mergedWarnings.push(
              r.reason instanceof Error
                ? r.reason.message
                : `Could not read ${mediaItems[idx].fileName}.`,
            );
          }
        });
        if (opts.textEntries && opts.textEntries.length > 0) {
          for (const te of opts.textEntries) {
            const localSolved = solveMathLocally(te.text);
            if (localSolved && localSolved.length > 0) {
              solvedGroups.unshift({ fileName: te.fileName, problems: localSolved });
            }
          }
        }
        if (solvedGroups.length === 0) {
          throw new Error(mergedWarnings[0] || 'Could not solve the uploaded files.');
        }
        orderedProblems = relabelBatchProblems(tagGroupsWithFileName(solvedGroups));
        if (!queryText.trim()) {
          const perFileExtracted = solvedGroups.map((g) => {
            const outLines: string[] = [];
            let lastEx = '';
            g.problems.forEach((p, idx) => {
              const ex = (p.exercise || '').trim();
              if (ex && ex !== lastEx) {
                if (outLines.length > 0) outLines.push('');
                outLines.push(ex);
                lastEx = ex;
              }
              const qText = (p.question || '').trim();
              if (!qText) return;
              const label = parseQuestionPartLabel(p.questionNumber, idx).displayLabel;
              const prefix = /^Q\d+/i.test(label) ? `${label}:` : `${idx + 1}.`;
              outLines.push(`${prefix} ${qText}`);
            });
            return { fileName: g.fileName, text: outLines.join('\n') };
          });
          const mergedBack = mergeExtractedTexts(perFileExtracted);
          if (mergedBack) {
            setQuery(mergedBack);
            setExtractedFromFile(true);
          }
        }
      } else {
        const res = await fetch('/api/solve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            query: queryText,
            selectedClass,
            exerciseOnly: queryText
              ? isExerciseOnlyText(queryText)
              : hasMedia,
            includeTheory: userExplicitlyAskedTheory,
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
        const sanitizedProblems = deduplicateExerciseProblems(
          userExplicitlyAskedTheory
            ? data.problems
            : stripUnrequestedExerciseTheory(data.problems, {
                forceExerciseStrict: hasMedia || isExerciseOnlyText(queryText),
              }),
        );
        if (data.warnings?.length) mergedWarnings.push(...data.warnings);
        if (!hasMedia && queryText.trim()) {
          saveCachedSolution(queryText, sanitizedProblems, undefined, undefined, selectedClass);
        }
        orderedProblems = sanitizedProblems.some((p) => Boolean((p.exercise || '').trim()))
          ? sortExerciseProblemsByQuestionAndPart(
              sanitizedProblems,
              (p) => p.exercise,
              (p) => p.questionNumber,
            ).map((p, idx) => ({
              ...p,
              questionNumber: p.questionNumber
                ? parseQuestionPartLabel(p.questionNumber, idx).displayLabel
                : p.questionNumber,
            }))
          : sanitizedProblems;

        if (!queryText.trim() && hasMedia && orderedProblems.length > 0) {
          const outLines: string[] = [];
          let lastEx = '';
          orderedProblems.forEach((p, idx) => {
            const ex = (p.exercise || '').trim();
            if (ex && ex !== lastEx) {
              if (outLines.length > 0) outLines.push('');
              outLines.push(ex);
              lastEx = ex;
            }
            const qText = (p.question || '').trim();
            if (!qText) return;
            const label = parseQuestionPartLabel(p.questionNumber, idx).displayLabel;
            const prefix = /^Q\d+/i.test(label) ? `${label}:` : `${idx + 1}.`;
            outLines.push(`${prefix} ${qText}`);
          });
          const extractedLines = outLines.join('\n');
          if (extractedLines) {
            setQuery(extractedLines);
            setExtractedFromFile(true);
          }
        }
      }

      const timingLabel = formatDurationLabel(performance.now() - solveStartedAt);
      const data = { problems: orderedProblems };
      onSolved(orderedProblems, opts.sourceLabel, {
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
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      if ((isOffline || isTimeout) && hasMedia) {
        setBanner({
          type: 'info',
          text: 'Online solver is slow — reading & solving locally...',
        });
        await solveOfflineWithAttachments(
          opts.textEntries || (queryText.trim() ? [{ fileName: 'Text', text: queryText }] : []),
          mediaItems,
          opts,
        );
        return;
      }
      onUploadFailed();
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
    if (!ensureClassSelected()) return;
    const hasMedia = attachments.length > 0;
    const validationErr = validateSolveInput(query, hasMedia);
    if (validationErr) {
      setBanner({ type: 'error', text: validationErr });
      return;
    }

    if (!hasMedia) {
      const fileSections = splitMergedFileTexts(query);
      if (fileSections.length <= 1) {
        const strippedQuery = fileSections[0]?.text ?? query;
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
      }

      // Hybrid mode for multi-question or multi-file lists: keep every file section isolated
      const parsedCheck = partitionTextByFileSections(query, selectedClassLabel);
      if (fileSections.length > 1 || parsedCheck.items.length > 1) {
        await handleSolveGivenList();
        return;
      }
      const strippedQuery = fileSections[0]?.text ?? query;

      // Check offline cache of previously solved problems/topics
      const cached = lookupCachedSolution(
        strippedQuery || query,
        undefined,
        undefined,
        selectedClass,
      );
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
      activeExtractAbortRef.current?.abort();
      const runId = ++activeRunIdRef.current;
      const sourceLabel =
        attachments.length > 1
          ? `${attachments.length} files: ${attachments.slice(0, 2).map((a) => a.fileName).join(', ')}${attachments.length > 2 ? '…' : ''}`
          : attachments[0].fileName;
      onStartUpload(sourceLabel, { savePrevious: false });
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
    activeExtractAbortRef.current?.abort();
    const runId = ++activeRunIdRef.current;
    const sourceLabel =
      attachments.length > 1
        ? `${attachments.length} files: ${attachments.slice(0, 2).map((a) => a.fileName).join(', ')}${attachments.length > 2 ? '…' : ''}`
        : attachments.length === 1
          ? attachments[0].fileName
          : query.trim().slice(0, 60);

    if (hasMedia) {
      onStartUpload(sourceLabel, { savePrevious: false });
    }

    await runSolveRequest(query, attachments, {
      runId,
      sourceLabel,
      replaceHistory: hasMedia,
    });
  };

  const handleSolveGivenList = async (
    overrideText?: string,
    overrideLabel?: string,
    overrideReplaceHistory?: boolean,
    runIdOverride?: number,
  ) => {
    if (!ensureClassSelected()) return;
    const clean = (overrideText ?? query).trim();
    if (!clean) {
      setBanner({
        type: 'error',
        text: 'Type or paste one or more unsolved questions in the box above first.',
      });
      return;
    }

    const { items: rawItems, unresolvedIndices: rawUnresolved, solvedCount: rawSolvedCount } =
      partitionTextByFileSections(clean, selectedClassLabel);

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
      const cachedItem = lookupCachedSolution(
        items[uIdx].question,
        undefined,
        undefined,
        selectedClass,
      )?.[0];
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

    const outputLabel =
      overrideLabel ||
      (extractedFromFile
        ? `Extracted Questions (${items.length})`
        : `Solved Output (${items.length})`);
    const shouldReplaceHistory = overrideReplaceHistory ?? extractedFromFile;

    if (unresolvedIndices.length === 0) {
      onSolved(items, outputLabel, {
        replaceHistory: shouldReplaceHistory,
        sourceLabel: outputLabel,
        showAllOnBoard: false,
      });
      setBanner({
        type: 'success',
        text: `Solved all ${solvedCount} of ${items.length} ${items.length === 1 ? 'question' : 'questions'} — press Space or Next Step to walk through each step!`,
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

    let runId: number;
    if (runIdOverride !== undefined) {
      if (runIdOverride !== activeRunIdRef.current) return;
      runId = runIdOverride;
    } else {
      activeAbortRef.current?.abort();
      activeExtractAbortRef.current?.abort();
      runId = ++activeRunIdRef.current;
    }
    const BATCH_SIZE = 6;
    const batches: number[][] = [];
    for (let i = 0; i < unresolvedIndices.length; i += BATCH_SIZE) {
      batches.push(unresolvedIndices.slice(i, i + BATCH_SIZE));
    }

    setLoading(true);
    let workingItems = items;
    let lastErrorMsg: string | null = null;
    let anyApiSuccess = false;

    try {
      for (let bIdx = 0; bIdx < batches.length; bIdx++) {
        if (runId !== activeRunIdRef.current) return;
        const batchIndices = batches[bIdx];
        const doneSoFar = bIdx * BATCH_SIZE;
        setBanner({
          type: 'info',
          text:
            batches.length > 1
              ? `Solving questions ${doneSoFar + 1}–${doneSoFar + batchIndices.length} of ${unresolvedIndices.length} (batch ${bIdx + 1}/${batches.length})…`
              : solvedCount > 0
                ? `Solved ${solvedCount} offline; solving remaining ${unresolvedIndices.length}…`
                : `Solving all ${items.length} questions step by step…`,
        });

        const controller = new AbortController();
        activeAbortRef.current = controller;
        const timeoutId = window.setTimeout(() => controller.abort(), 50000);
        try {
          const promptLines = batchIndices
            .map((idx, pos) => `${pos + 1}. ${workingItems[idx].question}`)
            .join('\n');
          const res = await fetch('/api/solve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              query: promptLines,
              attachments: [],
              selectedClass,
              exerciseOnly: isExerciseOnlyText(clean),
              includeTheory: explicitlyRequestsDefinitionsOrExamples(clean),
            }),
          });
          const data = (await res.json()) as {
            problems?: MathSolution[];
            error?: string;
          };
          if (runId !== activeRunIdRef.current) return;
          if (!res.ok || !Array.isArray(data.problems) || data.problems.length === 0) {
            throw new Error(data.error || 'Could not solve this batch of questions.');
          }
          const sanitizedBatch = explicitlyRequestsDefinitionsOrExamples(clean)
            ? data.problems
            : stripUnrequestedExerciseTheory(data.problems, {
                forceExerciseStrict: isExerciseOnlyText(clean),
              });

          const { merged } = mergeSolvedOverrides(
            workingItems,
            batchIndices,
            sanitizedBatch,
          );
          batchIndices.forEach((targetIdx, pos) => {
            const solvedItem = sanitizedBatch[pos];
            if (solvedItem && solvedItem.answer?.trim() && solvedItem.steps?.length > 0) {
              saveCachedSolution(
                workingItems[targetIdx].question,
                [solvedItem],
                undefined,
                undefined,
                selectedClass,
              );
            }
          });
          workingItems = merged;
          anyApiSuccess = true;
        } catch (batchErr) {
          if (runId !== activeRunIdRef.current) return;
          lastErrorMsg = isNetworkOfflineError(batchErr)
            ? 'No internet connection. Connect to internet for multi-step word problems.'
            : batchErr instanceof Error
              ? batchErr.message
              : 'Some questions could not be solved right now.';
        } finally {
          window.clearTimeout(timeoutId);
        }
      }

      if (runId !== activeRunIdRef.current) return;

      const stillUnsolvedCount = workingItems.filter(
        (p) => !p.answer?.trim() || !Array.isArray(p.steps) || p.steps.length === 0,
      ).length;
      const totalSolved = workingItems.length - stillUnsolvedCount;

      if (totalSolved > 0 || anyApiSuccess) {
        onSolved(workingItems, outputLabel, {
          replaceHistory: shouldReplaceHistory,
          sourceLabel: outputLabel,
          showAllOnBoard: false,
        });
        setBanner({
          type: 'success',
          text:
            stillUnsolvedCount === 0
              ? `Read & solved all ${totalSolved} of ${workingItems.length} questions — press Space or Next Step for step-by-step solving!`
              : `Solved ${totalSolved} of ${workingItems.length} questions. ${stillUnsolvedCount} kept as Unsolved on the Question List.${lastErrorMsg ? ` (${lastErrorMsg})` : ''}`,
        });
      } else {
        onUploadFailed();
        setBanner({
          type: 'error',
          text: lastErrorMsg || 'Could not solve the given questions right now.',
        });
      }
    } finally {
      if (runId === activeRunIdRef.current) {
        activeAbortRef.current = null;
        setLoading(false);
      }
    }
  };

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
      className={`transition-colors ${
        layout === 'bottom'
          ? `w-full px-3 sm:px-6 py-3 space-y-2.5 ${isDragging ? 'bg-blue-50/50' : 'bg-[#faf9f8]'}`
          : `bg-white border rounded-xl p-4 sm:p-5 space-y-4 ${isDragging ? 'border-blue-600 bg-blue-50/40' : 'border-[#d2d0ce]'}`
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

      <div
        className={
          layout === 'bottom'
            ? 'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-3 items-start'
            : 'space-y-4'
        }
      >
      <div className="space-y-2 min-w-0">
        <div className="relative">
          <label htmlFor="custom-problem-input" className="sr-only">
            Solve Any Math Problem
          </label>
          <textarea
            ref={textareaRef}
            id="custom-problem-input"
            rows={layout === 'bottom' ? 3 : 4}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' && !e.shiftKey) || (e.ctrlKey && e.key === 'Enter')) {
                e.preventDefault();
                void handleSolve();
              }
            }}
            placeholder="Type any topic name for definition & example (e.g. Prime Numbers, Pythagoras Theorem), equation, word problem, or drop PDFs/Word/photos..."
            className={`w-full pl-3.5 pr-9 py-2 rounded-sm border border-[#c8c6c4] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y ${
              layout === 'bottom' ? 'min-h-[78px]' : 'min-h-[104px]'
            }`}
          />
          {query && (
            <button
              type="button"
              data-testid="clear-input-btn"
              onClick={handleClearInputAll}
              aria-label="Delete input text"
              title="Delete input"
              className="absolute right-2 top-2 inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Delete</span>
            </button>
          )}
        </div>

        {/* Reviewable Question List (shown first for low-quality scans/images or after Extract) */}
        {editableQuestions.length > 0 && (
          <div
            data-testid="extracted-question-list"
            className="rounded-lg border border-amber-300 bg-amber-50/50 px-3.5 py-2.5 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex items-center gap-2 text-[11px] font-semibold text-amber-950">
                <ListChecks className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                <span>
                  Question List ({editableQuestions.filter((r) => r.kind === 'question').length})
                </span>
                {onOpenClassPicker ? (
                  <button
                    type="button"
                    onClick={onOpenClassPicker}
                    data-testid="solver-selected-class-btn"
                    title="Change selected class"
                    className="inline-flex items-center gap-1 rounded bg-blue-50 hover:bg-blue-100 border border-blue-200 px-1.5 py-0.5 text-[10px] font-bold text-[#185abd] whitespace-nowrap"
                  >
                    <GraduationCap className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{selectedClassLabel || 'Select Class'}</span>
                  </button>
                ) : selectedClassLabel ? (
                  <span className="inline-flex items-center gap-1 rounded bg-blue-50 border border-blue-200 px-1.5 py-0.5 text-[10px] font-bold text-[#185abd] whitespace-nowrap">
                    {selectedClassLabel}
                  </span>
                ) : null}
                {lowQualityNotice && lowQualityNotice.length > 0 && (
                  <span className="rounded bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-950">
                    Review scan first
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleSendEditableListToBoard}
                  className="inline-flex items-center gap-1 rounded-md border border-blue-300 bg-white hover:bg-blue-50 text-[#185abd] px-2 py-1 text-[11px] font-semibold transition-colors"
                >
                  <ListChecks className="w-3 h-3" aria-hidden="true" />
                  <span>Send to Board</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleSolveGivenList()}
                  disabled={loading || extracting}
                  className="inline-flex items-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white px-2.5 py-1 text-[11px] font-semibold transition-colors"
                >
                  <Zap className="w-3 h-3" aria-hidden="true" />
                  <span>Solve All Qs</span>
                </button>
                <button
                  type="button"
                  data-testid="delete-all-extracted-btn"
                  onClick={handleClearInputAll}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 px-2 py-1 text-[11px] font-semibold transition-colors"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                  <span>Delete All</span>
                </button>
              </div>
            </div>

            {lowQualityNotice && lowQualityNotice.length > 0 && (
              <p className="text-[11px] text-amber-900 leading-relaxed">
                Low-quality input found ({lowQualityNotice[0]}). Fix any wrong text or delete noisy
                lines below, then solve.
              </p>
            )}

            <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
              {editableQuestions.map((row, idx) => (
                <div
                  key={row.id}
                  data-testid={`extracted-row-${idx}`}
                  className="flex items-center gap-1.5"
                >
                  <span
                    className={`shrink-0 px-1.5 py-1 rounded text-[10px] font-bold min-w-[2.2rem] text-center ${
                      row.kind === 'exercise'
                        ? 'bg-[#185abd] text-white'
                        : 'bg-amber-200/80 text-amber-950'
                    }`}
                  >
                    {row.kind === 'exercise' ? 'EX' : `Q${idx + 1}`}
                  </span>
                  <input
                    type="text"
                    value={row.text}
                    onChange={(e) => handleUpdateEditableRow(row.id, e.target.value)}
                    aria-label={`Edit extracted line ${idx + 1}`}
                    className="flex-1 min-w-0 rounded border border-amber-300 bg-white px-2 py-1 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    data-testid={`delete-extracted-row-${idx}`}
                    onClick={() => handleDeleteEditableRow(row.id)}
                    aria-label={`Delete line ${idx + 1}`}
                    title="Delete line"
                    className="shrink-0 p-1.5 rounded border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Live Book-Style Preview for extracted file text or typed fractions/exponents */}
        {query.trim() &&
          (extractedFromFile ||
            /[\/^⁰¹²³⁴⁵⁶⁷⁸⁹¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞√∛∜]|(?:sqrt|cbrt)\s*\(/i.test(query) ||
            /^(?:definition|def\.?|theorem|rule|propert(?:y|ies)|concept|formula|law|axiom|note|define|what is|what are|exercise|ex\.?)\b/im.test(query)) && (() => {
            const rawPreviewLines = query
              .split(/\r?\n/)
              .map((line) => line.trim())
              .filter(Boolean);
            const hideUnrequestedTheoryInPreview = isExerciseOnlyText(query);
            const previewLines = hideUnrequestedTheoryInPreview
              ? rawPreviewLines.filter((l) => !isPassiveTheoryOrExampleLine(l))
              : rawPreviewLines;
            const detectedExercises = previewLines.filter((l) => Boolean(detectExerciseHeading(l))).length;
            let attachedExamples = 0;
            let prevWasTheory = false;
            const classifiedPreview = previewLines.map((line) => {
              if (detectExerciseHeading(line)) {
                prevWasTheory = false;
                return { kind: 'exercise' as const, line };
              }
              if (prevWasTheory && /^(?:example|ex\.?|e\.?\s*g\.?)\s*[:\-–—]\s+/i.test(line)) {
                attachedExamples += 1;
                return { kind: 'example' as const, line };
              }
              if (!hideUnrequestedTheoryInPreview && looksLikeTheoryLine(line)) {
                prevWasTheory = true;
                return { kind: 'theory' as const, line };
              }
              prevWasTheory = false;
              return { kind: 'question' as const, line };
            });
            const questionLineCount = Math.max(
              0,
              previewLines.length - detectedExercises - attachedExamples,
            );
            return (
              <div
                data-testid="extracted-book-preview"
                className="rounded-lg border border-blue-200 bg-blue-50/40 px-3.5 py-2.5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-start gap-2 text-[11px] font-semibold text-blue-900">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="truncate">
                      {extractedFromFile ? 'Extracted Data (Book Style)' : 'Book-Style Preview'}
                    </span>
                    <span className="text-blue-700/80 tabular-nums shrink-0">
                      {detectedExercises > 0
                        ? `${detectedExercises} ${detectedExercises === 1 ? 'exercise' : 'exercises'} · ${questionLineCount} ${questionLineCount === 1 ? 'item' : 'items'}`
                        : `${questionLineCount} ${questionLineCount === 1 ? 'item' : 'items'}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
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
                            {questionLineCount > 1
                              ? `Solve All Qs (${questionLineCount})`
                              : 'Solve'}
                          </span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleClearInputAll}
                      aria-label="Delete preview text"
                      title="Delete input"
                      className="shrink-0 inline-flex items-center gap-1 rounded-md border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 px-2 py-1 text-[11px] font-semibold transition-colors"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
                <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1 font-math text-sm text-slate-900 leading-[2]">
                  {classifiedPreview.map(({ kind, line }, idx) => {
                    if (kind === 'exercise') {
                      const exLabel = detectExerciseHeading(line) || line;
                      return (
                        <div
                          key={`prev-ex-${idx}`}
                          data-testid="preview-exercise-header"
                          className="rounded bg-[#185abd] text-white font-sans font-bold text-xs px-2.5 py-1 tracking-wide"
                        >
                          {exLabel}
                        </div>
                      );
                    }
                    if (kind === 'theory') {
                      return (
                        <div
                          key={`prev-th-${idx}`}
                          data-testid="preview-theory-item"
                          className="rounded bg-indigo-50/90 border border-indigo-200 px-2.5 py-1.5 break-words font-sans text-xs text-indigo-950 flex items-start gap-2"
                        >
                          <span className="px-1.5 py-0.5 rounded bg-indigo-700 text-white text-[10px] font-bold uppercase tracking-wide shrink-0 mt-0.5">
                            Def
                          </span>
                          <span className="min-w-0 leading-relaxed">
                            <MathText text={line} />
                          </span>
                        </div>
                      );
                    }
                    if (kind === 'example') {
                      return (
                        <div
                          key={`prev-exm-${idx}`}
                          className="ml-3 rounded bg-emerald-50/80 border border-emerald-200 px-2.5 py-1 break-words font-sans text-xs text-emerald-950 leading-relaxed"
                        >
                          <MathText text={line} />
                        </div>
                      );
                    }
                    return (
                      <div
                        key={`prev-${idx}`}
                        className="rounded bg-white/95 border border-rose-200 px-2.5 py-1 break-words text-[#c81e1e] font-semibold"
                      >
                        <MathText text={line} />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

        {/* Quick Math Symbol Pad */}
        <div className="flex flex-wrap gap-1.5 sm:gap-1" role="group" aria-label="Insert math symbols">
          {MATH_SYMBOLS.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => insertSymbol(sym)}
              aria-label={`Insert ${sym}`}
              className="min-w-[2.35rem] sm:min-w-[2rem] h-9 sm:h-7 px-2 rounded border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-800 text-sm sm:text-xs font-math font-semibold text-slate-700 transition-colors"
            >
              {sym}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 min-w-0">
      {onOpenClassPicker && (
        <button
          type="button"
          onClick={onOpenClassPicker}
          data-testid="solver-class-gate-btn"
          className={`w-full px-3 py-1.5 rounded-sm border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
            isValidSelectedClass(selectedClass)
              ? 'bg-blue-50 hover:bg-blue-100 border-blue-200 text-[#185abd]'
              : 'bg-amber-50 hover:bg-amber-100 border-amber-400 text-amber-950'
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {isValidSelectedClass(selectedClass)
              ? `Solving for Class ${selectedClass} (Change)`
              : 'Select Class Required (Class 1–12)'}
          </span>
        </button>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            if (!ensureClassSelected()) return;
            fileInputRef.current?.click();
          }}
          className="px-3 py-2.5 sm:py-2 rounded-sm bg-[#f3f2f1] hover:bg-[#e1dfdd] text-[#323130] border border-[#c8c6c4] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Upload Files</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (!ensureClassSelected()) return;
            cameraInputRef.current?.click();
          }}
          className="px-3 py-2.5 sm:py-2 rounded-sm bg-[#f3f2f1] hover:bg-[#e1dfdd] text-[#323130] border border-[#c8c6c4] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Scan Camera</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={autoEnhanceScan}
            onChange={(e) => void handleToggleAutoEnhance(e.target.checked)}
            className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
          />
          <span>Auto-enhance blurry or dark photos</span>
        </label>
        <span className="text-slate-400">Up to 10 files · {MAX_UPLOAD_MB} MB max</span>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch gap-2">
        <button
          type="button"
          data-testid="extract-question-list-btn"
          onClick={() => void handleExtractOnly()}
          disabled={extracting || (attachments.length === 0 && !query.trim())}
          className="flex-1 px-3 py-2 rounded-sm bg-amber-50 hover:bg-amber-100 disabled:opacity-45 text-amber-950 border border-amber-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          {extracting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>Extracting Question List...</span>
            </>
          ) : (
            <>
              <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Extract Question List First</span>
            </>
          )}
        </button>

        <button
          type="button"
          data-testid="delete-input-output-btn"
          onClick={handleDeleteInputAndOutput}
          disabled={!hasAnyInput && !hasOutput}
          aria-label="Delete input and output data"
          title="Delete all current input and output data"
          className="px-3 py-2 rounded-sm bg-rose-50 hover:bg-rose-100 disabled:opacity-40 text-rose-800 border border-rose-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Delete Input &amp; Output</span>
        </button>
      </div>

      {attachments.length > 0 && (
        <button
          type="button"
          onClick={() => void handleSolve()}
          disabled={loading}
          className="w-full px-4 py-2 rounded-sm bg-[#185abd] hover:bg-[#144a9e] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>
                {attachments.length > 1
                  ? `Reading & Solving ${attachments.length} Files...`
                  : 'Scanning & Solving...'}
              </span>
            </>
          ) : (
            <>
              <Zap className="w-4 h-4" aria-hidden="true" />
              <span>
                {attachments.length > 1
                  ? `Scan & Solve All (${attachments.length})`
                  : 'Scan & Solve on Board'}
              </span>
            </>
          )}
        </button>
      )}
      </div>
      </div>



      {/* Attachments List */}
      {attachments.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-start gap-3">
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
              <button
                type="button"
                data-testid="delete-all-attachments-btn"
                onClick={clearAllAttachments}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 transition-colors"
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
                <span>{attachments.length > 1 ? 'Delete All' : 'Delete'}</span>
              </button>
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

      {/* Saved Solution History */}
      {history.length > 0 && (
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="flex flex-wrap items-center justify-start gap-3">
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
              <div
                key={entry.id}
                className="w-full rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition-colors flex items-center gap-1 pr-1.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    onLoadHistory(entry);
                    setBanner({
                      type: 'success',
                      text: `Loaded saved solution (${entry.problems.length} ${entry.problems.length === 1 ? 'question' : 'questions'}).`,
                    });
                  }}
                  className="flex-1 min-w-0 text-left px-3 py-2 flex items-center justify-between gap-2"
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
                {onDeleteHistoryItem && (
                  <button
                    type="button"
                    data-testid={`delete-history-${entry.id}`}
                    onClick={() => onDeleteHistoryItem(entry.id)}
                    aria-label={`Delete ${entry.label}`}
                    title="Delete history item"
                    className="p-1.5 rounded text-slate-400 hover:text-rose-700 hover:bg-rose-50 shrink-0 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
