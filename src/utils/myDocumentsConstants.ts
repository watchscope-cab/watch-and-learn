import type {
  BookQuestionType,
  ExtractedReaderBook,
  ReaderChapter,
  ReaderExample,
  ReaderExercise,
  ReaderQuestion,
  ReaderQuestionPart,
} from '../types/bookReader.ts';
import type { SolutionStep } from '../types/math.ts';
import { formatBookStyleWriting } from './bookStyleFormat.ts';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const MY_DOC_MAX_DOCS = 30;
export const MY_DOC_MAX_CHAPTERS = 60;
export const MY_DOC_MAX_EXAMPLES_PER_CHAPTER = 40;
export const MY_DOC_MAX_EXERCISES_PER_CHAPTER = 40;
export const MY_DOC_MAX_QUESTIONS_PER_EXERCISE = 80;
export const MY_DOC_MAX_PARTS_PER_QUESTION = 24;
export const MY_DOC_MAX_OPTIONS_PER_QUESTION = 12;
export const MY_DOC_MAX_STEPS_PER_ITEM = 30;
export const MY_DOC_MAX_SOURCE_FILES = 30;
export const MY_DOC_MAX_WARNINGS = 20;

export const MY_DOC_NAME_MAX = 200;
export const MY_DOC_SUBJECT_MAX = 100;
export const MY_DOC_CURRICULUM_MAX = 120;
export const MY_DOC_CHAPTER_TITLE_MAX = 240;
export const MY_DOC_CHAPTER_NUM_MAX = 40;
export const MY_DOC_PAGE_RANGE_MAX = 60;
export const MY_DOC_EXTRACTED_AT_MAX = 64;
export const MY_DOC_TEXT_MAX = 2800;
export const MY_DOC_SOLUTION_MAX = 4000;
export const MY_DOC_ANSWER_MAX = 500;
export const MY_DOC_STEP_MAX = 500;
export const MY_DOC_WARNING_MAX = 400;
export const MY_DOC_FILE_MAX = 200;

const VALID_Q_TYPES = new Set<BookQuestionType>([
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

export interface SanitizedMyDocumentFields {
  uid: string;
  docId: string;
  bookName: string;
  subject: string;
  classLevel: number;
  curriculum: string;
  pageCount: number;
  sourceFiles: string[];
  usedAi: boolean;
  usedOcr: boolean;
  extractedAt: string;
  warnings: string[];
  chapterCount: number;
  exampleCount: number;
  exerciseCount: number;
  questionCount: number;
}

export interface SanitizedMyDocumentChapterFields {
  uid: string;
  docId: string;
  chapterId: string;
  order: number;
  chapterNumber: string;
  title: string;
  pageRange: string;
  examples: ReaderExample[];
  exercises: ReaderExercise[];
}

export function sanitizeFirestoreDocId(raw: string, fallbackPrefix = 'doc'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 120);
  return cleaned || `${fallbackPrefix}_${Date.now()}`;
}

function clampInt(value: unknown, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, Math.floor(num)));
}

function bookText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return formatBookStyleWriting(value).slice(0, maxLen);
}

