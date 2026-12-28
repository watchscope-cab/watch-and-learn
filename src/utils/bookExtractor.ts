import type {
  BookChapterGroup,
  BookExampleItem,
  BookExerciseItem,
  BookQuestionItem,
  BookQuestionPart,
  ExtractedBookRecord,
  MathSolution,
} from '../types/math';
import { detectExerciseHeading } from './exerciseHelpers.ts';
import { solveSingleMathLocally } from './localMathSolver.ts';
import { groupPdfTextItemsIntoLines, type PositionedPdfTextItem } from './offlinePdf.ts';
import { cleanOfflineOcrText, recognizeImageTextOffline } from './offlineOcr.ts';

export const PAGE_MARKER_PREFIX = '[[PAGE:';
const PAGE_MARKER_RE = /^\[\[PAGE:(\d+)\]\]$/;

const CHAPTER_HEADING_RE =
  /^(?:chapter|unit)\s+([0-9]+|[IVX]{1,5})(?:\s*[:.\-–—]\s*(.+))?$/i;

const EXAMPLE_HEADING_RE =
  /^(?:solved\s+|worked\s+)?(example|illustration|sample\s+problem)(?:\s+([0-9]+(?:\.[0-9]+)*|[A-Z]))?(?:\s*[:.\-–—]\s*(.*))?$/i;

const QUESTION_START_RE =
  /^(?:Q\.?\s*(\d+)[.)\s:]?|(\d+)[.)]\s+|\((\d+)\)\s+)(.+)$/i;

const ANSWER_PREFIX_RE = /^(?:ans(?:wer)?|soln?\s*ans)\s*[:.\-–—]\s*(.+)$/i;
const SOLUTION_PREFIX_RE = /^(?:sol(?:ution)?|step\s+1|proof)\s*[:.\-–—]\s*(.*)$/i;

const MATH_KEYWORDS = [
  'addition',
  'subtract',
  'multiply',
  'divide',
  'fraction',
  'decimal',
  'percent',
  'percentage',
  'ratio',
  'proportion',
  'profit',
  'loss',
  'interest',
  'discount',
  'integer',
  'rational',
  'factor',
  'multiple',
  'hcf',
  'lcm',
  'prime',
  'square',
  'cube',
  'root',
  'power',
  'exponent',
  'algebra',
  'polynomial',
  'equation',
  'linear',
  'quadratic',
  'inequality',
  'matrix',
  'matrices',
  'determinant',
  'sequence',
  'series',
  'set',
  'function',
  'relation',
  'triangle',
  'circle',
  'angle',
  'line',
  'parallel',
  'rectangle',
  'quadrilateral',
  'polygon',
  'perimeter',
  'area',
  'volume',
  'surface',
  'cylinder',
  'cone',
  'sphere',
  'cube',
  'cuboid',
  'coordinate',
  'slope',
  'distance',
  'trigonometry',
  'sin',
  'cos',
  'tan',
  'sec',
  'cosec',
  'cot',
  'limit',
  'derivative',
  'differentiate',
  'integral',
  'integrate',
  'vector',
  'probability',
  'mean',
  'median',
  'mode',
  'statistics',
  'variance',
  'deviation',
];

function slugId(prefix: string, index: number, seed = ''): string {
  const cleanSeed = seed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  return cleanSeed ? `${prefix}_${index}_${cleanSeed}` : `${prefix}_${index}`;
}

