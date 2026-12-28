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
import { formatBookStyleWriting } from './bookStyleFormat.ts';

export const PAGE_MARKER_PREFIX = '[[PAGE:';
const PAGE_MARKER_RE = /^\[\[PAGE:(\d+)\]\]$/;

const CHAPTER_HEADING_RE =
  /^(?:chapter|unit|lesson|ch\.?)\s*(?:no\.?|[-:])?\s*([0-9]+|[IVX]{1,5})(?:\s*[:.\-–—]\s*(.+)|\s+(.+))?$/i;

const EXAMPLE_HEADING_RE =
  /^(?:solved\s+|worked\s+)?(example|illustration|sample\s+problem)(?:\s+([0-9]+(?:\.[0-9]+)*|[A-Z]))?(?:\s*[:.\-–—]\s*(.*))?$/i;

const QUESTION_START_RE =
  /^(?:Question(?:\s+No\.?)?\s*(\d+)[.):\s-]*|Q\.?(?:\s*No\.?)?\s*(\d+)[.):\s-]*|(\d+)[.)]\s+|\((\d+)\)\s+)(.+)$/i;

const BARE_QUESTION_START_RE =
  /^(?:Question(?:\s+No\.?)?\s*(\d+)[.):\s-]*|Q\.?(?:\s*No\.?)?\s*(\d+)[.):\s-]*|(\d+)[.)]|\((\d+)\))$/i;

const ANSWER_PREFIX_RE = /^(?:ans(?:wer)?|soln?\s*ans)\s*[:.\-–—]\s*(.+)$/i;
const SOLUTION_PREFIX_RE = /^(?:sol(?:ution)?|step\s+1|proof)\s*[:.\-–—]\s*(.*)$/i;
const EXERCISE_END_HEADING_RE =
  /^(?:summary|key\s+points?|answer\s+key|answers?|solutions?|glossary|did\s+you\s+know\??|learning\s+objectives?|remember|important\s+notes?|project|activity|activities)\s*[:.\-–—]?\s*$/i;

const SMALL_TITLE_WORDS = new Set([
  'a',
  'an',
  'and',
  'as',
  'at',
  'by',
  'for',
  'from',
  'in',
  'into',
  'of',
  'on',
  'or',
  'the',
  'to',
  'with',
]);