function sanitizeSteps(steps: unknown): SolutionStep[] | undefined {
  if (!Array.isArray(steps) || steps.length === 0) return undefined;
  const cleaned: SolutionStep[] = [];
  for (const s of steps.slice(0, MY_DOC_MAX_STEPS_PER_ITEM)) {
    if (!s || typeof s !== 'object') continue;
    const raw = s as Partial<SolutionStep>;
    cleaned.push({
      lhs: bookText(raw.lhs ?? '', MY_DOC_STEP_MAX),
      op: typeof raw.op === 'string' ? raw.op.trim().slice(0, 20) : '',
      rhs: bookText(raw.rhs ?? '', MY_DOC_STEP_MAX),
      note: bookText(raw.note ?? '', MY_DOC_STEP_MAX),
    });
  }
  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizeParts(parts: unknown, qId: string): ReaderQuestionPart[] {
  if (!Array.isArray(parts)) return [];
  const out: ReaderQuestionPart[] = [];
  for (let i = 0; i < Math.min(parts.length, MY_DOC_MAX_PARTS_PER_QUESTION); i++) {
    const raw = parts[i] as Partial<ReaderQuestionPart> | null;
    if (!raw || typeof raw !== 'object') continue;
    const text = bookText(raw.text ?? '', MY_DOC_TEXT_MAX);
    const answer = bookText(raw.answer ?? '', MY_DOC_ANSWER_MAX);
    const steps = sanitizeSteps(raw.steps);
    out.push({
      id: sanitizeFirestoreDocId(raw.id || `${qId}_p${i + 1}`, 'part'),
      label: bookText(raw.label || `(${i + 1})`, 32) || `(${i + 1})`,
      text,
      ...(answer ? { answer } : {}),
      ...(steps ? { steps } : {}),
      ...(raw.unclear ? { unclear: true } : {}),
    });
  }
  return out;
}

function sanitizeQuestion(raw: Partial<ReaderQuestion>, fallbackIdx: number, exId: string): ReaderQuestion {
  const id = sanitizeFirestoreDocId(raw.id || `${exId}_q${fallbackIdx + 1}`, 'q');
  const qType: BookQuestionType =
    raw.type && VALID_Q_TYPES.has(raw.type) ? raw.type : 'exercise';
  const options = Array.isArray(raw.options)
    ? raw.options
        .map((o) => bookText(o, 400))
        .filter(Boolean)
        .slice(0, MY_DOC_MAX_OPTIONS_PER_QUESTION)
    : undefined;
  const answer = bookText(raw.answer ?? '', MY_DOC_ANSWER_MAX);
  const steps = sanitizeSteps(raw.steps);
  const diagramNote = bookText(raw.diagramNote ?? '', 400);
  const pageRef =
    typeof raw.pageRef === 'number' && Number.isFinite(raw.pageRef) && raw.pageRef >= 1
      ? Math.floor(raw.pageRef)
      : undefined;

  return {
    id,
    number: bookText(raw.number || `Q${fallbackIdx + 1}`, 40) || `Q${fallbackIdx + 1}`,
    type: qType,
    statement: bookText(raw.statement ?? '', MY_DOC_TEXT_MAX),
    parts: sanitizeParts(raw.parts, id),
    ...(options && options.length > 0 ? { options } : {}),
    ...(answer ? { answer } : {}),
    ...(steps ? { steps } : {}),
    ...(pageRef !== undefined ? { pageRef } : {}),
    ...(diagramNote ? { diagramNote } : {}),
    ...(raw.unclear ? { unclear: true } : {}),
  };
}

function sanitizeExample(raw: Partial<ReaderExample>, fallbackIdx: number, chId: string): ReaderExample {
  const id = sanitizeFirestoreDocId(raw.id || `${chId}_eg${fallbackIdx + 1}`, 'eg');
  const solution = bookText(raw.solution ?? '', MY_DOC_SOLUTION_MAX);
  const answer = bookText(raw.answer ?? '', MY_DOC_ANSWER_MAX);
  const diagramNote = bookText(raw.diagramNote ?? '', 400);
  const pageRef =
    typeof raw.pageRef === 'number' && Number.isFinite(raw.pageRef) && raw.pageRef >= 1
      ? Math.floor(raw.pageRef)
      : undefined;

  return {
    id,
    label: bookText(raw.label || `Example ${fallbackIdx + 1}`, 60) || `Example ${fallbackIdx + 1}`,
    statement: bookText(raw.statement ?? '', MY_DOC_TEXT_MAX),
    ...(solution ? { solution } : {}),
    ...(answer ? { answer } : {}),
    ...(pageRef !== undefined ? { pageRef } : {}),
    ...(diagramNote ? { diagramNote } : {}),
    ...(raw.unclear ? { unclear: true } : {}),
  };
}

function sanitizeExercise(raw: Partial<ReaderExercise>, fallbackIdx: number, chId: string): ReaderExercise {
  const id = sanitizeFirestoreDocId(raw.id || `${chId}_ex${fallbackIdx + 1}`, 'ex');
  const pageRef =
    typeof raw.pageRef === 'number' && Number.isFinite(raw.pageRef) && raw.pageRef >= 1
      ? Math.floor(raw.pageRef)
      : undefined;
  const questions = Array.isArray(raw.questions)
    ? raw.questions
        .filter((q): q is ReaderQuestion => Boolean(q && typeof q === 'object'))
        .slice(0, MY_DOC_MAX_QUESTIONS_PER_EXERCISE)
        .map((q, qIdx) => sanitizeQuestion(q, qIdx, id))
    : [];

  return {
    id,
    title: bookText(raw.title || `Exercise ${fallbackIdx + 1}`, 160) || `Exercise ${fallbackIdx + 1}`,
    number: bookText(raw.number || String(fallbackIdx + 1), 40) || String(fallbackIdx + 1),
    ...(pageRef !== undefined ? { pageRef } : {}),
    questions,
  };
}

/**
 * Normalizes an entire extracted book so every heading, statement, part, option,
 * solution, step, and answer is written in crisp bookish style.
 */
export function formatExtractedBookAsBookish(book: ExtractedReaderBook): ExtractedReaderBook {
  const docId = sanitizeFirestoreDocId(book.id, 'doc');
  const chapters: ReaderChapter[] = (Array.isArray(book.chapters) ? book.chapters : [])
    .slice(0, MY_DOC_MAX_CHAPTERS)
    .map((ch, idx) => {
      const chId = sanitizeFirestoreDocId(ch.id || `ch_${idx + 1}`, 'ch');
      const chapterNumber = bookText(ch.chapterNumber || String(idx + 1), MY_DOC_CHAPTER_NUM_MAX) || String(idx + 1);
      const title = bookText(ch.title || `Chapter ${chapterNumber}`, MY_DOC_CHAPTER_TITLE_MAX) || `Chapter ${chapterNumber}`;
      const pageRange = bookText(ch.pageRange ?? '', MY_DOC_PAGE_RANGE_MAX);
      const examples = (Array.isArray(ch.examples) ? ch.examples : [])
        .slice(0, MY_DOC_MAX_EXAMPLES_PER_CHAPTER)
        .map((eg, egIdx) => sanitizeExample(eg, egIdx, chId));
      const exercises = (Array.isArray(ch.exercises) ? ch.exercises : [])
        .slice(0, MY_DOC_MAX_EXERCISES_PER_CHAPTER)
        .map((ex, exIdx) => sanitizeExercise(ex, exIdx, chId));
      return {
        id: chId,
        chapterNumber,
        title,
        ...(pageRange ? { pageRange } : {}),
        examples,
        exercises,
      };
    });

  return {
    ...book,
    id: docId,
    bookName: bookText(book.bookName || 'Untitled Document', MY_DOC_NAME_MAX) || 'Untitled Document',
    subject: bookText(book.subject || 'General', MY_DOC_SUBJECT_MAX),
    classLevel: clampInt(book.classLevel, 0, 12),
    curriculum: bookText(book.curriculum || '', MY_DOC_CURRICULUM_MAX),
    pageCount: clampInt(book.pageCount, 0, 2000),
    sourceFiles: (Array.isArray(book.sourceFiles) ? book.sourceFiles : [])
      .map((s) => String(s || '').trim().slice(0, MY_DOC_FILE_MAX))
      .filter(Boolean)
      .slice(0, MY_DOC_MAX_SOURCE_FILES),
    usedAi: Boolean(book.usedAi),
    usedOcr: Boolean(book.usedOcr),
    extractedAt: String(book.extractedAt || new Date().toISOString()).slice(0, MY_DOC_EXTRACTED_AT_MAX),
    warnings: (Array.isArray(book.warnings) ? book.warnings : [])
      .map((w) => bookText(w, MY_DOC_WARNING_MAX))
      .filter(Boolean)
      .slice(0, MY_DOC_MAX_WARNINGS),
    chapters,
  };
}

export function buildMyDocumentPayloads(
  uid: string,
  book: ExtractedReaderBook,
): {
  meta: SanitizedMyDocumentFields;
  chapters: SanitizedMyDocumentChapterFields[];
} {
  const formatted = formatExtractedBookAsBookish(book);
  const docId = sanitizeFirestoreDocId(formatted.id, 'doc');
  let exampleCount = 0;
  let exerciseCount = 0;
  let questionCount = 0;

  const chapters: SanitizedMyDocumentChapterFields[] = formatted.chapters.map((ch, idx) => {
    exampleCount += ch.examples.length;
    exerciseCount += ch.exercises.length;
    for (const ex of ch.exercises) {
      questionCount += ex.questions.length;
    }
    return {
      uid,
      docId,
      chapterId: sanitizeFirestoreDocId(ch.id || `ch_${idx + 1}`, 'ch'),
      order: idx,
      chapterNumber: ch.chapterNumber,
      title: ch.title,
      pageRange: ch.pageRange || '',
      examples: ch.examples,
      exercises: ch.exercises,
    };
  });

  const meta: SanitizedMyDocumentFields = {
    uid,
    docId,
    bookName: formatted.bookName,
    subject: formatted.subject,
    classLevel: formatted.classLevel,
    curriculum: formatted.curriculum,
    pageCount: formatted.pageCount,
    sourceFiles: formatted.sourceFiles,
    usedAi: formatted.usedAi,
    usedOcr: formatted.usedOcr,
    extractedAt: formatted.extractedAt,
    warnings: formatted.warnings,
    chapterCount: chapters.length,
    exampleCount: clampInt(exampleCount, 0, 1000),
    exerciseCount: clampInt(exerciseCount, 0, 500),
    questionCount: clampInt(questionCount, 0, 5000),
  };

  return { meta, chapters };
}