export function detectChapterHeading(rawLine: string): string | null {
  const line = String(rawLine || '')
    .trim()
    .replace(/^#+\s*/, '')
    .replace(/\s+/g, ' ');
  if (!line || line.length > 90) return null;
  if (/[=+×÷*/^√<>≤≥]/.test(line)) return null;
  const m = line.match(CHAPTER_HEADING_RE);
  if (!m) return null;
  const num = m[1].toUpperCase();
  const title = (m[2] || '').trim();
  return title ? `Chapter ${num}: ${title}` : `Chapter ${num}`;
}

export function parseChapterTitle(rawChapter: string): {
  chapterLabel: string;
  chapterName: string;
  fullTitle: string;
} {
  const clean = String(rawChapter || 'Chapter 1').trim().replace(/\s+/g, ' ');
  const m = clean.match(/^(?:chapter|unit)\s+([0-9]+|[IVX]{1,5})(?:\s*[:.\-–—]\s*(.+))?$/i);
  if (!m) {
    return {
      chapterLabel: 'Chapter',
      chapterName: clean,
      fullTitle: clean,
    };
  }
  const num = m[1].toUpperCase();
  const name = (m[2] || '').trim();
  const label = `Chapter ${num}`;
  return {
    chapterLabel: label,
    chapterName: name || label,
    fullTitle: name ? `${label}: ${name}` : label,
  };
}

export function formatExerciseNumberLabel(rawExercise: string): string {
  const clean = String(rawExercise || '').trim().replace(/\s+/g, ' ');
  if (!clean) return 'Exercise';
  const match = clean.match(/(?:review\s+)?(?:exercise|ex\.?)\s*([0-9]+(?:\.[0-9]+)*|[A-Z])?/i);
  if (!match) return clean;
  const isReview = /^review/i.test(match[0]);
  const num = (match[1] || '').trim();
  if (isReview) return num ? `Review Exercise ${num}` : 'Review Exercise';
  return num ? `Exercise ${num}` : clean;
}

const SUB_PART_MARKER_RE =
  /(?:^|[\s:;,\n])(\((?:x|ix|viii|vii|vi|v|iv|iii|ii|i|[a-h])\)|(?:x|ix|viii|vii|vi|v|iv|iii|ii|i|[a-h])\))\s+/gi;

/**
 * Splits a question body into its instruction stem and individual sub-parts
 * such as (a), (b), (c) or (i), (ii), (iii), or a), b), c).
 */
export function parseQuestionParts(
  rawText: string,
  qIdPrefix = 'q',
): { stem: string; parts: BookQuestionPart[] } {
  const text = String(rawText || '').trim();
  if (!text) return { stem: '', parts: [] };

  const matches: Array<{ index: number; markerStart: number; markerEnd: number; label: string }> = [];
  SUB_PART_MARKER_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = SUB_PART_MARKER_RE.exec(text)) !== null) {
    const full = m[0];
    const token = m[1];
    const tokenOffset = full.indexOf(token);
    const markerStart = m.index + tokenOffset;
    const markerEnd = m.index + full.length;
    const normalizedLabel = token.startsWith('(') ? token.toLowerCase() : `(${token.replace(/\)$/, '').toLowerCase()})`;
    matches.push({
      index: m.index,
      markerStart,
      markerEnd,
      label: normalizedLabel,
    });
  }

  // Require at least 2 parts (or a single leading (i)/(ii) style part with clear text)
  const hasGenuineSequence = matches.length >= 2;
  const hasSingleLeadingRoman =
    matches.length === 1 && /^\((?:i|ii)\)$/i.test(matches[0].label) && matches[0].markerStart <= 80;

  if (!hasGenuineSequence && !hasSingleLeadingRoman) {
    return { stem: text, parts: [] };
  }

  const first = matches[0];
  const stem = text.slice(0, first.markerStart).trim().replace(/[:;,\s]+$/, ':');
  const cleanStem = stem === ':' ? '' : stem;

  const parts: BookQuestionPart[] = [];
  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].markerStart : text.length;
    const body = text.slice(cur.markerEnd, nextStart).trim().replace(/\s+/g, ' ');
    if (!body) continue;
    parts.push({
      id: slugId(`${qIdPrefix}_p`, i + 1, cur.label),
      partLabel: cur.label,
      text: body.slice(0, 500),
    });
  }

  if (parts.length < 2 && !hasSingleLeadingRoman) {
    return { stem: text, parts: [] };
  }

  return {
    stem: cleanStem || text.slice(0, first.markerStart).trim(),
    parts: parts.slice(0, 40),
  };
}

