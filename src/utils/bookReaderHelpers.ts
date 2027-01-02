import type {
  BookQuestionType,
  DetectedSourceType,
  ExtractedReaderBook,
  ReaderChapter,
  ReaderExample,
  ReaderExercise,
  ReaderQuestion,
  ReaderQuestionPart,
} from '../types/bookReader.ts';
import type { MathSolution, SolutionStep } from '../types/math.ts';
import { formatBookStyleWriting } from './bookStyleFormat.ts';
import {
  detectExerciseHeading,
  normalizeQuestionPartLabel,
  stripLeadingQuestionPartPrefix,
} from './exerciseHelpers.ts';
import { ensureBilingualSolution } from './bilingualStepNote.ts';

export const UNCLEAR_TEXT_MARKER = '[Text unclear – check original page]';
export const READER_PAGE_PREFIX = '[[PAGE:';
const READER_PAGE_RE = /^\[\[PAGE:(\d+)\]\]$/;

const CHAPTER_EN_RE =
  /^(?:chapter|unit|lesson|ch\.?)\s*(?:no\.?|[-:])?\s*([0-9]+|[IVX]{1,5})(?:\s*[:.\-–—]\s*(.+)|\s+(.+))?$/i;
const CHAPTER_UR_RE =
  /^(?:باب|یونٹ|سبق)\s*(?:نمبر)?\s*([0-9۰-۹]+)(?:\s*[:.\-–—]\s*(.+)|\s+(.+))?$/;

const EXAMPLE_EN_RE =
  /^(?:solved\s+|worked\s+|practice\s+)?(example|illustration|sample\s+problem)(?:\s+([0-9]+(?:\.[0-9]+)*|[A-Z]))?(?:\s*[:.\-–—]\s*(.*))?$/i;
const EXAMPLE_UR_RE =
  /^(?:حل\s*شدہ\s*)?(مثال)(?:\s*(?:نمبر)?\s*([0-9۰-۹]+(?:\.[0-9۰-۹]+)*))?(?:\s*[:.\-–—]\s*(.*))?$/;

const EXERCISE_UR_RE =
  /^(?:جائزہ\s+)?(مشق)(?:\s*(?:نمبر)?\s*([0-9۰-۹]+(?:\.[0-9۰-۹]+)*))?(?:\s*[:.\-–—]\s*(.*))?$/;

const QUESTION_START_RE =
  /^(?:Question(?:\s+No\.?)?\s*(\d+)[.):\s-]*|Q\.?(?:\s*No\.?)?\s*(\d+)[.):\s-]*|سوال(?:\s+نمبر)?\s*([0-9۰-۹]+)[.):\s-]*|(\d+)[.)]\s+|\((\d+)\)\s+)(.+)$/i;

const BARE_QUESTION_RE =
  /^(?:Question(?:\s+No\.?)?\s*(\d+)[.):\s-]*|Q\.?(?:\s*No\.?)?\s*(\d+)[.):\s-]*|سوال(?:\s+نمبر)?\s*([0-9۰-۹]+)[.):\s-]*|(\d+)[.)]|\((\d+)\))$/i;

const URDU_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;

const SUBJECT_KEYWORDS: Array<{ subject: string; patterns: RegExp[] }> = [
  { subject: 'Mathematics', patterns: [/\bmath(?:ematics|s)?\b/i, /\balgebra\b/i, /\bmatrices\b/i, /\btrigonometry\b/i, /\bcalculus\b/i, /\blogarithms?\b/i, /\bgeometry\b/i, /ریاضی/] },
  { subject: 'Physics', patterns: [/\bphysics\b/i, /\bkinematics\b/i, /\bdynamics\b/i, /\bgravitation\b/i, /\belectromagnetism\b/i, /طبیعیات/] },
  { subject: 'Chemistry', patterns: [/\bchemistry\b/i, /\bstoichiometry\b/i, /\batomic\s+structure\b/i, /\bperiodic\s+table\b/i, /کیمیا/] },
  { subject: 'Biology', patterns: [/\bbiology\b/i, /\bbiodiversity\b/i, /\bcell\s+biology\b/i, /\benzymes?\b/i, /حیاتیات/] },
  { subject: 'Computer Science', patterns: [/\bcomputer\s+science\b/i, /\bprogramming\b/i, /\bbinary\s+system\b/i, /\balgorithms?\b/i, /کمپیوٹر/] },
  { subject: 'General Science', patterns: [/\bgeneral\s+science\b/i, /\bscience\b/i, /سائنس/] },
  { subject: 'Pakistan Studies', patterns: [/\bpakistan\s+studies\b/i, /\bpak\s+studies\b/i, /مطالعہ\s*پاکستان/] },
  { subject: 'Islamiat', patterns: [/\bislamiat\b/i, /\bislamic\s+studies\b/i, /اسلامیات/] },
  { subject: 'Urdu', patterns: [/\burdu\b/i, /اردو/] },
  { subject: 'English', patterns: [/\benglish\b/i] },
  { subject: 'Economics', patterns: [/\beconomics\b/i, /معاشیات/] },
  { subject: 'Accounting', patterns: [/\baccounting\b/i, /\bprinciples\s+of\s+accounting\b/i] },
];

const QUESTION_TYPE_HEADINGS: Array<{ type: BookQuestionType; pattern: RegExp }> = [
  { type: 'mcq', pattern: /^(?:mcqs?|multiple[\s-]+choice\s+questions?|choose\s+the\s+correct\s+(?:option|answer|choice)s?|tick\s+the\s+correct|circle\s+the\s+correct|کثیر\s*الانتخابی\s*سوالات|درست\s*جواب\s*کا\s*انتخاب)/i },
  { type: 'fill_blank', pattern: /^(?:fill\s+in\s+the\s+blanks?|complete\s+the\s+(?:following|sentences)|خالی\s*جگہ\s*پر\s*کریں)/i },
  { type: 'true_false', pattern: /^(?:true\s*(?:or|\/)\s*false|state\s+whether\s+true\s+or\s+false|درست\s*(?:یا|\/)\s*غلط)/i },
  { type: 'short', pattern: /^(?:short\s+(?:answer\s+)?questions?|give\s+short\s+answers?|مختصر\s*سوالات)/i },
  { type: 'long', pattern: /^(?:long\s+(?:answer\s+)?questions?|detailed\s+questions?|descriptive\s+questions?|essay\s+questions?|تفصیلی\s*سوالات)/i },
  { type: 'numerical', pattern: /^(?:numerical(?:\s+problems?|\s+questions?)?|عددی\s*مسائل)/i },
  { type: 'word_problem', pattern: /^(?:word\s+problems?|story\s+problems?|عبارتی\s*سوالات)/i },
  { type: 'practical', pattern: /^(?:practical\s+(?:exercises?|activities?|work)|lab\s+activity|عملی\s*مشق)/i },
];

const NOISE_LINE_RE =
  /^(?:\d{1,4}|page\s+\d+(?:\s+of\s+\d+)?|https?:\/\/.*|www\..*|downloaded\s+from.*|all\s+rights\s+reserved.*|copyright\s*©.*|[-_=·•]{3,})$/i;

const TOC_DOTS_RE = /\.{3,}\s*\d+\s*$|\s{3,}\d{1,4}\s*$/;

function slugId(prefix: string, idx: number, seed = ''): string {
  const clean = seed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 20);
  return clean ? `${prefix}_${idx}_${clean}` : `${prefix}_${idx}`;
}

export function normalizeDigits(input: string): string {
  const urduDigits = '۰۱۲۳۴۵۶۷۸۹';
  return input.replace(/[۰-۹]/g, (d) => String(urduDigits.indexOf(d)));
}

