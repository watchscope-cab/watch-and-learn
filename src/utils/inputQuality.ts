import {
  detectExerciseHeading,
  isExerciseOnlyText,
  isNonQuestionNoiseLine,
  isPassiveTheoryOrExampleLine,
  splitInlineSubParts,
} from './exerciseHelpers.ts';
import { splitMergedFileTexts } from './documentBatch.ts';

export interface InputQualityAssessment {
  isLowQuality: boolean;
  reasons: string[];
}

export interface InputQualityCheckParams {
  fileName?: string;
  mimeType?: string;
  scanNote?: string;
  hasNativePdfText?: boolean;
  wasUpscaled?: boolean;
  width?: number;
  height?: number;
  fileSize?: number;
  extractedText?: string;
}

export interface EditableQuestionRow {
  id: string;
  text: string;
  kind: 'question' | 'exercise';
  exerciseLabel?: string;
  fileName?: string;
}

const JUNK_SYMBOL_REGEX = /[\uFFFD|~`¤§¶†‡•◊■□◆◇★☆«»]/g;
const REPEATED_NOISE_REGEX = /(?:_{3,}|={3,}|\.{4,}|\*{3,}|#{3,}|\\{2,})/;
const FILE_BANNER_LINE_REGEX = /^---\s+.+?\s+---\s*$/;

/**
 * Checks whether an uploaded file or its extracted text looks low-quality
 * (scanned/image-only PDF, photo/camera scan, small upscaled image, or noisy OCR text).
 * Low-quality input should be extracted into a reviewable Question List first
 * so the user can fix or delete bad lines before solving.
 */
export function assessInputQuality(params: InputQualityCheckParams): InputQualityAssessment {
  const reasons: string[] = [];
  const mime = (params.mimeType || '').toLowerCase();
  const scanNote = (params.scanNote || '').toLowerCase();
  const fileName = (params.fileName || '').toLowerCase();

  const isImage =
    mime.startsWith('image/') ||
    /\.(?:png|jpe?g|webp|bmp|gif|heic|heif|tiff?)$/.test(fileName);

  if (isImage) {
    reasons.push('Image or camera scan should be reviewed as a Question List first');
  }

  const isScannedPdf =
    (mime === 'application/pdf' || fileName.endsWith('.pdf')) &&
    (params.hasNativePdfText === false || scanNote.includes('scanned'));

  if (isScannedPdf) {
    reasons.push('Scanned PDF detected without clean digital text');
  }

  if (params.wasUpscaled) {
    reasons.push('Small or low-resolution image needed upscaling');
  }

  if (
    typeof params.width === 'number' &&
    typeof params.height === 'number' &&
    params.width > 0 &&
    params.height > 0 &&
    Math.max(params.width, params.height) < 900
  ) {
    reasons.push('Low image resolution');
  }

  if (isImage && typeof params.fileSize === 'number' && params.fileSize > 0 && params.fileSize < 45_000) {
    reasons.push('Heavily compressed image file');
  }

  if (typeof params.extractedText === 'string' && params.extractedText.trim().length > 0) {
    const cleaned = params.extractedText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !FILE_BANNER_LINE_REGEX.test(l));

    const joined = cleaned.join('\n');
    const alnumCount = (joined.match(/[a-zA-Z0-9]/g) || []).length;
    const junkMatches = joined.match(JUNK_SYMBOL_REGEX) || [];
    const junkRatio = joined.length > 0 ? junkMatches.length / joined.length : 0;

    if (junkMatches.length >= 2 || junkRatio >= 0.035) {
      reasons.push('Noisy OCR symbols detected in extracted text');
    }

    if (REPEATED_NOISE_REGEX.test(joined)) {
      reasons.push('Broken scan lines or repeated punctuation found');
    }

    if (alnumCount < 8) {
      reasons.push('Very little readable text found');
    }

    const tinyBrokenLines = cleaned.filter(
      (l) => l.length <= 2 && !/^\d+$/.test(l) && !detectExerciseHeading(l),
    );
    if (cleaned.length >= 3 && tinyBrokenLines.length / cleaned.length >= 0.35) {
      reasons.push('Many short broken lines from scan');
    }
  }

  return {
    isLowQuality: reasons.length > 0,
    reasons,
  };
}

/**
 * Splits raw extracted text into clean, editable rows (preserving exercise headers)
 * so the user can edit OCR typos or delete bad lines before solving.
 */
function parseSingleSectionIntoRows(
  rawText: string,
  sectionKey: string,
  fileName?: string,
): EditableQuestionRow[] {
  const lines = (rawText || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !FILE_BANNER_LINE_REGEX.test(line));

  const exerciseOnlyStrict = isExerciseOnlyText(rawText);
  const hasNumberedQuestions = lines.some((l) =>
    /^(?:Q(?:uestion)?\.?\s*\d+[.):]?\s+|\d+[.):]\s+)/i.test(l),
  );

  let currentExercise: string | undefined;
  let lastWasQuestion = false;
  const rows: EditableQuestionRow[] = [];

  lines.forEach((line, idx) => {
    const heading = detectExerciseHeading(line);
    if (heading) {
      currentExercise = heading;
      lastWasQuestion = false;
      rows.push({
        id: `eq-ex-${sectionKey}-${idx}-${Date.now()}`,
        text: heading,
        kind: 'exercise',
        exerciseLabel: heading,
        ...(fileName ? { fileName } : {}),
      });
      return;
    }
    if (isNonQuestionNoiseLine(line)) {
      return;
    }
    if (exerciseOnlyStrict && isPassiveTheoryOrExampleLine(line)) {
      return;
    }

    const isNumberedOrSubOrBullet =
      /^(?:Q(?:uestion)?\.?\s*\d+[.):]?\s*|\d+[.):]\s+|\(?[a-zivxlc]{1,6}[).:]\s+|[-*•]\s+)/i.test(
        line,
      );
    const looksLikeStandaloneMath =
      /^[−-]?\d/.test(line) || /[=+×÷*/^√<>≤≥]/.test(line);

    if (
      hasNumberedQuestions &&
      !isNumberedOrSubOrBullet &&
      !looksLikeStandaloneMath &&
      lastWasQuestion &&
      rows.length > 0 &&
      rows[rows.length - 1].kind === 'question'
    ) {
      const prev = rows[rows.length - 1];
      if (!/[=+×÷*/^√<>≤≥]/.test(prev.text) || /\?/.test(line) || /^[a-z]/.test(line)) {
        prev.text = `${prev.text} ${line}`.replace(/\s+/g, ' ').trim();
        return;
      }
    }

    // Skip unnumbered prose intro line before Q1 in a numbered exercise
    if (
      hasNumberedQuestions &&
      !isNumberedOrSubOrBullet &&
      !looksLikeStandaloneMath &&
      !/\?/.test(line) &&
      !rows.some((r) => r.kind === 'question')
    ) {
      return;
    }

    const parentInlineMatch = line.match(
      /^(?:Q(?:uestion)?\.?\s*(\d+)[.):]?\s+|(\d+)[.):]\s+)(.+)$/i,
    );
    if (parentInlineMatch) {
      const qNum = parentInlineMatch[1] || parentInlineMatch[2];
      const body = parentInlineMatch[3].trim();
      const split = splitInlineSubParts(body);
      if (split && split.parts.length >= 2) {
        const stemTrimmed = split.stem.trim();
        const nestedParentMatch = stemTrimmed.match(/^(.*?)\s*\(\s*([a-z])\s*\)\s*[:.\-]?$/i);
        const outerPart = nestedParentMatch ? `(${nestedParentMatch[2].toLowerCase()})` : '';
        const baseStem = nestedParentMatch ? nestedParentMatch[1].trim() : stemTrimmed;
        const isGeneric = /^(?:solve|evaluate|calculate|compute|simplify|find|answer)(?:\s+the\s+following)?\s*[:.\-]?$/i.test(
          baseStem,
        );
        const prefix = baseStem && !isGeneric ? `${baseStem.replace(/[:\s]+$/, '')}: ` : '';
        lastWasQuestion = true;
        split.parts.forEach((part, pIdx) => {
          rows.push({
            id: `eq-q-${sectionKey}-${idx}-${pIdx}-${Date.now()}`,
            text: `Q${qNum} ${outerPart}${part.partLabel} ${prefix}${part.body}`.trim(),
            kind: 'question',
            ...(currentExercise ? { exerciseLabel: currentExercise } : {}),
            ...(fileName ? { fileName } : {}),
          });
        });
        return;
      }
    }

    lastWasQuestion = true;
    rows.push({
      id: `eq-q-${sectionKey}-${idx}-${Date.now()}`,
      text: line,
      kind: 'question',
      ...(currentExercise ? { exerciseLabel: currentExercise } : {}),
      ...(fileName ? { fileName } : {}),
    });
  });

  // Deduplicate exact duplicate question rows within the same exercise & parent question
  const seenQuestionKeys = new Set<string>();
  const dedupedRows: EditableQuestionRow[] = [];
  let dedupParentQ = '';
  for (const row of rows) {
    if (row.kind === 'exercise') {
      dedupParentQ = '';
      dedupedRows.push(row);
      continue;
    }
    const exKey = (row.exerciseLabel || '').trim().toLowerCase();
    const rawTrimmed = row.text.trim();
    const parentMatch = rawTrimmed.match(/^(?:q(?:uestion)?\.?\s*(\d+)[.):]?\s+|(\d+)[.):]\s+)/i);
    if (parentMatch) {
      dedupParentQ = `q${parentMatch[1] || parentMatch[2]}`;
    }
    const isBareSubPart = !parentMatch && /^\(?([a-z]|[ivxlc]{1,6})[).:]\s+/i.test(rawTrimmed);
    const scopePrefix = isBareSubPart ? `${dedupParentQ}::` : '';
    const normText = rawTrimmed
      .toLowerCase()
      .replace(/^(?:q(?:uestion)?\.?\s*\d+[.):]?\s*|\d+[.):]\s+)/i, '')
      .replace(/\s+/g, ' ')
      .replace(/[.,;:]+$/, '');
    const key = `${exKey}||${scopePrefix}${normText}`;
    if (normText.length >= 4 && seenQuestionKeys.has(key)) {
      continue;
    }
    seenQuestionKeys.add(key);
    dedupedRows.push(row);
  }

  return dedupedRows;
}

export function parseRawTextIntoEditableRows(rawText: string): EditableQuestionRow[] {
  const sections = splitMergedFileTexts(rawText);
  if (sections.length <= 1) {
    return parseSingleSectionIntoRows(rawText, 's0');
  }
  const combined: EditableQuestionRow[] = [];
  sections.forEach((sec, sIdx) => {
    combined.push(...parseSingleSectionIntoRows(sec.text, `s${sIdx}`, sec.fileName));
  });
  return combined;
}

/**
 * Converts editable Question List rows back into normalized multi-line text
 * ready for the solver or for loading onto the whiteboard.
 */
export function serializeEditableRows(rows: EditableQuestionRow[]): string {
  const distinctFiles = new Set(
    rows.map((r) => (r.fileName || '').trim()).filter(Boolean),
  );
  if (distinctFiles.size <= 1) {
    return rows
      .map((row) => row.text.trim())
      .filter(Boolean)
      .join('\n');
  }
  const out: string[] = [];
  let lastFile = '';
  for (const row of rows) {
    const text = row.text.trim();
    if (!text) continue;
    const fName = (row.fileName || '').trim();
    if (fName && fName !== lastFile) {
      if (out.length > 0) out.push('');
      out.push(`--- ${fName} ---`);
      lastFile = fName;
    }
    out.push(text);
  }
  return out.join('\n');
}

/**
 * Shifts the set of unsolved board question indices after a single question is deleted
 * so remaining solved/unsolved badges stay aligned with the right questions.
 */
export function remapUnsolvedIndicesAfterDelete(
  prev: Set<number>,
  deletedIdx: number,
): Set<number> {
  const next = new Set<number>();
  prev.forEach((idx) => {
    if (idx === deletedIdx) return;
    next.add(idx > deletedIdx ? idx - 1 : idx);
  });
  return next;
}