function detectExampleHeading(
  rawLine: string,
): { label: string; numberToken: string; inlineBody: string } | null {
  const line = String(rawLine || '')
    .trim()
    .replace(/^#+\s*/, '')
    .replace(/^\*+(.+?)\*+$/, '$1')
    .replace(/\s+/g, ' ');
  if (!line || line.length > 220) return null;

  const m = line.match(EXAMPLE_HEADING_RE);
  if (!m) return null;

  const kindRaw = m[1].toLowerCase();
  const kind =
    kindRaw === 'illustration'
      ? 'Illustration'
      : kindRaw === 'sample problem'
        ? 'Sample Problem'
        : 'Example';
  const numToken = (m[2] || '').trim();
  const inlineBody = (m[3] || '').trim();

  // Reject prose sentences like "Examples show how to add"
  if (!numToken && !/^:\s*/.test(line.slice(kindRaw.length)) && inlineBody.length > 0) {
    if (!/[:.\-–—]/.test(line)) return null;
  }

  return {
    label: numToken ? `${kind} ${numToken}` : kind,
    numberToken: numToken,
    inlineBody,
  };
}

function extractExercisePrefixToken(exerciseLabel: string): string | null {
  const m = exerciseLabel.match(/(\d+(?:\.\d+)+|\d+)/);
  return m ? m[1] : null;
}

function extractKeywords(text: string): Set<string> {
  const lower = text.toLowerCase();
  const found = new Set<string>();
  for (const kw of MATH_KEYWORDS) {
    if (lower.includes(kw)) found.add(kw);
  }
  return found;
}

function countKeywordOverlap(a: Set<string>, b: Set<string>): number {
  let score = 0;
  for (const token of a) {
    if (b.has(token)) score++;
  }
  return score;
}

function shouldIgnoreNoiseLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (/^\d{1,4}$/.test(trimmed)) return true; // standalone page number
  if (/^(?:page\s+\d+(?:\s+of\s+\d+)?)$/i.test(trimmed)) return true;
  if (/^[-_=·•]{3,}$/.test(trimmed)) return true;
  return false;
}

/**
 * Parses full textbook PDF text into chapter-wise & exercise-wise data,
 * pairing every exercise with its related worked examples right BEFORE it.
 */
