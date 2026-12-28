import type {
  BookExerciseItem,
  BookQuestionItem,
  BookQuestionPart,
  ExtractedBookRecord,
  MathSolution,
} from '../types/math';
import {
  PAGE_MARKER_PREFIX,
  detectChapterHeading,
  parseChapterTitle,
  parseQuestionParts,
} from './bookExtractor.ts';

const PAGE_MARKER_RE = /^\[\[PAGE:(\d+)\]\]$/;

const DEFINITION_SECTION_RE =
  /^(?:important\s+|key\s+|basic\s+|chapter\s+)?(?:definitions?(?:\s+and\s+(?:terms|formulas))?|glossary|key\s+terms|terminology)(?:\s*[:.\-–—]?\s*)?$/i;

const MCQ_SECTION_RE =
  /^(?:(?:review|objective|chapter|revision)\s+)?(?:mcqs?|multiple[\s-]+choice\s+questions?|objective(?:\s+type)?\s+questions?|choose\s+the\s+correct\s+(?:option|answer|choice)s?|select\s+the\s+correct\s+(?:option|answer|choice)s?|tick\s+the\s+correct\s+(?:option|answer|choice)s?)(?:\s*\([^)]*\))?(?:\s*[:.\-–—]?\s*)?$/i;

const EXCLUDED_SECTION_RE =
  /^(?:learning\s+objectives?|objectives?|in\s+this\s+chapter|introduction|summary|key\s+points?|activity|activities|project|did\s+you\s+know\??|fun\s+fact|think\s+and\s+discuss|remember|important\s+note|note|hint|check\s+your\s+progress|try\s+these|try\s+this|fill\s+in\s+the\s+blanks?|true\s+or\s+false|matching|match\s+the\s+following|short\s+(?:answer\s+)?questions?|long\s+(?:answer\s+)?questions?|descriptive\s+questions?|subjective\s+questions?|answer\s+key|solutions?|solved\s+examples?|worked\s+examples?)(?:\s*[:.\-–—].*)?$|^answers?\s*$/i;

const EXPLICIT_DEFINITION_RE =
  /^(?:(?:def(?:inition)?|theorem|property|law|rule|axiom|postulate|corollary|key\s+term)(?:\s+(?:\d+(?:\.\d+)*|[A-Z]))?\s*[:.\-–—]\s*(.+)|define\s+([^:.\-–—]{2,60}?)\s*[:.\-–—]\s*(.+))$/i;

const COLON_DEFINITION_RE = /^([A-Z][A-Za-z0-9\s/()'-]{1,50}):\s+(.{8,})$/;

const QUESTION_START_RE =
  /^(?:Question(?:\s+No\.?)?\s*(\d+)[.):\s-]*|Q\.?(?:\s*No\.?)?\s*(\d+)[.):\s-]*|(\d+)[.)]\s+|\((\d+)\)\s+)(.+)$/i;

const BARE_QUESTION_START_RE =
  /^(?:Question(?:\s+No\.?)?\s*(\d+)[.):\s-]*|Q\.?(?:\s*No\.?)?\s*(\d+)[.):\s-]*|(\d+)[.)]|\((\d+)\))$/i;

const OPTION_LINE_RE =
  /^(?:\([a-dA-D]\)|[a-dA-D][.)]|\((?:i|ii|iii|iv)\))\s+\S+/;

const ANSWER_TAIL_RE =
  /\s*(?:\b(?:ans(?:wer)?|correct\s+(?:option|answer))\s*[:.\-–—]\s*\(?([a-dA-D]|i|ii|iii|iv)\)?\.?\s*)$/i;

const ANSWER_LINE_RE =
  /^(?:ans(?:wer)?|correct\s+(?:option|answer))\s*[:.\-–—]\s*(.+)$/i;

const NOISE_LINE_RE =
  /^(?:\d{1,4}|page\s+\d+(?:\s+of\s+\d+)?|\d{1,4}\s*[|•–-]\s*[A-Za-z\s]{2,40}|[A-Za-z\s]{2,40}\s*[|•]\s*\d{1,4}|https?:\/\/.*|www\..*|downloaded\s+from.*|all\s+rights\s+reserved.*|copyright\s*©.*|[-_=·•]{3,})$/i;