export function containsUrduText(text: string): boolean {
  return URDU_CHAR_RE.test(String(text || ''));
}

export function detectDocumentFileType(file: { name?: string; type?: string }): DetectedSourceType {
  const name = (file.name || '').toLowerCase();
  const mime = (file.type || '').toLowerCase();
  if (name.endsWith('.pdf') || mime === 'application/pdf') return 'pdf';
  if (
    name.endsWith('.docx') ||
    name.endsWith('.doc') ||
    name.endsWith('.rtf') ||
    name.endsWith('.txt') ||
    name.endsWith('.md') ||
    name.endsWith('.csv') ||
    mime.includes('wordprocessingml') ||
    mime === 'application/msword' ||
    mime === 'application/rtf' ||
    mime.startsWith('text/')
  ) {
    return 'word';
  }
  const imageExtRe = /\.(jpe?g|png|webp|bmp|gif|heic|heif|tiff?|avif)$/i;
  if (name.startsWith('scan') || name.startsWith('photo') || name.startsWith('img_') || name.startsWith('dcim')) {
    if (imageExtRe.test(name) || mime.startsWith('image/')) return 'photo';
  }
  if (imageExtRe.test(name) || mime.startsWith('image/')) return 'image';
  return 'other';
}

export function detectBookMetadataFromText(
  rawText: string,
  fileName: string,
  fallbackClass = 0,
): { bookName: string; subject: string; classLevel: number } {
  const sample = `${fileName}\n${rawText.slice(0, 3000)}`;

  // Class detection (English + Urdu)
  let classLevel = fallbackClass >= 1 && fallbackClass <= 12 ? Math.floor(fallbackClass) : 0;
  const enClassMatch = sample.match(/\b(?:class|grade|std\.?|standard)\s*[-:]?\s*(1[0-2]|[1-9])\b/i);
  const urClassMatch = sample.match(/جماعت\s*([1-9۱۲۳۴۵۶۷۸۹]|1[0-2]|۱۰|۱۱|۱۲)/);
  if (enClassMatch) {
    classLevel = Number(enClassMatch[1]);
  } else if (urClassMatch) {
    const n = Number(normalizeDigits(urClassMatch[1]));
    if (n >= 1 && n <= 12) classLevel = n;
  }
  if (classLevel < 1 || classLevel > 12) classLevel = 9;

  // Subject detection
  let subject = 'Mathematics';
  let bestScore = 0;
  for (const entry of SUBJECT_KEYWORDS) {
    let score = 0;
    for (const pat of entry.patterns) {
      if (pat.test(fileName)) score += 3;
      if (pat.test(rawText.slice(0, 3000))) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      subject = entry.subject;
    }
  }

  const baseName = (fileName || '')
    .replace(/\.(pdf|docx?|jpe?g|png|webp)$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const bookName = baseName && baseName.length >= 3
    ? baseName.slice(0, 140)
    : `Class ${classLevel} ${subject}`;

  return { bookName, subject, classLevel };
}

function detectQuestionSectionType(line: string): BookQuestionType | null {
  const clean = line.trim().replace(/^#+\s*/, '').replace(/^\*+(.+?)\*+$/, '$1').trim();
  if (!clean || clean.length > 90) return null;
  for (const entry of QUESTION_TYPE_HEADINGS) {
    if (entry.pattern.test(clean)) return entry.type;
  }
  return null;
}

function detectChapterLine(line: string): { chapterNumber: string; title: string } | null {
  const clean = line.trim().replace(/^#+\s*/, '').replace(/^\*+(.+?)\*+$/, '$1').replace(/\s+/g, ' ');
  if (!clean || clean.length > 120 || TOC_DOTS_RE.test(clean)) return null;
  if (/\b(?:exercise|ex\.?|review\s+exercise|revision\s+exercise|chapter\s+test)\b/i.test(clean)) return null;
  if (/[=+×÷*/^√<>≤≥]/.test(clean)) return null;

  const en = clean.match(CHAPTER_EN_RE);
  if (en) {
    return {
      chapterNumber: en[1].toUpperCase(),
      title: (en[2] || en[3] || '').trim().replace(/^[:.\-–—\s]+/, '').trim(),
    };
  }
  const ur = clean.match(CHAPTER_UR_RE);
  if (ur) {
    return {
      chapterNumber: normalizeDigits(ur[1]),
      title: (ur[2] || ur[3] || '').trim().replace(/^[:.\-–—\s]+/, '').trim(),
    };
  }
  return null;
}

function detectExerciseLine(line: string): { title: string; number: string } | null {
  const clean = line.trim().replace(/^#+\s*/, '').replace(/^\*+(.+?)\*+$/, '$1').replace(/\s+/g, ' ');
  if (!clean || clean.length > 95 || TOC_DOTS_RE.test(clean)) return null;

  const en = detectExerciseHeading(clean);
  if (en) {
    const numMatch = en.match(/([0-9]+(?:\.[0-9]+)*[A-Za-z]?|[A-Z])\b/);
    return { title: en, number: numMatch ? numMatch[1] : en };
  }
  const ur = clean.match(EXERCISE_UR_RE);
  if (ur) {
    const num = ur[2] ? normalizeDigits(ur[2]) : '';
    const title = num ? `Exercise ${num}` : clean;
    return { title, number: num || 'Review' };
  }
  return null;
}

function detectExampleLine(line: string): { label: string; inlineBody: string } | null {
  const clean = line.trim().replace(/^#+\s*/, '').replace(/^\*+(.+?)\*+$/, '$1').replace(/\s+/g, ' ');
  if (!clean || clean.length > 220) return null;

  const en = clean.match(EXAMPLE_EN_RE);
  if (en) {
    const num = (en[2] || '').trim();
    const inlineBody = (en[3] || '').trim();
    if (!num && !/:/.test(clean) && inlineBody) return null;
    return {
      label: num ? `Example ${num}` : 'Example',
      inlineBody,
    };
  }
  const ur = clean.match(EXAMPLE_UR_RE);
  if (ur) {
    const num = ur[2] ? normalizeDigits(ur[2]) : '';
    return {
      label: num ? `Example ${num}` : 'Example',
      inlineBody: (ur[3] || '').trim(),
    };
  }
  return null;
}

const SUB_PART_RE =
  /(?:^|[\s:;,\n])(\((?:xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i|[a-zA-Z]|الف|ب|ج|د)\)|(?:xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i|[a-zA-Z])\)|(?:xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i|[a-zA-Z])\.)\s+/gi;

export function splitQuestionIntoParts(
  rawText: string,
  qId: string,
): { statement: string; parts: ReaderQuestionPart[] } {
  const text = String(rawText || '').trim();
  if (!text) return { statement: '', parts: [] };

  const hits: Array<{ start: number; end: number; label: string }> = [];
  SUB_PART_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = SUB_PART_RE.exec(text)) !== null) {
    const token = m[1].trim();
    const offset = m[0].indexOf(token);
    const start = m.index + offset;
    const end = m.index + m[0].length;
    const bare = token.replace(/^[(\s]+|[).\s]+$/g, '').toLowerCase();
    if ((bare === 'e' && /^g\./i.test(text.slice(end))) || (bare === 'i' && /^e\./i.test(text.slice(end)))) {
      continue;
    }
    if (token.startsWith('(') && start > 0 && /[A-Za-z0-9]/.test(text[start - 1])) continue;
    if (token.endsWith('.') && start > 0 && !/[\s\n]/.test(text[start - 1])) continue;
    hits.push({ start, end, label: `(${bare})` });
  }

  if (hits.length < 2) {
    return { statement: text, parts: [] };
  }

  const stem = text.slice(0, hits[0].start).trim().replace(/[:;,\s]+$/, ':');
  const parts: ReaderQuestionPart[] = [];
  for (let i = 0; i < hits.length; i++) {
    const nextStart = i + 1 < hits.length ? hits[i + 1].start : text.length;
    const body = text.slice(hits[i].end, nextStart).trim().replace(/\s+/g, ' ');
    if (!body) continue;
    const unclear = /\[text unclear/i.test(body) || body.includes('???');
    parts.push({
      id: slugId(`${qId}_p`, i + 1, hits[i].label),
      label: hits[i].label,
      text: body,
      ...(unclear ? { unclear: true } : {}),
    });
  }

  if (parts.length < 2) {
    return { statement: text, parts: [] };
  }

  return {
    statement: stem === ':' ? '' : stem,
    parts,
  };
}

function appendLine(prev: string, next: string): string {
  const l = prev.trim();
  const r = next.trim();
  if (!l) return r;
  if (!r) return l;
  if (/[A-Za-z]-$/.test(l) && /^[a-z]/.test(r)) return `${l.slice(0, -1)}${r}`;
  return `${l} ${r}`;
}

function isLikelyUnclearLine(line: string): boolean {
  if (/\[text unclear/i.test(line)) return true;
  if (/\?{3,}|[□▢]{2,}/.test(line)) return true;
  return false;
}

/**
 * Deterministic fallback parser for offline/local extraction when AI is unavailable.
 * Preserves chapters, solved examples, exercises, questions, sub-parts, MCQs, blanks,
 * true/false, Urdu headings, page refs, and unclear markers.
 */
export function parseReaderBookFromText(
  rawText: string,
  options: {
    fileName?: string;
    sourceFiles?: string[];
    classLevel?: number;
    subject?: string;
    bookName?: string;
    pageCount?: number;
    usedOcr?: boolean;
  } = {},
): ExtractedReaderBook {
  const sourceFileName = options.fileName || options.sourceFiles?.[0] || 'Textbook.pdf';
  const meta = detectBookMetadataFromText(rawText, sourceFileName, options.classLevel || 0);
  const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');

  let currentPage = 1;
  let currentChapter: ReaderChapter | null = null;
  let pendingChapterTitle = false;
  let activeExercise: ReaderExercise | null = null;
  let activeExample: ReaderExample | null = null;
  let activeExampleMode: 'q' | 'sol' = 'q';
  let activeQuestion: { number: string; type: BookQuestionType; text: string; pageRef: number } | null = null;
  let activeSectionType: BookQuestionType = 'exercise';
  let pendingQNumber: string | null = null;

  const chapters: ReaderChapter[] = [];
  const warnings: string[] = [];

  const ensureChapter = (): ReaderChapter => {
    if (!currentChapter) {
      currentChapter = {
        id: slugId('ch', chapters.length + 1, '1'),
        chapterNumber: '1',
        title: 'Chapter 1',
        examples: [],
        exercises: [],
      };
      chapters.push(currentChapter);
    }
    return currentChapter;
  };

  const ensureExercise = (title = 'Exercise', number = '1'): ReaderExercise => {
    const ch = ensureChapter();
    if (!activeExercise) {
      activeExercise = {
        id: slugId(`${ch.id}_ex`, ch.exercises.length + 1, number),
        title,
        number,
        pageRef: currentPage,
        questions: [],
      };
      ch.exercises.push(activeExercise);
    }
    return activeExercise;
  };

  const flushExample = () => {
    if (!activeExample) return;
    activeExample.statement = formatBookStyleWriting(activeExample.statement).slice(0, 2800);
    if (activeExample.solution) {
      activeExample.solution = formatBookStyleWriting(activeExample.solution).slice(0, 4000);
    }
    if (activeExample.answer) {
      activeExample.answer = formatBookStyleWriting(activeExample.answer).slice(0, 400);
    }
    if (activeExample.statement || activeExample.solution) {
      if (isLikelyUnclearLine(activeExample.statement)) {
        activeExample.unclear = true;
        if (!/\[text unclear/i.test(activeExample.statement)) {
          activeExample.statement = `${activeExample.statement} ${UNCLEAR_TEXT_MARKER}`;
        }
      }
      ensureChapter().examples.push(activeExample);
    }
    activeExample = null;
    activeExampleMode = 'q';
  };

  const flushQuestion = () => {
    if (!activeQuestion) return;
    const cleaned = formatBookStyleWriting(activeQuestion.text).slice(0, 4000);
    if (!cleaned) {
      activeQuestion = null;
      return;
    }
    const ex = ensureExercise(
      activeSectionType === 'mcq'
        ? 'MCQs'
        : activeSectionType === 'fill_blank'
          ? 'Fill in the Blanks'
          : activeSectionType === 'true_false'
            ? 'True / False'
            : activeSectionType === 'short'
              ? 'Short Questions'
              : activeSectionType === 'long'
                ? 'Long Questions'
                : 'Exercise 1',
      '1',
    );
    const qId = slugId(`${ex.id}_q`, ex.questions.length + 1, activeQuestion.number);
    const split = splitQuestionIntoParts(cleaned, qId);
    const unclear = isLikelyUnclearLine(cleaned);
    const isMcq =
      activeQuestion.type === 'mcq' ||
      (split.parts.length >= 3 &&
        split.parts[0].label === '(a)' &&
        split.parts[1].label === '(b)' &&
        /(?:which|what|correct|value|equal|select|choose|tick|___)/i.test(split.statement));

    const finalType: BookQuestionType = isMcq
      ? 'mcq'
      : /_{2,}/.test(cleaned)
        ? 'fill_blank'
        : activeQuestion.type;

    const candidateStmt = (split.statement || cleaned).toLowerCase();
    const candidatePartsSig = isMcq ? '' : split.parts.map((p) => `${p.label}:${p.text}`).join('|').toLowerCase();
    const dup = ex.questions.some(
      (q) =>
        normalizeQuestionNumberKey(q.number) === normalizeQuestionNumberKey(activeQuestion!.number) &&
        q.statement.toLowerCase() === candidateStmt &&
        q.parts.map((p) => `${p.label}:${p.text}`).join('|').toLowerCase() === candidatePartsSig,
    );
    if (!dup) {
      ex.questions.push({
        id: qId,
        number: activeQuestion.number,
        type: finalType,
        statement: unclear && !/\[text unclear/i.test(split.statement || cleaned)
          ? `${split.statement || cleaned} ${UNCLEAR_TEXT_MARKER}`
          : split.statement || cleaned,
        parts: isMcq ? [] : split.parts,
        ...(isMcq ? { options: split.parts.map((p) => `${p.label} ${p.text}`) } : {}),
        pageRef: activeQuestion.pageRef,
        ...(unclear ? { unclear: true } : {}),
      });
    }
    activeQuestion = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    const pageMatch = trimmed.match(READER_PAGE_RE);
    if (pageMatch) {
      currentPage = Math.max(1, Number(pageMatch[1]) || currentPage);
      continue;
    }
    if (!trimmed || NOISE_LINE_RE.test(trimmed) || TOC_DOTS_RE.test(trimmed)) continue;

    // 1. Chapter heading
    const chHit = detectChapterLine(trimmed);
    if (chHit) {
      flushExample();
      flushQuestion();
      activeExercise = null;
      pendingQNumber = null;
      activeSectionType = 'exercise';
      const newCh: ReaderChapter = {
        id: slugId('ch', chapters.length + 1, chHit.chapterNumber),
        chapterNumber: chHit.chapterNumber,
        title: chHit.title || `Chapter ${chHit.chapterNumber}`,
        examples: [],
        exercises: [],
      };
      currentChapter = newCh;
      chapters.push(newCh);
      pendingChapterTitle = !chHit.title;
      continue;
    }

    if (pendingChapterTitle && currentChapter) {
      const isHeading =
        Boolean(detectExerciseLine(trimmed)) ||
        Boolean(detectExampleLine(trimmed)) ||
        Boolean(detectQuestionSectionType(trimmed)) ||
        QUESTION_START_RE.test(trimmed);
      if (!isHeading && trimmed.length >= 3 && trimmed.length <= 90 && !/[=+×÷*/^√]/.test(trimmed)) {
        currentChapter.title = trimmed;
        pendingChapterTitle = false;
        continue;
      }
      pendingChapterTitle = false;
    }

    // 2. Exercise heading
    const exHit = detectExerciseLine(trimmed);
    if (exHit) {
      flushExample();
      flushQuestion();
      pendingQNumber = null;
      activeSectionType = 'exercise';
      const ch = ensureChapter();
      activeExercise = {
        id: slugId(`${ch.id}_ex`, ch.exercises.length + 1, exHit.number),
        title: exHit.title,
        number: exHit.number,
        pageRef: currentPage,
        questions: [],
      };
      ch.exercises.push(activeExercise);
      continue;
    }

    // 3. Question type sub-section heading (MCQs, Fill in the blanks, Short/Long Questions, etc.)
    const secType = detectQuestionSectionType(trimmed);
    if (secType && !QUESTION_START_RE.test(trimmed)) {
      flushExample();
      flushQuestion();
      pendingQNumber = null;
      activeSectionType = secType;
      if (activeExercise && activeExercise.questions.length > 0) {
        activeExercise = null;
      }
      if (!activeExercise) {
        ensureExercise(trimmed, String(ensureChapter().exercises.length + 1));
      }
      continue;
    }

    // 4. Solved / Worked / Practice Example heading
    const egHit = detectExampleLine(trimmed);
    if (egHit) {
      flushExample();
      flushQuestion();
      pendingQNumber = null;
      const ch = ensureChapter();
      activeExample = {
        id: slugId(`${ch.id}_eg`, ch.examples.length + 1, egHit.label),
        label: egHit.label,
        statement: egHit.inlineBody,
        pageRef: currentPage,
      };
      activeExampleMode = 'q';
      continue;
    }

    // 5. Inside an active Example
    if (activeExample) {
      const ansHit = trimmed.match(/^(?:ans(?:wer)?|جواب)\s*[:.\-–—]\s*(.+)$/i);
      if (ansHit) {
        activeExample.answer = ansHit[1].trim();
        continue;
      }
      const solHit = trimmed.match(/^(?:sol(?:ution)?|proof|حل)\s*[:.\-–—]\s*(.*)$/i);
      if (solHit) {
        activeExampleMode = 'sol';
        if (solHit[1]) {
          activeExample.solution = activeExample.solution
            ? `${activeExample.solution}\n${solHit[1].trim()}`
            : solHit[1].trim();
        }
        continue;
      }
      if (activeExampleMode === 'q') {
        activeExample.statement = appendLine(activeExample.statement, trimmed);
      } else {
        activeExample.solution = activeExample.solution
          ? `${activeExample.solution}\n${trimmed}`
          : trimmed;
      }
      continue;
    }

    // 6. Question start inside an Exercise / section (or direct worksheet questions before any heading)
    const bareQ = trimmed.match(BARE_QUESTION_RE);
    if (bareQ) {
      const explicitLabel = /^(?:question|q\.?|سوال)/i.test(trimmed);
      if (explicitLabel || activeExercise || activeSectionType !== 'exercise' || currentChapter) {
        flushQuestion();
        const num = bareQ[1] || bareQ[2] || bareQ[3] || bareQ[4] || bareQ[5];
        pendingQNumber = num ? `Question ${normalizeDigits(num)}` : null;
        continue;
      }
    }

    const qMatch = trimmed.match(QUESTION_START_RE);
    if (qMatch) {
      const rawNum = qMatch[1] || qMatch[2] || qMatch[3] || qMatch[4] || qMatch[5];
      const body = (qMatch[6] || '').trim();
      const explicitLabel = /^(?:question|q\.?|سوال)/i.test(trimmed);
      const looksLikeMathOrQuestion = /[=+×÷*/^√<>≤≥?]|\bsolve\b|\bfind\b|\bsimplify\b|\bevaluate\b|\bfactor\b|\bprove\b|\bcalculate\b|\bdefine\b|\bwhat\b|\bwrite\b/i.test(body);
      if (
        rawNum &&
        body.length >= 2 &&
        (explicitLabel ||
          activeExercise ||
          activeSectionType !== 'exercise' ||
          currentChapter ||
          looksLikeMathOrQuestion)
      ) {
        flushQuestion();
        pendingQNumber = null;
        activeQuestion = {
          number: `Question ${normalizeDigits(rawNum)}`,
          type: activeSectionType,
          text: body,
          pageRef: currentPage,
        };
        continue;
      }
    }

    if (pendingQNumber) {
      activeQuestion = {
        number: pendingQNumber,
        type: activeSectionType,
        text: trimmed,
        pageRef: currentPage,
      };
      pendingQNumber = null;
      continue;
    }

    if (activeQuestion) {
      activeQuestion.text = appendLine(activeQuestion.text, trimmed);
    }
  }

  flushExample();
  flushQuestion();

  const nonEmptyChapters = chapters
    .map((ch) => ({
      ...ch,
      exercises: ch.exercises.filter((ex) => ex.questions.length > 0),
    }))
    .filter((ch) => ch.examples.length > 0 || ch.exercises.length > 0);

  return {
    id: `reader_${Date.now()}`,
    bookName: options.bookName || meta.bookName,
    subject: options.subject || meta.subject,
    classLevel: options.classLevel && options.classLevel >= 1 ? options.classLevel : meta.classLevel,
    curriculum: 'Pakistan Curriculum (Class 1–12)',
    pageCount: Math.max(1, options.pageCount || currentPage),
    sourceFiles: options.sourceFiles || [sourceFileName],
    usedAi: false,
    usedOcr: Boolean(options.usedOcr),
    extractedAt: new Date().toISOString(),
    warnings,
    chapters: nonEmptyChapters,
  };
}

const VALID_QUESTION_TYPES = new Set<BookQuestionType>([
  'exercise',
  'mcq',
  'fill_blank',
  'true_false',
  'short',
  'long',
  'word_problem',
  'numerical',
  'practical',
]);

function normalizeQuestionType(raw: unknown): BookQuestionType {
  const clean = String(raw || '').trim().toLowerCase() as BookQuestionType;
  return VALID_QUESTION_TYPES.has(clean) ? clean : 'exercise';
}

function normalizeQuestionNumberKey(raw: string): string {
  const s = normalizeDigits(String(raw || '').trim().toLowerCase());
  const m = s.match(/(?:question|q\.?)\s*(?:no\.?)?\s*(\d+)/i);
  if (m) return `q${m[1]}`;
  return s.replace(/\s+/g, ' ');
}

function normalizePartLabel(raw: unknown, fallbackIdx: number): string {
  const clean = String(raw || '').trim();
  if (!clean) return `(${String.fromCharCode(97 + (fallbackIdx % 26))})`;
  if (/^\([^)]+\)$/.test(clean)) return clean.toLowerCase();
  const bare = clean.replace(/^[(\s]+|[).:\s]+$/g, '').toLowerCase();
  return bare ? `(${bare})` : `(${String.fromCharCode(97 + (fallbackIdx % 26))})`;
}

function sanitizeSteps(rawSteps: unknown): SolutionStep[] | undefined {
  if (!Array.isArray(rawSteps)) return undefined;
  const cleaned: SolutionStep[] = [];
  for (const st of rawSteps) {
    if (!st || typeof st !== 'object') continue;
    const s = st as Record<string, unknown>;
    const lhs = typeof s.lhs === 'string' ? s.lhs.trim() : '';
    const op = typeof s.op === 'string' ? s.op.trim() : '';
    const rhs = typeof s.rhs === 'string' ? s.rhs.trim() : '';
    const note = typeof s.note === 'string' ? s.note.trim() : '';
    const noteUr = typeof s.noteUr === 'string' ? s.noteUr.trim() : '';
    if (!lhs && !rhs && !note && !noteUr) continue;
    cleaned.push({ lhs, op, rhs, note, ...(noteUr ? { noteUr } : {}) });
  }
  return cleaned.length > 0 ? cleaned : undefined;
}

/**
 * Sanitizes and normalizes raw chapter payloads from AI or offline extraction.
 * Guarantees unique stable IDs for every chapter, example, exercise, question, and part,
 * ensures arrays are always valid, cleans book-style math symbols, and splits inline sub-parts.
 */
export function normalizeReaderChapters(rawChapters: unknown[]): ReaderChapter[] {
  if (!Array.isArray(rawChapters)) return [];
  const result: ReaderChapter[] = [];

  for (let ci = 0; ci < rawChapters.length; ci++) {
    const rawCh = rawChapters[ci] as Record<string, unknown> | null;
    if (!rawCh || typeof rawCh !== 'object') continue;
    const chNum = normalizeDigits(String(rawCh.chapterNumber ?? ci + 1).trim()) || String(ci + 1);
    const chId =
      typeof rawCh.id === 'string' && rawCh.id.trim()
        ? rawCh.id.trim()
        : slugId('ch', ci + 1, chNum);
    const chTitleRaw = String(rawCh.title ?? '').trim();
    const chTitle = chTitleRaw ? formatBookStyleWriting(chTitleRaw) : `Chapter ${chNum}`;

    const rawExamples = Array.isArray(rawCh.examples) ? rawCh.examples : [];
    const examples: ReaderExample[] = [];
    for (let ei = 0; ei < rawExamples.length; ei++) {
      const rawEg = rawExamples[ei] as Record<string, unknown> | null;
      if (!rawEg || typeof rawEg !== 'object') continue;
      const statementRaw = String(rawEg.statement ?? '').trim();
      const solutionRaw = typeof rawEg.solution === 'string' ? rawEg.solution.trim() : '';
      if (!statementRaw && !solutionRaw) continue;
      const label = String(rawEg.label ?? `Example ${ei + 1}`).trim() || `Example ${ei + 1}`;
      const unclear =
        Boolean(rawEg.unclear) ||
        isLikelyUnclearLine(statementRaw) ||
        /\[text unclear/i.test(solutionRaw);
      const formattedStmt = formatBookStyleWriting(statementRaw);
      examples.push({
        id:
          typeof rawEg.id === 'string' && rawEg.id.trim()
            ? rawEg.id.trim()
            : slugId(`${chId}_eg`, ei + 1, label),
        label,
        statement:
          unclear && formattedStmt && !/\[text unclear/i.test(formattedStmt)
            ? `${formattedStmt} ${UNCLEAR_TEXT_MARKER}`
            : formattedStmt || (unclear ? UNCLEAR_TEXT_MARKER : ''),
        ...(solutionRaw ? { solution: formatBookStyleWriting(solutionRaw) } : {}),
        ...(typeof rawEg.answer === 'string' && rawEg.answer.trim()
          ? { answer: formatBookStyleWriting(rawEg.answer.trim()) }
          : {}),
        ...(Number.isFinite(Number(rawEg.pageRef)) && Number(rawEg.pageRef) > 0
          ? { pageRef: Math.floor(Number(rawEg.pageRef)) }
          : {}),
        ...(typeof rawEg.diagramNote === 'string' && rawEg.diagramNote.trim()
          ? { diagramNote: rawEg.diagramNote.trim() }
          : {}),
        ...(unclear ? { unclear: true } : {}),
      });
    }

    const rawExercises = Array.isArray(rawCh.exercises) ? rawCh.exercises : [];
    const exercises: ReaderExercise[] = [];
    for (let xi = 0; xi < rawExercises.length; xi++) {
      const rawEx = rawExercises[xi] as Record<string, unknown> | null;
      if (!rawEx || typeof rawEx !== 'object') continue;
      const exTitle = String(rawEx.title ?? `Exercise ${xi + 1}`).trim() || `Exercise ${xi + 1}`;
      const exNum = String(rawEx.number ?? xi + 1).trim() || String(xi + 1);
      const exId =
        typeof rawEx.id === 'string' && rawEx.id.trim()
          ? rawEx.id.trim()
          : slugId(`${chId}_ex`, xi + 1, exNum);

      const rawQs = Array.isArray(rawEx.questions) ? rawEx.questions : [];
      const questions: ReaderQuestion[] = [];
      for (let qi = 0; qi < rawQs.length; qi++) {
        const rawQ = rawQs[qi] as Record<string, unknown> | null;
        if (!rawQ || typeof rawQ !== 'object') continue;
        const qNum =
          String(rawQ.number ?? `Question ${qi + 1}`).trim() || `Question ${qi + 1}`;
        const qType = normalizeQuestionType(rawQ.type);
        const qId =
          typeof rawQ.id === 'string' && rawQ.id.trim()
            ? rawQ.id.trim()
            : slugId(`${exId}_q`, qi + 1, qNum);
        const rawStmt = formatBookStyleWriting(String(rawQ.statement ?? '').trim());
        const rawParts = Array.isArray(rawQ.parts) ? rawQ.parts : [];
        let parts: ReaderQuestionPart[] = [];
        for (let pi = 0; pi < rawParts.length; pi++) {
          const rp = rawParts[pi] as Record<string, unknown> | null;
          if (!rp || typeof rp !== 'object') continue;
          const pText = formatBookStyleWriting(String(rp.text ?? '').trim());
          if (!pText) continue;
          const pLabel = normalizePartLabel(rp.label, pi);
          const pUnclear = Boolean(rp.unclear) || isLikelyUnclearLine(pText);
          const pSteps = sanitizeSteps(rp.steps);
          parts.push({
            id:
              typeof rp.id === 'string' && rp.id.trim()
                ? rp.id.trim()
                : slugId(`${qId}_p`, pi + 1, pLabel),
            label: pLabel,
            text:
              pUnclear && !/\[text unclear/i.test(pText)
                ? `${pText} ${UNCLEAR_TEXT_MARKER}`
                : pText,
            ...(typeof rp.answer === 'string' && rp.answer.trim()
              ? { answer: formatBookStyleWriting(rp.answer.trim()) }
              : {}),
            ...(pSteps ? { steps: pSteps } : {}),
            ...(pUnclear ? { unclear: true } : {}),
          });
        }

        let statement = rawStmt;
        if (parts.length === 0 && qType !== 'mcq' && rawStmt) {
          const split = splitQuestionIntoParts(rawStmt, qId);
          if (split.parts.length >= 2) {
            statement = split.statement;
            parts = split.parts;
          }
        }

        const options = Array.isArray(rawQ.options)
          ? rawQ.options
              .map((o) => formatBookStyleWriting(String(o ?? '').trim()))
              .filter(Boolean)
          : undefined;

        const qUnclear =
          Boolean(rawQ.unclear) ||
          isLikelyUnclearLine(statement) ||
          parts.some((p) => Boolean(p.unclear));

        if (!statement && parts.length === 0 && (!options || options.length === 0)) continue;

        const qSteps = sanitizeSteps(rawQ.steps);
        questions.push({
          id: qId,
          number: qNum,
          type: qType,
          statement:
            qUnclear && statement && !/\[text unclear/i.test(statement) && !parts.some((p) => p.unclear)
              ? `${statement} ${UNCLEAR_TEXT_MARKER}`
              : statement,
          parts,
          ...(options && options.length > 0 ? { options } : {}),
          ...(typeof rawQ.answer === 'string' && rawQ.answer.trim()
            ? { answer: formatBookStyleWriting(rawQ.answer.trim()) }
            : {}),
          ...(qSteps ? { steps: qSteps } : {}),
          ...(Number.isFinite(Number(rawQ.pageRef)) && Number(rawQ.pageRef) > 0
            ? { pageRef: Math.floor(Number(rawQ.pageRef)) }
            : {}),
          ...(typeof rawQ.diagramNote === 'string' && rawQ.diagramNote.trim()
            ? { diagramNote: rawQ.diagramNote.trim() }
            : {}),
          ...(qUnclear ? { unclear: true } : {}),
        });
      }

      if (questions.length > 0) {
        exercises.push({
          id: exId,
          title: exTitle,
          number: exNum,
          ...(Number.isFinite(Number(rawEx.pageRef)) && Number(rawEx.pageRef) > 0
            ? { pageRef: Math.floor(Number(rawEx.pageRef)) }
            : {}),
          questions,
        });
      }
    }

    if (examples.length > 0 || exercises.length > 0) {
      result.push({
        id: chId,
        chapterNumber: chNum,
        title: chTitle,
        ...(typeof rawCh.pageRange === 'string' && rawCh.pageRange.trim()
          ? { pageRange: rawCh.pageRange.trim() }
          : {}),
        examples,
        exercises,
      });
    }
  }

  return result;
}

/**
 * Merges multiple partial chapter extractions (from multi-chunk PDFs or multiple photos)
 * into one clean, deduplicated chapter-wise book preserving original order and unique IDs.
 */
export function mergeReaderChapters(batches: ReaderChapter[][]): ReaderChapter[] {
  const byKey = new Map<string, ReaderChapter>();
  const orderedKeys: string[] = [];

  for (const rawBatch of batches) {
    const batch = normalizeReaderChapters(rawBatch);
    for (const ch of batch) {
      const chNum = normalizeDigits(String(ch.chapterNumber || '1').trim()) || '1';
      const key = `ch_${chNum}`;
      let target = byKey.get(key);
      if (!target) {
        target = {
          id: slugId('ch', orderedKeys.length + 1, chNum),
          chapterNumber: chNum,
          title: ch.title?.trim() || `Chapter ${chNum}`,
          ...(ch.pageRange ? { pageRange: ch.pageRange } : {}),
          examples: [],
          exercises: [],
        };
        byKey.set(key, target);
        orderedKeys.push(key);
      } else if (
        (!target.title || /^Chapter\s+\d+$/i.test(target.title)) &&
        ch.title &&
        !/^Chapter\s+\d+$/i.test(ch.title)
      ) {
        target.title = ch.title.trim();
      }

      // Deduplicate examples by label + statement prefix
      for (const eg of ch.examples || []) {
        const sig = `${eg.label.toLowerCase()}::${eg.statement.toLowerCase().slice(0, 60)}`;
        const dup = target.examples.some(
          (x) => `${x.label.toLowerCase()}::${x.statement.toLowerCase().slice(0, 60)}` === sig,
        );
        if (!dup) {
          target.examples.push({
            ...eg,
            id: slugId(`${target.id}_eg`, target.examples.length + 1, eg.label),
          });
        }
      }

      // Merge exercises by normalized title/number
      for (const ex of ch.exercises || []) {
        const exKey = ex.title.trim().toLowerCase().replace(/\s+/g, ' ');
        let targetEx = target.exercises.find(
          (x) => x.title.trim().toLowerCase().replace(/\s+/g, ' ') === exKey,
        );
        if (!targetEx) {
          targetEx = {
            id: slugId(`${target.id}_ex`, target.exercises.length + 1, ex.number || ex.title),
            title: ex.title.trim(),
            number: ex.number || String(target.exercises.length + 1),
            ...(ex.pageRef ? { pageRef: ex.pageRef } : {}),
            questions: [],
          };
          target.exercises.push(targetEx);
        }
        for (const q of ex.questions || []) {
          const safeParts = Array.isArray(q.parts) ? q.parts : [];
          const qSig = `${normalizeQuestionNumberKey(q.number)}::${q.statement.toLowerCase().slice(0, 60)}::${safeParts.map((p) => p.label).join(',')}`;
          const dup = targetEx.questions.some(
            (x) =>
              `${normalizeQuestionNumberKey(x.number)}::${x.statement.toLowerCase().slice(0, 60)}::${(x.parts || []).map((p) => p.label).join(',')}` ===
              qSig,
          );
          if (!dup) {
            const newQId = slugId(`${targetEx.id}_q`, targetEx.questions.length + 1, q.number);
            targetEx.questions.push({
              ...q,
              id: newQId,
              parts: safeParts.map((p, pi) => ({
                ...p,
                id: slugId(`${newQId}_p`, pi + 1, p.label),
              })),
            });
          }
        }
      }
    }
  }

  return orderedKeys.map((k) => byKey.get(k)!);
}

/**
 * Counts totals across an extracted book.
 */
export function getReaderBookStats(book: ExtractedReaderBook): {
  totalChapters: number;
  totalExamples: number;
  totalExercises: number;
  totalQuestions: number;
  totalParts: number;
  unclearCount: number;
} {
  let totalExamples = 0;
  let totalExercises = 0;
  let totalQuestions = 0;
  let totalParts = 0;
  let unclearCount = 0;

  for (const ch of book.chapters) {
    totalExamples += ch.examples.length;
    totalExercises += ch.exercises.length;
    for (const eg of ch.examples) {
      if (eg.unclear || /\[text unclear/i.test(eg.statement)) unclearCount++;
    }
    for (const ex of ch.exercises) {
      totalQuestions += ex.questions.length;
      for (const q of ex.questions) {
        totalParts += q.parts.length;
        if (q.unclear || /\[text unclear/i.test(q.statement)) unclearCount++;
        for (const p of q.parts) {
          if (p.unclear || /\[text unclear/i.test(p.text)) unclearCount++;
        }
      }
    }
  }

  return {
    totalChapters: book.chapters.length,
    totalExamples,
    totalExercises,
    totalQuestions,
    totalParts,
    unclearCount,
  };
}

/**
 * Exact Section 9 plain-text format for viewing and downloading extracted content.
 */
export function formatReaderBookAsText(book: ExtractedReaderBook): string {
  const lines: string[] = [
    'BOOK INFORMATION',
    `Class: Class ${book.classLevel}`,
    `Subject: ${book.subject}`,
    `Book Name: ${book.bookName}`,
    `Total Chapters: ${book.chapters.length}`,
    '',
  ];

  for (const ch of book.chapters) {
    lines.push(`CHAPTER ${ch.chapterNumber}: ${ch.title}`);
    lines.push('');

    if (ch.examples.length > 0) {
      lines.push('Solved Examples:');
      for (const eg of ch.examples) {
        const ref = eg.pageRef ? ` [p. ${eg.pageRef}]` : '';
        lines.push(`${eg.label}${ref}: ${eg.statement}`);
        if (eg.solution) lines.push(`Solution: ${eg.solution}`);
        if (eg.answer) lines.push(`Answer: ${eg.answer}`);
        if (eg.diagramNote) lines.push(`[Diagram: ${eg.diagramNote}]`);
        lines.push('');
      }
    }

    if (ch.exercises.length > 0) {
      lines.push('Exercises:');
      for (const ex of ch.exercises) {
        const ref = ex.pageRef ? ` [p. ${ex.pageRef}]` : '';
        lines.push(`${ex.title}${ref}`);
        for (const q of ex.questions) {
          const qRef = q.pageRef ? ` [p. ${q.pageRef}]` : '';
          lines.push(`${q.number}${qRef}: ${q.statement}`);
          if (q.options && q.options.length > 0) {
            for (const opt of q.options) lines.push(`  ${opt}`);
          }
          for (const part of q.parts) {
            lines.push(`  ${part.label} ${part.text}`);
            if (part.steps && part.steps.length > 0) {
              part.steps.forEach((st, si) => {
                const eq = [st.lhs, st.op, st.rhs].filter(Boolean).join(' ');
                const noteText = [st.note, st.noteUr && st.noteUr !== st.note ? st.noteUr : ''].filter(Boolean).join(' | ');
                lines.push(`    Step ${si + 1}: ${eq}${noteText ? `  (${noteText})` : ''}`);
              });
            }
            if (part.answer) lines.push(`    Answer: ${part.answer}`);
          }
          if (q.steps && q.steps.length > 0) {
            lines.push('  Solution:');
            q.steps.forEach((st, si) => {
              const eq = [st.lhs, st.op, st.rhs].filter(Boolean).join(' ');
              const noteText = [st.note, st.noteUr && st.noteUr !== st.note ? st.noteUr : ''].filter(Boolean).join(' | ');
              lines.push(`    Step ${si + 1}: ${eq}${noteText ? `  (${noteText})` : ''}`);
            });
          }
          if (q.diagramNote) lines.push(`  [Diagram: ${q.diagramNote}]`);
          if (q.answer) lines.push(`  Answer: ${q.answer}`);
        }
        lines.push('');
      }
    }
  }

  return lines.join('\n').trim();
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates clean MS Word–compatible HTML (.doc) preserving chapter organization,
 * solved examples, exercises, question numbering, sub-parts, math symbols, and Urdu RTL.
 */
export function buildReaderWordHtml(book: ExtractedReaderBook): string {
  const parts: string[] = [
    '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">',
    '<head><meta charset="utf-8"><title>' + escapeHtml(book.bookName) + '</title>',
    '<style>',
    'body { font-family: Calibri, "Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", Arial, sans-serif; color: #0f172a; line-height: 1.5; }',
    '[dir="rtl"] { font-family: "Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", "Nafees Nastaleeq", "Alvi Nastaleeq", serif; line-height: 2.25; text-align: right; }',
    'h1 { color: #185abd; font-size: 20pt; margin-bottom: 4pt; }',
    'h2 { color: #0f4799; font-size: 14pt; border-bottom: 2px solid #185abd; padding-bottom: 3pt; margin-top: 18pt; }',
    'h3 { color: #1e293b; font-size: 12pt; margin-top: 12pt; margin-bottom: 4pt; }',
    'table.info { border-collapse: collapse; width: 100%; margin-bottom: 14pt; }',
    'table.info td { border: 1px solid #cbd5e1; padding: 6pt 8pt; font-size: 10.5pt; }',
    'table.info td.lbl { background: #eff6ff; font-weight: bold; width: 140pt; color: #0f4799; }',
    '.item { border: 1px solid #e2e8f0; background: #faf9f8; padding: 8pt 10pt; margin-bottom: 8pt; }',
    '.part { margin-left: 16pt; margin-top: 2pt; }',
    '.meta { color: #64748b; font-size: 9pt; }',
    '.unclear { color: #92400e; background: #fef3c7; padding: 1pt 4pt; }',
    '</style></head><body>',
    '<h1>BOOK INFORMATION</h1>',
    '<table class="info">',
    `<tr><td class="lbl">Class</td><td>Class ${book.classLevel}</td></tr>`,
    `<tr><td class="lbl">Subject</td><td>${escapeHtml(book.subject)}</td></tr>`,
    `<tr><td class="lbl">Book Name</td><td>${escapeHtml(book.bookName)}</td></tr>`,
    `<tr><td class="lbl">Total Chapters</td><td>${book.chapters.length}</td></tr>`,
    '</table>',
  ];

  for (const ch of book.chapters) {
    const chDir = containsUrduText(ch.title) ? ' dir="rtl"' : '';
    parts.push(`<h2${chDir}>CHAPTER ${escapeHtml(ch.chapterNumber)}: ${escapeHtml(ch.title)}</h2>`);

    if (ch.examples.length > 0) {
      parts.push('<h3>Solved Examples</h3>');
      for (const eg of ch.examples) {
        const dir = containsUrduText(eg.statement) ? ' dir="rtl"' : '';
        parts.push(`<div class="item"${dir}>`);
        parts.push(`<strong>${escapeHtml(eg.label)}</strong>${eg.pageRef ? ` <span class="meta">(p. ${eg.pageRef})</span>` : ''}: ${escapeHtml(eg.statement)}`);
        if (eg.solution) parts.push(`<div><em>Solution:</em> ${escapeHtml(eg.solution).replace(/\n/g, '<br/>')}</div>`);
        if (eg.answer) parts.push(`<div style="color:#14532d;font-weight:700;"><strong>Answer:</strong> ${escapeHtml(eg.answer)}</div>`);
        if (eg.diagramNote) parts.push(`<div class="meta">[Diagram: ${escapeHtml(eg.diagramNote)}]</div>`);
        parts.push('</div>');
      }
    }

    if (ch.exercises.length > 0) {
      parts.push('<h3>Exercises</h3>');
      for (const ex of ch.exercises) {
        parts.push(`<h3>${escapeHtml(ex.title)}${ex.pageRef ? ` <span class="meta">(p. ${ex.pageRef})</span>` : ''}</h3>`);
        for (const q of ex.questions) {
          const dir = containsUrduText(q.statement) ? ' dir="rtl"' : '';
          parts.push(`<div class="item"${dir}>`);
          parts.push(`<strong>${escapeHtml(q.number)}</strong>${q.pageRef ? ` <span class="meta">(p. ${q.pageRef})</span>` : ''}: ${escapeHtml(q.statement)}`);
          if (q.options && q.options.length > 0) {
            for (const opt of q.options) {
              parts.push(`<div class="part">${escapeHtml(opt)}</div>`);
            }
          }
          for (const part of q.parts) {
            parts.push(`<div class="part"><strong>${escapeHtml(part.label)}</strong> ${escapeHtml(part.text)}</div>`);
            if (part.steps && part.steps.length > 0) {
              for (const st of part.steps) {
                const eq = [st.lhs, st.op, st.rhs].filter(Boolean).join(' ');
                parts.push(`<div class="part" style="margin-left:28pt;color:#334155;">${escapeHtml(eq)}${st.note ? ` <em>(${escapeHtml(st.note)})</em>` : ''}${st.noteUr && st.noteUr !== st.note ? `<div dir="rtl" lang="ur" style="color:#334155;">${escapeHtml(st.noteUr)}</div>` : ''}</div>`);
              }
            }
            if (part.answer) {
              parts.push(`<div class="part" style="margin-left:28pt;color:#14532d;"><strong>Answer:</strong> ${escapeHtml(part.answer)}</div>`);
            }
          }
          if (q.steps && q.steps.length > 0) {
            parts.push('<div class="part"><em>Solution:</em></div>');
            for (const st of q.steps) {
              const eq = [st.lhs, st.op, st.rhs].filter(Boolean).join(' ');
              parts.push(`<div class="part" style="margin-left:24pt;color:#334155;">${escapeHtml(eq)}${st.note ? ` <em>(${escapeHtml(st.note)})</em>` : ''}${st.noteUr && st.noteUr !== st.note ? `<div dir="rtl" lang="ur" style="color:#334155;">${escapeHtml(st.noteUr)}</div>` : ''}</div>`);
            }
          }
          if (q.diagramNote) parts.push(`<div class="meta">[Diagram: ${escapeHtml(q.diagramNote)}]</div>`);
          if (q.answer) parts.push(`<div style="color:#14532d;font-weight:700;"><strong>Answer:</strong> ${escapeHtml(q.answer)}</div>`);
          parts.push('</div>');
        }
      }
    }
  }

  parts.push('</body></html>');
  return parts.join('\n');
}

export function readerQuestionToBoardSolution(
  q: ReaderQuestion,
  chapter: ReaderChapter,
  exerciseTitle: string,
  classLevel: number,
  selectedPart?: ReaderQuestionPart,
): MathSolution {
  if (selectedPart) {
    const normalizedLabel = normalizeQuestionPartLabel(`${q.number} ${selectedPart.label}`);
    const cleanStem = (q.statement || '').trim();
    const cleanPart = (selectedPart.text || '').trim();
    const rawPrompt = cleanStem
      ? `${cleanStem.replace(/:\s*$/, '')}: ${cleanPart}`
      : cleanPart;
    const prompt = stripLeadingQuestionPartPrefix(normalizedLabel, rawPrompt);
    const existingSteps =
      Array.isArray(selectedPart.steps) && selectedPart.steps.length > 0
        ? selectedPart.steps
        : [];
    return ensureBilingualSolution({
      exercise: exerciseTitle,
      questionNumber: normalizedLabel,
      topic: `Chapter ${chapter.chapterNumber}: ${chapter.title} (Class ${classLevel})`,
      question: prompt,
      steps: existingSteps,
      answer: selectedPart.answer || '',
    });
  }
  const lines = [q.statement];
  if (q.options && q.options.length > 0) {
    lines.push(...q.options);
  }
  if (q.parts.length > 0) {
    lines.push(...q.parts.map((p) => `${p.label} ${p.text}`));
  }
  const existingSteps =
    Array.isArray(q.steps) && q.steps.length > 0
      ? q.steps
      : q.answer
        ? [{ lhs: 'Answer', op: '→', rhs: q.answer, note: 'From extracted book', noteUr: 'کتاب سے لیا گیا جواب' }]
        : [];
  const normalizedLabel = normalizeQuestionPartLabel(q.number);
  return ensureBilingualSolution({
    exercise: exerciseTitle,
    questionNumber: normalizedLabel,
    topic: `Chapter ${chapter.chapterNumber}: ${chapter.title} (Class ${classLevel})`,
    question: lines.filter(Boolean).join('\n'),
    steps: existingSteps,
    answer: q.answer || '',
  });
}

/**
 * Expands a textbook question into separate board questions when it has sub-parts
 * (a), (b), (c), etc., so each part is displayed and solved independently step by step.
 * MCQs and questions without sub-parts remain a single board question.
 */
export function expandReaderQuestionToBoardSolutions(
  q: ReaderQuestion,
  chapter: ReaderChapter,
  exerciseTitle: string,
  classLevel: number,
): MathSolution[] {
  if (Array.isArray(q.parts) && q.parts.length > 0) {
    return q.parts.map((part) =>
      readerQuestionToBoardSolution(q, chapter, exerciseTitle, classLevel, part),
    );
  }
  return [readerQuestionToBoardSolution(q, chapter, exerciseTitle, classLevel)];
}

/**
 * Expands an entire saved Reader / My Documents book into board-ready MathSolution items
 * (all chapters, exercises, questions, and sub-parts in order; falls back to examples if no exercises exist).
 */
export function expandExtractedBookToBoardSolutions(book: ExtractedReaderBook): MathSolution[] {
  const out: MathSolution[] = [];
  for (const ch of book.chapters || []) {
    for (const ex of ch.exercises || []) {
      for (const q of ex.questions || []) {
        out.push(...expandReaderQuestionToBoardSolutions(q, ch, ex.title, book.classLevel));
      }
    }
  }
  if (out.length === 0) {
    for (const ch of book.chapters || []) {
      for (const eg of ch.examples || []) {
        out.push(ensureBilingualSolution(readerExampleToBoardSolution(eg, ch, book.classLevel)));
      }
    }
  }
  return out;
}

export function readerExampleToBoardSolution(
  eg: ReaderExample,
  chapter: ReaderChapter,
  classLevel: number,
): MathSolution {
  const solLines = eg.solution
    ? eg.solution.split('\n').map((l) => l.trim()).filter(Boolean)
    : [];
  return {
    exercise: `Chapter ${chapter.chapterNumber} · Solved Examples`,
    questionNumber: eg.label,
    topic: `Chapter ${chapter.chapterNumber}: ${chapter.title} (Class ${classLevel})`,
    question: eg.statement,
    steps: solLines.map((line, i) => ({
      lhs: `Step ${i + 1}`,
      op: '→',
      rhs: line,
      note: 'From textbook example',
    })),
    answer: eg.answer || '',
  };
}

/**
 * Counts total extracted question items (counting sub-parts individually when present).
 */
export function countReaderQuestionItems(chapters: ReaderChapter[]): number {
  let total = 0;
  for (const ch of chapters) {
    for (const ex of ch.exercises || []) {
      for (const q of ex.questions || []) {
        total += q.parts && q.parts.length > 0 ? q.parts.length : 1;
      }
    }
  }
  return total;
}

export interface ReaderSolveTargetUpdate {
  chapterId: string;
  exerciseId: string;
  questionId: string;
  partId?: string;
  steps: SolutionStep[];
  answer: string;
}

/**
 * Immutably writes solved step-by-step solutions back into an ExtractedReaderBook
 * so both Book Style View, exports, and Whiteboard open them immediately.
 */
export function applySolvedStepsToBook(
  book: ExtractedReaderBook,
  updates: ReaderSolveTargetUpdate[],
): ExtractedReaderBook {
  if (!updates.length) return book;
  const byQuestion = new Map<string, ReaderSolveTargetUpdate>();
  const byPart = new Map<string, ReaderSolveTargetUpdate>();
  for (const u of updates) {
    if (u.partId) {
      byPart.set(`${u.chapterId}::${u.exerciseId}::${u.questionId}::${u.partId}`, u);
    } else {
      byQuestion.set(`${u.chapterId}::${u.exerciseId}::${u.questionId}`, u);
    }
  }
  return {
    ...book,
    chapters: book.chapters.map((ch) => ({
      ...ch,
      exercises: ch.exercises.map((ex) => ({
        ...ex,
        questions: ex.questions.map((q) => {
          const qKey = `${ch.id}::${ex.id}::${q.id}`;
          const qUpdate = byQuestion.get(qKey);
          const nextParts = q.parts.map((p) => {
            const pUpdate = byPart.get(`${qKey}::${p.id}`);
            if (!pUpdate) return p;
            return {
              ...p,
              steps: pUpdate.steps,
              answer: pUpdate.answer,
            };
          });
          if (!qUpdate && nextParts.every((p, idx) => p === q.parts[idx])) return q;
          return {
            ...q,
            parts: nextParts,
            ...(qUpdate ? { steps: qUpdate.steps, answer: qUpdate.answer } : {}),
          };
        }),
      })),
    })),
  };
}