export function parseTextbookExercisesFromText(
  rawText: string,
  options: {
    fileName?: string;
    title?: string;
    classLevel: number;
    pageCount?: number;
    usedOcr?: boolean;
  },
): ExtractedBookRecord {
  const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
  const safeClass = Math.min(12, Math.max(1, Math.floor(options.classLevel) || 1));
  const cleanFileName = (options.fileName || 'Math_Book.pdf').trim().slice(0, 200);
  const derivedTitle = (
    options.title ||
    cleanFileName.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() ||
    `Class ${safeClass} Math Book`
  ).slice(0, 160);

  let currentPage = 1;
  let currentChapter = 'Chapter 1';
  const chapterSet = new Set<string>();

  type ParsingState = 'idle' | 'example_q' | 'example_sol' | 'exercise';
  let state: ParsingState = 'idle';

  let pendingExamples: BookExampleItem[] = [];
  const allExamplesByChapter = new Map<string, BookExampleItem[]>();
  let activeExample: BookExampleItem | null = null;
  let activeExercise: BookExerciseItem | null = null;
  let activeQuestion: BookQuestionItem | null = null;
  const exercises: BookExerciseItem[] = [];

  const finalizeActiveExample = () => {
    if (!activeExample) return;
    activeExample.question = activeExample.question.trim().slice(0, 900);
    activeExample.solutionText = activeExample.solutionText.trim().slice(0, 1200);
    activeExample.answer = activeExample.answer.trim().slice(0, 300);
    if (activeExample.question || activeExample.solutionText) {
      pendingExamples.push(activeExample);
      const list = allExamplesByChapter.get(currentChapter) || [];
      list.push(activeExample);
      allExamplesByChapter.set(currentChapter, list);
    }
    activeExample = null;
  };

  const finalizeActiveQuestion = () => {
    if (!activeExercise || !activeQuestion) return;
    activeQuestion.text = activeQuestion.text.trim().slice(0, 900);
    if (activeQuestion.text) {
      const parsedParts = parseQuestionParts(activeQuestion.text, activeQuestion.id);
      if (parsedParts.parts.length > 0) {
        activeQuestion.parts = parsedParts.parts;
      }
      activeExercise.questions.push(activeQuestion);
    }
    activeQuestion = null;
  };

  const finalizeActiveExercise = () => {
    finalizeActiveQuestion();
    if (activeExercise && (activeExercise.questions.length > 0 || activeExercise.relatedExamples.length > 0)) {
      exercises.push(activeExercise);
    }
    activeExercise = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    const pageMatch = trimmed.match(PAGE_MARKER_RE);
    if (pageMatch) {
      currentPage = Math.max(1, Number(pageMatch[1]) || currentPage);
      continue;
    }
    if (shouldIgnoreNoiseLine(trimmed)) continue;

    // 1. Chapter / Unit heading
    const chapterHeading = detectChapterHeading(trimmed);
    if (chapterHeading) {
      finalizeActiveExample();
      finalizeActiveExercise();
      currentChapter = chapterHeading.slice(0, 160);
      chapterSet.add(currentChapter);
      pendingExamples = [];
      state = 'idle';
      continue;
    }

    // 2. Exercise heading
    const exHeading = detectExerciseHeading(trimmed);
    if (exHeading) {
      finalizeActiveExample();
      finalizeActiveExercise();
      chapterSet.add(currentChapter);
      const nextOrder = exercises.length;
      activeExercise = {
        id: slugId('ex', nextOrder + 1, exHeading),
        order: nextOrder,
        chapter: currentChapter,
        exercise: exHeading.slice(0, 160),
        pageNumber: currentPage,
        relatedExamples: pendingExamples.slice(0, 20),
        questions: [],
      };
      pendingExamples = [];
      state = 'exercise';
      continue;
    }

    // 3. Worked Example heading
    const exampleHit = detectExampleHeading(trimmed);
    if (exampleHit) {
      finalizeActiveExample();
      finalizeActiveExercise();
      chapterSet.add(currentChapter);
      const totalExSoFar = Array.from(allExamplesByChapter.values()).reduce(
        (sum, arr) => sum + arr.length,
        0,
      );
      activeExample = {
        id: slugId('eg', totalExSoFar + 1, exampleHit.label),
        label: exampleHit.label.slice(0, 60),
        question: exampleHit.inlineBody,
        solutionText: '',
        answer: '',
        chapter: currentChapter,
        pageNumber: currentPage,
      };
      state = 'example_q';
      continue;
    }

    // 4. Inside an active Worked Example
    if (state === 'example_q' || state === 'example_sol') {
      if (!activeExample) continue;
      const ansMatch = trimmed.match(ANSWER_PREFIX_RE);
      if (ansMatch) {
        activeExample.answer = ansMatch[1].trim();
        continue;
      }
      const solMatch = trimmed.match(SOLUTION_PREFIX_RE);
      if (solMatch) {
        state = 'example_sol';
        if (solMatch[1]) {
          activeExample.solutionText = activeExample.solutionText
            ? `${activeExample.solutionText}\n${solMatch[1].trim()}`
            : solMatch[1].trim();
        }
        continue;
      }
      if (state === 'example_q') {
        activeExample.question = activeExample.question
          ? `${activeExample.question} ${trimmed}`
          : trimmed;
      } else {
        activeExample.solutionText = activeExample.solutionText
          ? `${activeExample.solutionText}\n${trimmed}`
          : trimmed;
      }
      continue;
    }

    // 5. Inside an active Exercise -> parse numbered questions & sub-parts
    if (state === 'exercise' && activeExercise) {
      if (activeExercise.questions.length >= 100 && !activeQuestion) continue;
      const qMatch = trimmed.match(QUESTION_START_RE);
      if (qMatch) {
        const qNum = qMatch[1] || qMatch[2] || qMatch[3];
        const qBody = (qMatch[4] || '').trim();
        // Avoid accidentally treating short "2) + 3" continuation as a new question
        if (qNum && qBody && qBody.length >= 2) {
          finalizeActiveQuestion();
          if (activeExercise.questions.length < 100) {
            activeQuestion = {
              id: slugId(`q${activeExercise.order + 1}`, activeExercise.questions.length + 1),
              questionNumber: `Q${qNum}`,
              text: qBody,
            };
          }
          continue;
        }
      }

      if (activeQuestion) {
        activeQuestion.text = `${activeQuestion.text} ${trimmed}`;
      } else if (activeExercise.questions.length < 100 && trimmed.length >= 4) {
        // Unnumbered first prompt line under an exercise heading
        activeQuestion = {
          id: slugId(`q${activeExercise.order + 1}`, activeExercise.questions.length + 1),
          questionNumber: `Q${activeExercise.questions.length + 1}`,
          text: trimmed,
        };
      }
    }
  }

  finalizeActiveExample();
  finalizeActiveExercise();

  // Attach any remaining trailing examples or match by dotted number / keywords
  const matchedExercises = exercises.map((ex) => {
    if (ex.relatedExamples.length > 0) {
      return ex;
    }
    const chapterExamples = allExamplesByChapter.get(ex.chapter) || [];
    if (chapterExamples.length === 0) return ex;

    const exToken = extractExercisePrefixToken(ex.exercise);
    if (exToken) {
      const byPrefix = chapterExamples.filter((eg) =>
        eg.label.includes(exToken) || eg.label.includes(`${exToken}.`),
      );
      if (byPrefix.length > 0) {
        return { ...ex, relatedExamples: byPrefix.slice(0, 8) };
      }
    }

    const exKeywords = extractKeywords(
      `${ex.chapter} ${ex.exercise} ${ex.questions.map((q) => q.text).join(' ')}`,
    );
    if (exKeywords.size > 0) {
      const scored = chapterExamples
        .map((eg) => ({
          eg,
          score: countKeywordOverlap(
            exKeywords,
            extractKeywords(`${eg.question} ${eg.solutionText}`),
          ),
        }))
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map((item) => item.eg);
      if (scored.length > 0) {
        return { ...ex, relatedExamples: scored };
      }
    }

    return ex;
  });

  // Fallback when a PDF had worked examples or questions without explicit Exercise headings
  if (matchedExercises.length === 0 && (pendingExamples.length > 0 || allExamplesByChapter.size > 0)) {
    const fallbackExamples = Array.from(allExamplesByChapter.values()).flat().slice(0, 20);
    matchedExercises.push({
      id: 'ex_1_extracted_examples',
      order: 0,
      chapter: currentChapter,
      exercise: 'Extracted Examples',
      pageNumber: fallbackExamples[0]?.pageNumber ?? 1,
      relatedExamples: fallbackExamples,
      questions: [],
    });
    chapterSet.add(currentChapter);
  }

  const boundedExercises = matchedExercises.slice(0, 120);
  const totalExamples = boundedExercises.reduce((sum, ex) => sum + ex.relatedExamples.length, 0);
  const totalQuestions = boundedExercises.reduce((sum, ex) => sum + ex.questions.length, 0);

  return {
    id: `book_${Date.now()}`,
    title: derivedTitle,
    fileName: cleanFileName,
    classLevel: safeClass,
    pageCount: Math.max(0, Math.floor(options.pageCount ?? currentPage)),
    usedOcr: Boolean(options.usedOcr),
    extractedAt: new Date().toISOString(),
    chapters: Array.from(chapterSet).slice(0, 60),
    exercises: boundedExercises,
    totalExamples,
    totalQuestions,
  };
}