const TOC_LINE_RE = /\.{3,}\s*\d+\s*$|\.{4,}\s*$|\s{3,}\d{1,4}\s*$/;

const EXAMPLE_HEADING_RE =
  /^(?:solved\s+|worked\s+)?(?:example|illustration|sample\s+problem)(?:\s+(?:\d+(?:\.\d+)*|[A-Z]))?(?:\s*[:.\-–—]|$)/i;

const EXERCISE_HEADING_RE =
  /^(?:(?:review|revision|miscellaneous)\s+)?(?:exercise|ex\.?|practice\s+set|worksheet)(?:\s*(?:no\.?|[-:])?\s*[0-9]+(?:\.[0-9]+)*[A-Za-z]?)?(?:\s*[:.\-–—].*)?$/i;

function slugId(prefix: string, index: number, seed = ''): string {
  const cleanSeed = seed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24);
  return cleanSeed ? `${prefix}_${index}_${cleanSeed}` : `${prefix}_${index}`;
}

function appendWrappedText(existing: string, nextLine: string): string {
  const left = existing.trim();
  const right = nextLine.trim();
  if (!left) return right;
  if (!right) return left;
  if (/[A-Za-z]-$/.test(left) && /^[a-z]/.test(right)) {
    return `${left.slice(0, -1)}${right}`;
  }
  return `${left} ${right}`;
}