function normalizeTitleCaseIfAllCaps(text: string): string {
  const letters = text.replace(/[^A-Za-z]/g, '');
  if (letters.length < 4) return text;
  const isAllCaps = letters === letters.toUpperCase();
  if (!isAllCaps) return text;
  return text
    .toLowerCase()
    .split(' ')
    .map((word, idx) => {
      if (!word) return word;
      if (idx > 0 && SMALL_TITLE_WORDS.has(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function appendWrappedText(existing: string, nextLine: string): string {
  const left = existing.trim();
  const right = nextLine.trim();
  if (!left) return right;
  if (!right) return left;
  // Rejoin hyphenated words broken across PDF lines (e.g. "equa-" + "tion" -> "equation")
  if (/[A-Za-z]-$/.test(left) && /^[a-z]/.test(right)) {
    return `${left.slice(0, -1)}${right}`;
  }
  return `${left} ${right}`;
}

function isLikelyTocLine(line: string): boolean {
  return /\.{3,}\s*\d+\s*$/.test(line) || /\.{4,}\s*$/.test(line) || /\s{3,}\d{1,4}\s*$/.test(line);
}

function isValidChapterNameCandidate(line: string): boolean {
  const clean = line.trim();
  if (!clean || clean.length < 3 || clean.length > 90) return false;
  if (isLikelyTocLine(clean)) return false;
  if (/[=+×÷*/^√<>≤≥]/.test(clean)) return false;
  if (/^\d+[.)]/.test(clean)) return false;
  if (QUESTION_START_RE.test(clean) || BARE_QUESTION_START_RE.test(clean)) return false;
  if (detectExerciseHeading(clean)) return false;
  if (detectExampleHeading(clean)) return false;
  if (!/[A-Za-z]{2,}/.test(clean)) return false;
  return true;
}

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
    .replace(/^\*+(.+?)\*+$/, '$1')
    .replace(/\s+/g, ' ');
  if (!line || line.length > 100) return null;
  if (isLikelyTocLine(line)) return null;
  if (/[=+×÷*/^√<>≤≥]/.test(line)) return null;
  // Avoid mistaking "Chapter 2 Exercise 2.1" for a chapter heading
  if (/\b(?:exercise|ex\.?|worksheet|review\s+exercise|revision\s+exercise|chapter\s+test)\b/i.test(line)) {
    return null;
  }
  const m = line.match(CHAPTER_HEADING_RE);
  if (!m) return null;
  const num = m[1].toUpperCase();
  const rawTitle = (m[2] || m[3] || '').trim().replace(/^[–—:\-.\s]+/, '').trim();
  const title = rawTitle ? normalizeTitleCaseIfAllCaps(rawTitle) : '';
  return title ? `Chapter ${num}: ${title}` : `Chapter ${num}`;
}

export function parseChapterTitle(rawChapter: string): {
  chapterLabel: string;
  chapterName: string;
  fullTitle: string;
} {
  const clean = String(rawChapter || 'Chapter 1').trim().replace(/\s+/g, ' ');
  const m = clean.match(
    /^(?:chapter|unit|lesson|ch\.?)\s*(?:no\.?|[-:])?\s*([0-9]+|[IVX]{1,5})(?:\s*[:.\-–—]\s*(.+)|\s+(.+))?$/i,
  );
  if (!m) {
    return {
      chapterLabel: 'Chapter',
      chapterName: normalizeTitleCaseIfAllCaps(clean),
      fullTitle: normalizeTitleCaseIfAllCaps(clean),
    };
  }
  const num = m[1].toUpperCase();
  const rawName = (m[2] || m[3] || '').trim();
  const name = rawName ? normalizeTitleCaseIfAllCaps(rawName) : '';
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
  const match = clean.match(
    /(?:(review|revision|miscellaneous)\s+)?(?:exercise|ex\.?)\s*(?:no\.?|[-:])?\s*([0-9]+(?:\.[0-9]+)*[A-Za-z]?|\d+\([A-Za-z]\)|[A-Z])?/i,
  );
  if (!match) return clean;
  const qualifier = (match[1] || '').trim().toLowerCase();
  const num = (match[2] || '')
    .trim()
    .replace(/([a-z])$/i, (c) => c.toUpperCase());
  if (qualifier === 'review') return num ? `Review Exercise ${num}` : 'Review Exercise';
  if (qualifier === 'revision') return num ? `Revision Exercise ${num}` : 'Revision Exercise';
  if (qualifier === 'miscellaneous') {
    return num ? `Miscellaneous Exercise ${num}` : 'Miscellaneous Exercise';
  }
  return num ? `Exercise ${num}` : clean;
}

const SUB_PART_MARKER_RE =
  /(?:^|[\s:;,\n])(\((?:xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i|[a-pA-P])\)|(?:xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i|[a-pA-P])\)|(?:xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i|[a-pA-P])\.)\s+/gi;

/**
 * Splits a question body into its instruction stem and individual sub-parts
 * such as (a)-(p), (i)-(xv), a), b), or a., b., i., ii.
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
    const token = m[1].trim();
    const tokenOffset = full.indexOf(token);
    const markerStart = m.index + tokenOffset;
    const markerEnd = m.index + full.length;
    const bare = token.replace(/^[(\s]+|[).\s]+$/g, '').toLowerCase();
    const normalizedLabel = `(${bare})`;
    // Ignore "e." from "e.g." or "i." from "i.e."
    if ((bare === 'e' && /^g\./i.test(text.slice(markerEnd))) || (bare === 'i' && /^e\./i.test(text.slice(markerEnd)))) {
      continue;
    }
    // For parenthesized parts like (a), require start-of-text or non-alphanumeric before '(' so f(a) / 2(b) are ignored
    if (token.startsWith('(') && markerStart > 0 && /[A-Za-z0-9]/.test(text[markerStart - 1])) {
      continue;
    }
    // For dot-style markers (a., b., i.), require start-of-text or whitespace right before
    if (token.endsWith('.') && markerStart > 0 && !/[\s\n]/.test(text[markerStart - 1])) {
      continue;
    }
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
  if (/^\d{1,4}\s*[|•–-]\s*[A-Za-z\s]{2,40}$/.test(trimmed)) return true; // running footer "12 | Mathematics"
  if (/^[A-Za-z\s]{2,40}\s*[|•]\s*\d{1,4}$/.test(trimmed)) return true; // running header "Mathematics | 12"
  if (/^(?:https?:\/\/|www\.|downloaded\s+from|all\s+rights\s+reserved|copyright\s*©)/i.test(trimmed)) {
    return true;
  }
  if (isLikelyTocLine(trimmed)) return true;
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
  let pendingChapterName = false;
  let pendingQuestionNumber: string | null = null;
  const chapterSet = new Set<string>();

  type ParsingState = 'idle' | 'example_q' | 'example_sol' | 'exercise';
  let state: ParsingState = 'idle';

  let pendingExamples: BookExampleItem[] = [];
  const allExamplesByChapter = new Map<string, BookExampleItem[]>();
  const orphanQuestionsByChapter = new Map<string, BookQuestionItem[]>();
  let activeExample: BookExampleItem | null = null;
  let activeExercise: BookExerciseItem | null = null;
  let activeQuestion: BookQuestionItem | null = null;
  const exercises: BookExerciseItem[] = [];

  const finalizeActiveExample = () => {
    if (!activeExample) return;
    activeExample.question = formatBookStyleWriting(activeExample.question.trim()).slice(0, 900);
    activeExample.solutionText = formatBookStyleWriting(activeExample.solutionText.trim()).slice(0, 1200);
    activeExample.answer = formatBookStyleWriting(activeExample.answer.trim()).slice(0, 300);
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
    activeQuestion.text = formatBookStyleWriting(activeQuestion.text.trim()).slice(0, 1400);
    if (activeQuestion.text) {
      const parsedParts = parseQuestionParts(activeQuestion.text, activeQuestion.id);
      if (parsedParts.parts.length > 0) {
        activeQuestion.parts = parsedParts.parts.map((part) => ({
          ...part,
          text: formatBookStyleWriting(part.text),
        }));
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

    // 1. Chapter / Unit heading (supports two-line "CHAPTER 2" + "FRACTIONS AND DECIMALS")
    const chapterHeading = detectChapterHeading(trimmed);
    if (chapterHeading) {
      finalizeActiveExample();
      finalizeActiveExercise();
      currentChapter = chapterHeading.slice(0, 160);
      chapterSet.add(currentChapter);
      pendingExamples = [];
      pendingQuestionNumber = null;
      // If heading has no chapter name yet (e.g. just "Chapter 2"), watch the next line for its name
      pendingChapterName = !/:/.test(currentChapter);
      state = 'idle';
      continue;
    }

    // Two-line chapter name stitching: attach title line immediately following bare "Chapter 2"
    if (pendingChapterName) {
      if (isValidChapterNameCandidate(trimmed)) {
        const prevChapter = currentChapter;
        const cleanName = normalizeTitleCaseIfAllCaps(trimmed);
        currentChapter = `${prevChapter}: ${cleanName}`.slice(0, 160);
        chapterSet.delete(prevChapter);
        chapterSet.add(currentChapter);
        pendingChapterName = false;
        continue;
      }
      pendingChapterName = false;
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
        exercise: formatExerciseNumberLabel(exHeading).slice(0, 160),
        pageNumber: currentPage,
        relatedExamples: pendingExamples.slice(0, 20),
        questions: [],
      };
      pendingExamples = [];
      pendingQuestionNumber = null;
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
        activeExample.question = appendWrappedText(activeExample.question, trimmed);
      } else {
        activeExample.solutionText = activeExample.solutionText
          ? `${activeExample.solutionText}\n${trimmed}`
          : trimmed;
      }
      continue;
    }

    // 5. Inside an active Exercise -> parse numbered questions, statements, & sub-parts
    if (state === 'exercise' && activeExercise) {
      // Stop appending chapter-end boilerplate headings (e.g. Summary, Answer Key) into the last question
      if (EXERCISE_END_HEADING_RE.test(trimmed)) {
        finalizeActiveExercise();
        pendingQuestionNumber = null;
        state = 'idle';
        continue;
      }

      if (activeExercise.questions.length >= 100 && !activeQuestion) continue;

      // Support bare question markers alone on a line (e.g. "Q1.", "1.", "Question 2")
      const bareQMatch = trimmed.match(BARE_QUESTION_START_RE);
      if (bareQMatch) {
        const bareNum = bareQMatch[1] || bareQMatch[2] || bareQMatch[3] || bareQMatch[4];
        if (bareNum) {
          finalizeActiveQuestion();
          pendingQuestionNumber = `Q${bareNum}`;
          continue;
        }
      }

      const qMatch = trimmed.match(QUESTION_START_RE);
      if (qMatch) {
        const qNum = qMatch[1] || qMatch[2] || qMatch[3] || qMatch[4];
        const qBody = (qMatch[5] || '').trim();
        // Avoid accidentally treating short "2) + 3" continuation as a new question
        if (qNum && qBody && qBody.length >= 2) {
          finalizeActiveQuestion();
          pendingQuestionNumber = null;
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

      if (pendingQuestionNumber && activeExercise.questions.length < 100) {
        activeQuestion = {
          id: slugId(`q${activeExercise.order + 1}`, activeExercise.questions.length + 1),
          questionNumber: pendingQuestionNumber,
          text: trimmed,
        };
        pendingQuestionNumber = null;
        continue;
      }

      if (activeQuestion) {
        activeQuestion.text = appendWrappedText(activeQuestion.text, trimmed);
      } else if (activeExercise.questions.length < 100 && trimmed.length >= 4) {
        // Unnumbered first prompt line under an exercise heading
        activeQuestion = {
          id: slugId(`q${activeExercise.order + 1}`, activeExercise.questions.length + 1),
          questionNumber: `Q${activeExercise.questions.length + 1}`,
          text: trimmed,
        };
      }
      continue;
    }

    // 6. Outside any Exercise heading: capture clear numbered questions as a fallback so worksheets aren't lost
    if (state === 'idle') {
      const qMatch = trimmed.match(QUESTION_START_RE);
      if (qMatch) {
        const qNum = qMatch[1] || qMatch[2] || qMatch[3] || qMatch[4];
        const qBody = (qMatch[5] || '').trim();
        if (qNum && qBody && qBody.length >= 4) {
          const list = orphanQuestionsByChapter.get(currentChapter) || [];
          if (list.length < 100) {
            const qId = slugId(`orphan_${list.length + 1}`, list.length + 1);
            const parsedParts = parseQuestionParts(qBody, qId);
            list.push({
              id: qId,
              questionNumber: `Q${qNum}`,
              text: qBody.slice(0, 900),
              ...(parsedParts.parts.length > 0 ? { parts: parsedParts.parts } : {}),
            });
            orphanQuestionsByChapter.set(currentChapter, list);
            chapterSet.add(currentChapter);
          }
        }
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

  // Fallback when a PDF had numbered questions without explicit Exercise headings (e.g. worksheets)
  if (matchedExercises.length === 0 && orphanQuestionsByChapter.size > 0) {
    let order = 0;
    for (const [ch, qs] of orphanQuestionsByChapter.entries()) {
      const chMatch = ch.match(/Chapter\s+(\d+)/i);
      const exLabel = chMatch ? `Exercise ${chMatch[1]}.1` : `Exercise ${order + 1}`;
      matchedExercises.push({
        id: slugId('ex', order + 1, exLabel),
        order,
        chapter: ch,
        exercise: exLabel,
        pageNumber: 1,
        relatedExamples: (allExamplesByChapter.get(ch) || []).slice(0, 20),
        questions: qs,
      });
      chapterSet.add(ch);
      order++;
    }
  }

  // Fallback when a PDF had worked examples without explicit Exercise headings or questions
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
  const stem = parsed.stem.trim().replace(/[:;]+$/, '').trim();
  // Always keep the question statement together with the part so word problems and formulas stay complete
  if (stem) {
    if (stem.length <= 75 && !/[.?!]$/.test(stem)) {
      return `${stem}: ${part.text}`;
    }
    return `${stem}\n${part.partLabel} ${part.text}`;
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
      question: prompt,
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
    const nextChapter = parseChapterTitle(ex.chapter).fullTitle;
    if (nextChapter !== ex.chapter) upgraded = true;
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
      chapter: nextChapter,
      exercise: nextExercise,
      questions: nextQuestions,
    };
  });

  const declaredChapters = new Set<string>(
    (book.chapters || []).map((ch) => parseChapterTitle(ch).fullTitle),
  );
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
    if (lineText) {
      pageBlocks.push(`${PAGE_MARKER_PREFIX}${p}]]\n${lineText}`);
      charCount += lineText.length;
    }
  }

  let usedOcr = false;
  let combinedText = cleanOfflineOcrText(pageBlocks.join('\n\n'));

  if (charCount < 24) {
    // Scanned / image-only PDF fallback (up to 15 pages locally)
    usedOcr = true;
    const ocrPages = Math.min(pageCount, 15);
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

  onProgress?.('Extracting chapters, exercises, questions & parts…', 90);
  const record = parseTextbookExercisesFromText(combinedText, {
    fileName: file.name,
    classLevel,
    pageCount,
    usedOcr,
  });
  onProgress?.('Done!', 100);
  return record;
}