/**
 * Converts a textbook worked example into a board-ready MathSolution.
 */
export function bookExampleToBoardSolution(
  example: BookExampleItem,
  exerciseLabel: string,
  chapter: string,
  classLevel: number,
): MathSolution {
  const local = solveSingleMathLocally(example.question);
  if (local) {
    return {
      ...local,
      exercise: `${exerciseLabel} — Related Examples First`,
      questionNumber: example.label,
      topic: `${chapter} (Class ${classLevel})`,
      answer: example.answer || local.answer,
    };
  }

  const solLines = example.solutionText
    ? example.solutionText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 16)
    : [];

  return {
    exercise: `${exerciseLabel} — Related Examples First`,
    questionNumber: example.label,
    topic: `${chapter} (Class ${classLevel})`,
    question: example.question || example.label,
    steps:
      solLines.length > 0
        ? solLines.map((line, i) => ({
            lhs: `Step ${i + 1}`,
            op: '→',
            rhs: line,
            note: 'From book example',
          }))
        : [
            {
              lhs: 'Read Example',
              op: '→',
              rhs: example.question || example.label,
              note: 'Study this example before solving the exercise.',
            },
          ],
    answer: example.answer || 'See solution steps above',
  };
}

export function buildBookQuestionPrompt(
  q: BookQuestionItem,
  part?: BookQuestionPart,
): string {
  if (!part) return q.text;
  const parsed = parseQuestionParts(q.text, q.id);
  const stem = parsed.stem.trim().replace(/[:;]+$/, '');
  // If stem is a short instruction like "Solve" or "Evaluate the following", combine it cleanly
  if (stem && stem.length <= 70 && !/[=+×÷*/^√]/.test(stem)) {
    return `${stem}: ${part.text}`;
  }
  return part.text;
}