function normalizeTitleCaseIfAllCaps(text: string): string {
  const letters = text.replace(/[^A-Za-z]/g, '');
  if (letters.length < 4 || letters !== letters.toUpperCase()) return text;
  const small = new Set(['a', 'an', 'and', 'as', 'at', 'by', 'for', 'from', 'in', 'of', 'on', 'or', 'the', 'to', 'with']);
  return text
    .toLowerCase()
    .split(' ')
    .map((w, i) => (i > 0 && small.has(w) ? w : w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function isNoiseLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (NOISE_LINE_RE.test(trimmed)) return true;
  if (TOC_LINE_RE.test(trimmed)) return true;
  return false;
}

export function isDefinitionSectionHeading(rawLine: string): boolean {
  const clean = rawLine.trim().replace(/^#+\s*/, '').replace(/^\*+(.+?)\*+$/, '$1').replace(/\s+/g, ' ');
  return clean.length > 0 && clean.length <= 70 && DEFINITION_SECTION_RE.test(clean);
}

export function isMcqSectionHeading(rawLine: string): boolean {
  const clean = rawLine.trim().replace(/^#+\s*/, '').replace(/^\*+(.+?)\*+$/, '$1').replace(/\s+/g, ' ');
  return clean.length > 0 && clean.length <= 80 && MCQ_SECTION_RE.test(clean);
}

export function isExcludedSectionHeading(rawLine: string): boolean {
  const clean = rawLine.trim().replace(/^#+\s*/, '').replace(/^\*+(.+?)\*+$/, '$1').replace(/\s+/g, ' ');
  return clean.length > 0 && clean.length <= 90 && EXCLUDED_SECTION_RE.test(clean);
}

/**
 * Detects a textbook definition line (Definition, Theorem, Law, Property, Rule, Define X:, etc.).
 */
export function detectDefinitionLine(
  rawLine: string,
  allowPlainColonTerm = false,
): { term: string; body: string } | null {
  const clean = rawLine.trim().replace(/^#+\s*/, '').replace(/^\*+(.+?)\*+$/, '$1').replace(/\s+/g, ' ');
  if (!clean || clean.length < 10) return null;
  if (/^(?:note|hint|remember|example|ex\.?|ans(?:wer)?|sol(?:ution)?|question|q\.?\s*\d+)\b/i.test(clean)) {
    return null;
  }

  const m = clean.match(EXPLICIT_DEFINITION_RE);
  if (m) {
    if (m[1]) {
      const body = m[1].trim();
      if (body.length < 6) return null;
      // Split "Definition: Prime Number: A number..." or "Definition: A prime number is..."
      const inner = body.match(/^([A-Z][A-Za-z0-9\s'-]{1,40}):\s+(.{6,})$/);
      if (inner) return { term: inner[1].trim(), body: inner[2].trim() };
      const labelMatch = clean.match(/^(def(?:inition)?|theorem|property|law|rule|axiom|postulate|corollary|key\s+term)(?:\s+(?:\d+(?:\.\d+)*|[A-Z]))?/i);
      return { term: labelMatch ? labelMatch[0].replace(/^def\.?$/i, 'Definition') : 'Definition', body };
    }
    if (m[2] && m[3]) {
      return { term: m[2].trim(), body: m[3].trim() };
    }
  }

  if (allowPlainColonTerm) {
    const colon = clean.match(COLON_DEFINITION_RE);
    if (colon && !/[=+×÷*/^√<>≤≥]/.test(colon[1])) {
      return { term: colon[1].trim(), body: colon[2].trim() };
    }
  }

  return null;
}

/**
 * Extracts an MCQ's question stem and options when the text contains multiple-choice options.
 */
export function extractMcqOptions(
  rawText: string,
  qIdPrefix = 'mcq',
  allowTwoOptions = false,
): { stem: string; options: BookQuestionPart[]; answer: string } | null {
  let working = String(rawText || '').trim();
  if (!working) return null;

  let answer = '';
  const tailAns = working.match(ANSWER_TAIL_RE);
  if (tailAns) {
    answer = `(${tailAns[1].toLowerCase()})`;
    working = working.slice(0, tailAns.index).trim();
  }

  const parsed = parseQuestionParts(working, qIdPrefix);
  const minOptions = allowTwoOptions ? 2 : 3;
  if (parsed.parts.length < minOptions) return null;

  // Require real MCQ option labels: (a)(b)(c) / (i)(ii)(iii) in valid order
  const firstLabel = parsed.parts[0].partLabel.toLowerCase();
  const secondLabel = parsed.parts[1].partLabel.toLowerCase();
  const isLetterMcq = firstLabel === '(a)' && secondLabel === '(b)';
  const isRomanMcq = firstLabel === '(i)' && secondLabel === '(ii)';
  if (!isLetterMcq && !isRomanMcq) return null;

  // In non-MCQ sections, avoid treating plain roman sub-parts "(i) 2+3 (ii) 4+5" as MCQs
  if (!allowTwoOptions && isRomanMcq && parsed.parts.length < 4) return null;

  const cleanStem = parsed.stem.trim().replace(/[:;,\s]+$/, '').trim();
  if (!cleanStem || cleanStem.length < 4) return null;

  return {
    stem: cleanStem,
    options: parsed.parts.slice(0, 6),
    answer,
  };
}

function formatMcqText(stem: string, options: BookQuestionPart[], answer?: string): string {
  const optsInline = options.map((o) => `${o.partLabel} ${o.text}`).join(' ');
  const base = `${stem} ${optsInline}`.trim();
  return answer ? `${base} Answer: ${answer}` : base;
}

function formatDefinitionText(term: string, body: string): string {
  const cleanTerm = term.trim().replace(/[:\s]+$/, '');
  const cleanBody = body.trim();
  if (!cleanTerm || /^definition$/i.test(cleanTerm)) return cleanBody;
  return `${cleanTerm}: ${cleanBody}`;
}

export function isDefinitionsSection(ex: { exercise?: string | null }): boolean {
  return /^definitions?$/i.test(String(ex?.exercise || '').trim());
}

export function isMcqsSection(ex: { exercise?: string | null }): boolean {
  return /^mcqs?$/i.test(String(ex?.exercise || '').trim());
}

/**
 * Extracts ONLY Chapter (with name) -> Definitions & MCQs from PDF text.
 * Strips all extra content (intro text, notes, activities, worked examples, long non-MCQ exercises, summaries, URLs).
 */
export function extractChapterDefinitionsAndMcqsFromText(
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
  const chapterOrder: string[] = [];
  const defsByChapter = new Map<string, { page: number; items: BookQuestionItem[] }>();
  const mcqsByChapter = new Map<string, { page: number; items: BookQuestionItem[] }>();

  const ensureChapter = (ch: string) => {
    if (!chapterOrder.includes(ch)) chapterOrder.push(ch);
  };

  type Mode = 'skip' | 'def_section' | 'def_item' | 'mcq_section' | 'mcq_item' | 'candidate_q';
  let mode: Mode = 'skip';
  let activeDef: { term: string; body: string; page: number } | null = null;
  let activeMcq: { rawText: string; answer: string; fromMcqSection: boolean; page: number } | null = null;
  let pendingQuestionNumber = false;

  const flushDef = () => {
    if (!activeDef) return;
    const text = formatDefinitionText(activeDef.term, activeDef.body).trim().slice(0, 900);
    if (text.length >= 8) {
      const bucket = defsByChapter.get(currentChapter) || { page: activeDef.page, items: [] };
      const dup = bucket.items.some((it) => it.text.toLowerCase() === text.toLowerCase());
      if (!dup && bucket.items.length < 100) {
        bucket.items.push({
          id: slugId(`def_${chapterOrder.indexOf(currentChapter) + 1}`, bucket.items.length + 1),
          questionNumber: `D${bucket.items.length + 1}`,
          text,
        });
        defsByChapter.set(currentChapter, bucket);
        ensureChapter(currentChapter);
      }
    }
    activeDef = null;
  };

  const flushMcq = () => {
    if (!activeMcq) return;
    const raw = activeMcq.rawText.trim();
    const bucket = mcqsByChapter.get(currentChapter) || { page: activeMcq.page, items: [] };
    const idSeed = slugId(`mcq_${chapterOrder.indexOf(currentChapter) + 1}`, bucket.items.length + 1);
    const parsed = extractMcqOptions(raw, idSeed, activeMcq.fromMcqSection);
    if (parsed && bucket.items.length < 100) {
      const finalAns = activeMcq.answer || parsed.answer;
      const fullText = formatMcqText(parsed.stem, parsed.options, finalAns).slice(0, 900);
      const dup = bucket.items.some((it) => it.text.toLowerCase() === fullText.toLowerCase());
      if (!dup) {
        bucket.items.push({
          id: idSeed,
          questionNumber: `MCQ ${bucket.items.length + 1}`,
          text: fullText,
          parts: parsed.options,
        });
        mcqsByChapter.set(currentChapter, bucket);
        ensureChapter(currentChapter);
      }
    }
    activeMcq = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    const pageMatch = trimmed.match(PAGE_MARKER_RE);
    if (pageMatch) {
      currentPage = Math.max(1, Number(pageMatch[1]) || currentPage);
      continue;
    }
    if (isNoiseLine(trimmed)) continue;

    // 1. Chapter heading (supports two-line "CHAPTER 2" + "FRACTIONS AND DECIMALS")
    const chHit = detectChapterHeading(trimmed);
    if (chHit) {
      flushDef();
      flushMcq();
      currentChapter = parseChapterTitle(chHit).fullTitle.slice(0, 160);
      ensureChapter(currentChapter);
      pendingChapterName = !/:/.test(currentChapter);
      pendingQuestionNumber = false;
      mode = 'skip';
      continue;
    }

    if (pendingChapterName) {
      const isOtherHeading =
        isDefinitionSectionHeading(trimmed) ||
        isMcqSectionHeading(trimmed) ||
        isExcludedSectionHeading(trimmed) ||
        EXERCISE_HEADING_RE.test(trimmed) ||
        EXAMPLE_HEADING_RE.test(trimmed) ||
        QUESTION_START_RE.test(trimmed) ||
        BARE_QUESTION_START_RE.test(trimmed) ||
        Boolean(detectDefinitionLine(trimmed, false));
      if (!isOtherHeading && trimmed.length >= 3 && trimmed.length <= 90 && !/[=+×÷*/^√<>≤≥]/.test(trimmed) && /[A-Za-z]{2,}/.test(trimmed)) {
        const prev = currentChapter;
        currentChapter = `${prev}: ${normalizeTitleCaseIfAllCaps(trimmed)}`.slice(0, 160);
        const idx = chapterOrder.indexOf(prev);
        if (idx >= 0) chapterOrder[idx] = currentChapter;
        pendingChapterName = false;
        continue;
      }
      pendingChapterName = false;
    }

    // 2. Explicit Definitions section heading
    if (isDefinitionSectionHeading(trimmed)) {
      flushDef();
      flushMcq();
      pendingQuestionNumber = false;
      mode = 'def_section';
      continue;
    }

    // 3. Explicit MCQs section heading
    if (isMcqSectionHeading(trimmed)) {
      flushDef();
      flushMcq();
      pendingQuestionNumber = false;
      mode = 'mcq_section';
      continue;
    }

    // 4. Excluded / extra section headings -> drop extra content cleanly
    if (isExcludedSectionHeading(trimmed) || EXAMPLE_HEADING_RE.test(trimmed)) {
      flushDef();
      flushMcq();
      pendingQuestionNumber = false;
      mode = 'skip';
      continue;
    }

    // 5. Exercise heading -> still scan inside it for genuine MCQs (3+ options) and Definitions, ignoring non-MCQ extras
    if (EXERCISE_HEADING_RE.test(trimmed)) {
      flushDef();
      flushMcq();
      pendingQuestionNumber = false;
      mode = 'skip';
      continue;
    }

    // 6. Explicit Definition line anywhere in the chapter (or colon-term inside Definitions section)
    const defHit = detectDefinitionLine(trimmed, mode === 'def_section' || mode === 'def_item');
    if (defHit && mode !== 'mcq_item') {
      flushDef();
      flushMcq();
      pendingQuestionNumber = false;
      activeDef = { term: defHit.term, body: defHit.body, page: currentPage };
      mode = 'def_item';
      continue;
    }

    // 7. Answer line right after an MCQ
    const ansLine = trimmed.match(ANSWER_LINE_RE);
    if (ansLine && (mode === 'mcq_item' || mode === 'candidate_q') && activeMcq) {
      const optMatch = ansLine[1].trim().match(/\(?([a-dA-D]|i|ii|iii|iv)\)?/);
      activeMcq.answer = optMatch ? `(${optMatch[1].toLowerCase()})` : ansLine[1].trim().slice(0, 60);
      const wasMcqItem: boolean = mode === 'mcq_item';
      flushMcq();
      mode = wasMcqItem ? 'mcq_section' : 'skip';
      continue;
    }

    // 8. Bare question marker ("Q1.", "1.")
    if (BARE_QUESTION_START_RE.test(trimmed)) {
      flushDef();
      flushMcq();
      pendingQuestionNumber = true;
      continue;
    }

    // 9. Numbered question start (could be an MCQ!)
    const qMatch = trimmed.match(QUESTION_START_RE);
    if (qMatch) {
      const qBody = (qMatch[5] || '').trim();
      if (qBody.length >= 2) {
        flushDef();
        const wasInMcqSection: boolean = mode === 'mcq_section' || mode === 'mcq_item';
        flushMcq();
        pendingQuestionNumber = false;
        activeMcq = {
          rawText: qBody,
          answer: '',
          fromMcqSection: wasInMcqSection,
          page: currentPage,
        };
        mode = wasInMcqSection ? 'mcq_item' : 'candidate_q';
        continue;
      }
    }

    if (pendingQuestionNumber) {
      const wasInMcqSection: boolean = mode === 'mcq_section';
      activeMcq = {
        rawText: trimmed,
        answer: '',
        fromMcqSection: wasInMcqSection,
        page: currentPage,
      };
      pendingQuestionNumber = false;
      mode = wasInMcqSection ? 'mcq_item' : 'candidate_q';
      continue;
    }

    // 10. Continuations
    if (mode === 'def_item' && activeDef) {
      // Stop a definition continuation if an option line starts or line gets overly long
      if (OPTION_LINE_RE.test(trimmed) || activeDef.body.length > 500) {
        flushDef();
        mode = 'skip';
      } else {
        activeDef.body = appendWrappedText(activeDef.body, trimmed);
      }
      continue;
    }

    if ((mode === 'mcq_item' || mode === 'candidate_q') && activeMcq) {
      if (activeMcq.rawText.length < 850) {
        activeMcq.rawText = appendWrappedText(activeMcq.rawText, trimmed);
      }
      continue;
    }

    // Extra prose / notes / paragraphs outside Definitions & MCQs are intentionally removed!
  }

  flushDef();
  flushMcq();

  const exercises: BookExerciseItem[] = [];
  const finalChapters: string[] = [];

  for (const ch of chapterOrder) {
    const defBucket = defsByChapter.get(ch);
    const mcqBucket = mcqsByChapter.get(ch);
    const hasDefs = Boolean(defBucket && defBucket.items.length > 0);
    const hasMcqs = Boolean(mcqBucket && mcqBucket.items.length > 0);
    if (!hasDefs && !hasMcqs) continue;

    finalChapters.push(ch);

    if (hasDefs && defBucket) {
      exercises.push({
        id: slugId('ex', exercises.length + 1, `${ch}_definitions`),
        order: exercises.length,
        chapter: ch,
        exercise: 'Definitions',
        pageNumber: defBucket.page,
        relatedExamples: [],
        questions: defBucket.items,
      });
    }

    if (hasMcqs && mcqBucket) {
      exercises.push({
        id: slugId('ex', exercises.length + 1, `${ch}_mcqs`),
        order: exercises.length,
        chapter: ch,
        exercise: 'MCQs',
        pageNumber: mcqBucket.page,
        relatedExamples: [],
        questions: mcqBucket.items,
      });
    }
  }

  const boundedExercises = exercises.slice(0, 120);
  const totalQuestions = boundedExercises.reduce((sum, ex) => sum + ex.questions.length, 0);

  return {
    id: `book_${Date.now()}`,
    title: derivedTitle,
    fileName: cleanFileName,
    classLevel: safeClass,
    pageCount: Math.max(0, Math.floor(options.pageCount ?? currentPage)),
    usedOcr: Boolean(options.usedOcr),
    extractedAt: new Date().toISOString(),
    chapters: finalChapters.slice(0, 60),
    exercises: boundedExercises,
    totalExamples: 0,
    totalQuestions,
  };
}

/**
 * Filters any book (including previously saved legacy books) so each chapter shows
 * ONLY its Definitions and MCQs with all extra exercises/examples removed.
 */
export function filterBookToDefinitionsAndMcqs(book: ExtractedBookRecord): ExtractedBookRecord {
  const chapterOrder: string[] = [];
  const defsByChapter = new Map<string, { page: number; items: BookQuestionItem[] }>();
  const mcqsByChapter = new Map<string, { page: number; items: BookQuestionItem[] }>();

  const ensureChapter = (ch: string) => {
    if (!chapterOrder.includes(ch)) chapterOrder.push(ch);
  };

  for (const rawCh of book.chapters || []) {
    const ch = parseChapterTitle(rawCh).fullTitle;
    if (ch) ensureChapter(ch);
  }

  for (const ex of book.exercises || []) {
    const ch = parseChapterTitle(ex.chapter).fullTitle;
    ensureChapter(ch);

    if (isDefinitionsSection(ex)) {
      const bucket = defsByChapter.get(ch) || { page: ex.pageNumber || 1, items: [] };
      for (const q of ex.questions || []) {
        if (bucket.items.length < 100 && !bucket.items.some((x) => x.text === q.text)) {
          bucket.items.push({
            id: q.id || slugId('def', bucket.items.length + 1),
            questionNumber: `D${bucket.items.length + 1}`,
            text: q.text,
          });
        }
      }
      defsByChapter.set(ch, bucket);
      continue;
    }

    if (isMcqsSection(ex)) {
      const bucket = mcqsByChapter.get(ch) || { page: ex.pageNumber || 1, items: [] };
      for (const q of ex.questions || []) {
        if (bucket.items.length < 100 && !bucket.items.some((x) => x.text === q.text)) {
          const parsed = extractMcqOptions(q.text, q.id, true);
          bucket.items.push({
            id: q.id || slugId('mcq', bucket.items.length + 1),
            questionNumber: `MCQ ${bucket.items.length + 1}`,
            text: q.text,
            parts:
              Array.isArray(q.parts) && q.parts.length > 0
                ? q.parts
                : parsed?.options || undefined,
          });
        }
      }
      mcqsByChapter.set(ch, bucket);
      continue;
    }

    // Legacy exercises: extract ONLY Definitions and genuine MCQs; drop all extra questions/examples
    for (const q of ex.questions || []) {
      const defHit = detectDefinitionLine(q.text, false);
      if (defHit) {
        const bucket = defsByChapter.get(ch) || { page: ex.pageNumber || 1, items: [] };
        const text = formatDefinitionText(defHit.term, defHit.body);
        if (bucket.items.length < 100 && !bucket.items.some((x) => x.text === text)) {
          bucket.items.push({
            id: q.id || slugId('def', bucket.items.length + 1),
            questionNumber: `D${bucket.items.length + 1}`,
            text,
          });
          defsByChapter.set(ch, bucket);
        }
        continue;
      }

      const mcqHit = extractMcqOptions(q.text, q.id, false);
      if (mcqHit) {
        const bucket = mcqsByChapter.get(ch) || { page: ex.pageNumber || 1, items: [] };
        const text = formatMcqText(mcqHit.stem, mcqHit.options, mcqHit.answer);
        if (bucket.items.length < 100 && !bucket.items.some((x) => x.text === text)) {
          bucket.items.push({
            id: q.id || slugId('mcq', bucket.items.length + 1),
            questionNumber: `MCQ ${bucket.items.length + 1}`,
            text,
            parts: mcqHit.options,
          });
          mcqsByChapter.set(ch, bucket);
        }
      }
    }
  }

  const nextExercises: BookExerciseItem[] = [];
  const nextChapters: string[] = [];

  for (const ch of chapterOrder) {
    const defBucket = defsByChapter.get(ch);
    const mcqBucket = mcqsByChapter.get(ch);
    const hasDefs = Boolean(defBucket && defBucket.items.length > 0);
    const hasMcqs = Boolean(mcqBucket && mcqBucket.items.length > 0);
    if (!hasDefs && !hasMcqs) continue;
    nextChapters.push(ch);

    if (hasDefs && defBucket) {
      nextExercises.push({
        id: slugId('ex', nextExercises.length + 1, `${ch}_definitions`),
        order: nextExercises.length,
        chapter: ch,
        exercise: 'Definitions',
        pageNumber: defBucket.page,
        relatedExamples: [],
        questions: defBucket.items,
      });
    }
    if (hasMcqs && mcqBucket) {
      nextExercises.push({
        id: slugId('ex', nextExercises.length + 1, `${ch}_mcqs`),
        order: nextExercises.length,
        chapter: ch,
        exercise: 'MCQs',
        pageNumber: mcqBucket.page,
        relatedExamples: [],
        questions: mcqBucket.items,
      });
    }
  }

  return {
    ...book,
    chapters: nextChapters,
    exercises: nextExercises,
    totalExamples: 0,
    totalQuestions: nextExercises.reduce((sum, ex) => sum + ex.questions.length, 0),
  };
}

export function definitionItemToBoardSolution(
  item: BookQuestionItem,
  chapter: string,
  classLevel: number,
): MathSolution {
  const colon = item.text.match(/^([^:]{2,55}):\s+(.+)$/);
  const term = colon ? colon[1].trim() : item.questionNumber;
  const body = colon ? colon[2].trim() : item.text.trim();
  return {
    kind: 'topic',
    exercise: 'Definitions',
    questionNumber: item.questionNumber,
    topic: `${chapter} (Class ${classLevel})`,
    question: term,
    definition: body,
    steps: [
      {
        lhs: 'Definition',
        op: '→',
        rhs: body,
        note: 'From book chapter',
      },
    ],
    answer: term,
  };
}

export function mcqItemToBoardSolution(
  item: BookQuestionItem,
  chapter: string,
  classLevel: number,
): MathSolution {
  const parsed = extractMcqOptions(item.text, item.id, true);
  const options =
    Array.isArray(item.parts) && item.parts.length > 0
      ? item.parts
      : parsed?.options || [];
  const stem = parsed?.stem || item.text;
  const answer = parsed?.answer || '';
  const questionText =
    options.length > 0
      ? `${stem}\n${options.map((o) => `${o.partLabel} ${o.text}`).join('\n')}`
      : item.text;

  return {
    exercise: 'MCQs',
    questionNumber: item.questionNumber,
    topic: `${chapter} (Class ${classLevel})`,
    question: questionText,
    steps: answer
      ? [
          {
            lhs: 'Correct Option',
            op: '→',
            rhs: answer,
            note: 'From book answer key',
          },
        ]
      : [],
    answer,
  };
}

export function buildChapterSectionBoardSolutions(
  ex: BookExerciseItem,
  classLevel: number,
): MathSolution[] {
  if (isDefinitionsSection(ex)) {
    return ex.questions.map((item) =>
      definitionItemToBoardSolution(item, ex.chapter, classLevel),
    );
  }
  return ex.questions.map((item) =>
    mcqItemToBoardSolution(item, ex.chapter, classLevel),
  );
}

/**
 * Re-export page marker prefix for clean caller ergonomics.
 */
export { PAGE_MARKER_PREFIX };