export function bookQuestionPartToBoardSolution(
  q: BookQuestionItem,
  part: BookQuestionPart,
  exerciseLabel: string,
  chapter: string,
  classLevel: number,
): MathSolution {
  const prompt = buildBookQuestionPrompt(q, part);
  const local = solveSingleMathLocally(prompt) || solveSingleMathLocally(part.text);
  const label = `${q.questionNumber} ${part.partLabel}`;
  if (local) {
    return {
      ...local,
      exercise: exerciseLabel,
      questionNumber: label,
      topic: `${chapter} (Class ${classLevel})`,
    };
  }
  return {
    exercise: exerciseLabel,
    questionNumber: label,
    topic: `${chapter} (Class ${classLevel})`,
    question: prompt,
    steps: [],
    answer: '',
  };
}

export function bookQuestionWithPartsToBoardSolutions(
  q: BookQuestionItem,
  exerciseLabel: string,
  chapter: string,
  classLevel: number,
): MathSolution[] {
  const parts = Array.isArray(q.parts) && q.parts.length > 0 ? q.parts : parseQuestionParts(q.text, q.id).parts;
  if (parts.length > 0) {
    return parts.map((part) =>
      bookQuestionPartToBoardSolution(q, part, exerciseLabel, chapter, classLevel),
    );
  }
  return [bookQuestionToBoardSolution(q, exerciseLabel, chapter, classLevel)];
}

/**
 * Converts a textbook exercise question into a board-ready MathSolution.
 */
export function bookQuestionToBoardSolution(
  q: BookQuestionItem,
  exerciseLabel: string,
  chapter: string,
  classLevel: number,
): MathSolution {
  const local = solveSingleMathLocally(q.text);
  if (local) {
    return {
      ...local,
      exercise: exerciseLabel,
      questionNumber: q.questionNumber,
      topic: `${chapter} (Class ${classLevel})`,
    };
  }
  return {
    exercise: exerciseLabel,
    questionNumber: q.questionNumber,
    topic: `${chapter} (Class ${classLevel})`,
    question: q.text,
    steps: [],
    answer: '',
  };
}

/**
 * Groups an entire book cleanly into Chapter -> Exercise list -> Questions & Parts.
 */
export function groupBookIntoChapters(book: ExtractedBookRecord): BookChapterGroup[] {
  const map = new Map<string, BookExerciseItem[]>();

  // Preserve declared chapter order first
  for (const ch of book.chapters || []) {
    const key = String(ch || '').trim();
    if (key && !map.has(key)) {
      map.set(key, []);
    }
  }

  for (const ex of book.exercises || []) {
    const key = String(ex.chapter || 'Chapter 1').trim() || 'Chapter 1';
    const list = map.get(key) || [];
    list.push(ex);
    map.set(key, list);
  }

  const groups: BookChapterGroup[] = [];
  let idx = 0;
  for (const [chapterKey, exercises] of map.entries()) {
    if (exercises.length === 0) continue;
    const parsed = parseChapterTitle(chapterKey);
    const sortedExercises = [...exercises].sort((a, b) => a.order - b.order);
    const totalQuestions = sortedExercises.reduce((sum, ex) => sum + ex.questions.length, 0);
    const totalParts = sortedExercises.reduce(
      (sum, ex) =>
        sum +
        ex.questions.reduce((pSum, q) => {
          const count =
            Array.isArray(q.parts) && q.parts.length > 0
              ? q.parts.length
              : parseQuestionParts(q.text, q.id).parts.length;
          return pSum + count;
        }, 0),
      0,
    );
    const totalExamples = sortedExercises.reduce((sum, ex) => sum + ex.relatedExamples.length, 0);
    groups.push({
      id: slugId('ch', idx + 1, parsed.fullTitle),
      chapterKey,
      chapterLabel: parsed.chapterLabel,
      chapterName: parsed.chapterName,
      fullTitle: parsed.fullTitle,
      exercises: sortedExercises,
      totalQuestions,
      totalParts,
      totalExamples,
    });
    idx++;
  }

  return groups;
}

/**
 * Automatically upgrades previously saved books so every registered user gets
 * structured Chapters, Exercise Numbers, and Question Parts without re-uploading.
 */
export function normalizeBookHierarchy(book: ExtractedBookRecord): {
  book: ExtractedBookRecord;
  upgraded: boolean;
} {
  let upgraded = false;
  const normalizedExercises = (book.exercises || []).map((ex) => {
    const nextExercise = formatExerciseNumberLabel(ex.exercise);
    if (nextExercise !== ex.exercise) upgraded = true;

    const nextQuestions = (ex.questions || []).map((q) => {
      if (Array.isArray(q.parts) && q.parts.length > 0) return q;
      const parsed = parseQuestionParts(q.text, q.id);
      if (parsed.parts.length > 0) {
        upgraded = true;
        return { ...q, parts: parsed.parts };
      }
      return q;
    });

    return {
      ...ex,
      exercise: nextExercise,
      questions: nextQuestions,
    };
  });

  const declaredChapters = new Set<string>(book.chapters || []);
  normalizedExercises.forEach((ex) => declaredChapters.add(ex.chapter));
  const nextChapters = Array.from(declaredChapters).filter(Boolean);
  if (nextChapters.length !== (book.chapters || []).length) upgraded = true;

  if (!upgraded) return { book, upgraded: false };

  return {
    book: {
      ...book,
      chapters: nextChapters,
      exercises: normalizedExercises,
      totalExamples: normalizedExercises.reduce((s, ex) => s + ex.relatedExamples.length, 0),
      totalQuestions: normalizedExercises.reduce((s, ex) => s + ex.questions.length, 0),
    },
    upgraded: true,
  };
}

/**
 * Builds a complete classroom board lesson in textbook learning order:
 * 1. Related worked examples FIRST (before the exercise)
 * 2. Matching exercise questions (and sub-parts) immediately AFTER
 */
export function buildLessonBoardSolutions(
  ex: BookExerciseItem,
  classLevel: number,
): MathSolution[] {
  const exampleSolutions = ex.relatedExamples.map((eg) =>
    bookExampleToBoardSolution(eg, ex.exercise, ex.chapter, classLevel),
  );
  const questionSolutions = ex.questions.flatMap((q) =>
    bookQuestionWithPartsToBoardSolutions(q, ex.exercise, ex.chapter, classLevel),
  );
  return [...exampleSolutions, ...questionSolutions];
}

/**
 * Extracts a full textbook PDF with page markers and parses chapter/example/exercise structure.
 * Text-based PDFs read ALL pages locally at high speed; scanned PDFs fall back to local OCR.
 */
export async function extractFullBookFromPdfFile(
  file: File,
  classLevel: number,
  onProgress?: (status: string, percent: number) => void,
): Promise<ExtractedBookRecord> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/offline-ocr/pdf.worker.min.mjs';

  onProgress?.('Opening PDF book…', 5);
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const pageCount = pdf.numPages;

  const pageBlocks: string[] = [];
  let charCount = 0;

  for (let p = 1; p <= pageCount; p++) {
    const pct = 8 + Math.round((p / Math.max(1, pageCount)) * 72);
    if (pageCount <= 10 || p === 1 || p % 5 === 0 || p === pageCount) {
      onProgress?.(`Reading page ${p} of ${pageCount}…`, pct);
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
    if (lineText) {
      pageBlocks.push(`${PAGE_MARKER_PREFIX}${p}]]\n${lineText}`);
      charCount += lineText.length;
    }
  }

  let usedOcr = false;
  let combinedText = cleanOfflineOcrText(pageBlocks.join('\n\n'));

  if (charCount < 24) {
    // Scanned / image-only PDF fallback (up to 12 pages locally)
    usedOcr = true;
    const ocrPages = Math.min(pageCount, 12);
    const ocrBlocks: string[] = [];
    for (let p = 1; p <= ocrPages; p++) {
      const pct = 10 + Math.round((p / Math.max(1, ocrPages)) * 75);
      onProgress?.(`Scanning page ${p} of ${ocrPages} (OCR)…`, pct);
      const page = await pdf.getPage(p);
      const viewport = page.getViewport({ scale: 1.7 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      const pageOcr = await recognizeImageTextOffline(canvas);
      if (pageOcr) {
        ocrBlocks.push(`${PAGE_MARKER_PREFIX}${p}]]\n${pageOcr}`);
      }
    }
    combinedText = cleanOfflineOcrText(ocrBlocks.join('\n\n'));
  }

  onProgress?.('Organizing chapters, examples, and exercises…', 90);
  const record = parseTextbookExercisesFromText(combinedText, {
    fileName: file.name,
    classLevel,
    pageCount,
    usedOcr,
  });
  onProgress?.('Done!', 100);
  return record;
}
