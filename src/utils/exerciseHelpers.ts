export interface ExerciseGroup<T> {
  key: string;
  exercise: string | null;
  entries: T[];
}

const STANDALONE_HEADING_RE =
  /^(?:((?:chapter|unit)\s+(?:no\.?\s*)?\d+(?:\.\d+)?)\s*[-:·,]?\s*)?(exercise|ex\.?|practice\s+set|practice\s+exercise|review\s+exercise|revision\s+exercise|miscellaneous\s+exercise|chapter\s+test|worksheet|section|part)(?:\s*(?:no\.?|[-:])?\s*([0-9]+(?:\.[0-9]+)*[A-Za-z]?|\d+\s*\([A-Za-z]\)|[A-Z]|[IVX]{1,4}))?(?:\s*[-:–—]\s*(.+))?$/i;

const NO_NUMBER_ALLOWED = new Set([
  'review exercise',
  'revision exercise',
  'miscellaneous exercise',
  'chapter test',
]);

function normalizeHeadingPrefix(rawPrefix: string): string {
  const lower = rawPrefix.trim().replace(/\s+/g, ' ').toLowerCase();
  if (lower === 'ex' || lower === 'ex.') return 'Exercise';
  if (lower === 'exercise') return 'Exercise';
  if (lower === 'practice set') return 'Practice Set';
  if (lower === 'practice exercise') return 'Practice Exercise';
  if (lower === 'review exercise') return 'Review Exercise';
  if (lower === 'revision exercise') return 'Revision Exercise';
  if (lower === 'miscellaneous exercise') return 'Miscellaneous Exercise';
  if (lower === 'chapter test') return 'Chapter Test';
  if (lower === 'worksheet') return 'Worksheet';
  if (lower === 'section') return 'Section';
  if (lower === 'part') return 'Part';
  return rawPrefix.trim();
}

/**
 * Detects a textbook exercise or section heading line such as:
 * "Exercise 1.1", "Ex. 2.3", "Exercise-2.1", "Exercise 4A", "Exercise No. 1.2",
 * "Practice Set 1.2", "Review Exercise", "Revision Exercise", "Chapter Test",
 * "Worksheet 4", "Section A", "Part B: Word Problems".
 * Returns a normalized display label, or null when the line is a math question or TOC row.
 */
export function detectExerciseHeading(rawLine: string): string | null {
  const trimmed = String(rawLine ?? '')
    .trim()
    .replace(/^#+\s*/, '')
    .replace(/^\*+(.+?)\*+$/, '$1')
    .replace(/\s*\((?:contd\.?|continued)\)\s*$/i, '')
    .replace(/\s+/g, ' ')
    .replace(/\.+$/, '')
    .trim();

  if (!trimmed || trimmed.length > 90) return null;

  // Reject Table of Contents dot-leader lines (e.g. "Exercise 1.1 ....... 14")
  if (/\.{3,}\s*\d*\s*$/.test(trimmed)) return null;

  // Reject actual equations or arithmetic expressions
  if (/[=+×÷*/^√<>≤≥]/.test(trimmed)) return null;

  // Handle "Try These" / "Try This" textbook headings
  if (/^try\s+(?:these|this)(?:\s*[-:–—]\s*[^=]+)?$/i.test(trimmed)) {
    return trimmed
      .replace(/^try\s+these/i, 'Try These')
      .replace(/^try\s+this/i, 'Try This');
  }

  const m = trimmed.match(STANDALONE_HEADING_RE);
  if (!m) return null;

  const chapterPart = (m[1] || '').trim();
  const prefix = normalizeHeadingPrefix(m[2]);
  const numPart = (m[3] || '').trim().replace(/\s+/g, '');
  const subtitle = (m[4] || '').trim();

  // Require a number/letter identifier unless it is explicitly "Review Exercise" / "Revision Exercise" / "Miscellaneous Exercise" / "Chapter Test"
  if (!numPart && !NO_NUMBER_ALLOWED.has(prefix.toLowerCase())) {
    return null;
  }

  // If subtitle looks like a math question (e.g. "2x + 5" or starts with "1."), reject as heading
  if (subtitle && (/^\d+[.)]/.test(subtitle) || /\d+\s*[-+*/]\s*\d+/.test(subtitle))) {
    return null;
  }

  const formattedNum = numPart
    ? /^[a-z]$/i.test(numPart)
      ? numPart.toUpperCase()
      : numPart.replace(/([a-z])$/i, (c) => c.toUpperCase())
    : '';
  const formattedChapter = chapterPart
    ? chapterPart
        .replace(/^(?:chapter|unit)\s*(?:no\.?\s*)?/i, 'Chapter ')
        .replace(/\s+/g, ' ')
        .trim()
    : '';

  const core = [formattedChapter, prefix, formattedNum].filter(Boolean).join(' ');
  return subtitle ? `${core}: ${subtitle}` : core;
}

/**
 * Returns true if at least one problem carries a non-empty exercise heading.
 */
export function hasExerciseGroups(
  problems: ReadonlyArray<{ exercise?: string | null }>,
): boolean {
  return problems.some((p) => Boolean(p?.exercise?.trim()));
}

/**
 * Groups items in order by their `exercise` label without reordering questions.
 */
export function groupByExercise<T>(
  items: ReadonlyArray<T>,
  getExercise: (item: T) => string | undefined | null,
): ExerciseGroup<T>[] {
  const groups: ExerciseGroup<T>[] = [];
  for (const item of items) {
    const raw = (getExercise(item) || '').trim();
    const exercise = raw || null;
    const prev = groups[groups.length - 1];
    if (prev && prev.exercise === exercise) {
      prev.entries.push(item);
    } else {
      groups.push({
        key: `${groups.length}-${exercise ?? 'general'}`,
        exercise,
        entries: [item],
      });
    }
  }
  return groups;
}

export interface ParsedQuestionLabel {
  parentKey: string;
  parentLabel: string;
  partLabel: string | null;
  displayLabel: string;
  isPart: boolean;
}

export interface QuestionParentGroup<T> {
  key: string;
  parentKey: string;
  parentLabel: string;
  hasParts: boolean;
  entries: Array<{ item: T; parsed: ParsedQuestionLabel }>;
}

/**
 * Normalizes textbook question and sub-part labels into a compact, consistent form:
 * - "Q1 (a)", "Q1(a)", "Question 1 (a)", "Q1. (a)", "1(a)" -> parentLabel: "Q1", partLabel: "(a)", displayLabel: "Q1(a)"
 * - "Q2 (ii)", "Q2(ii)" -> parentLabel: "Q2", partLabel: "(ii)", displayLabel: "Q2(ii)"
 * - "Q3", "Question 3", "3" -> parentLabel: "Q3", partLabel: null, displayLabel: "Q3"
 * - "Example 1", "Def 1", "MCQ 1" -> kept cleanly as standalone labels
 */
export function parseQuestionPartLabel(
  rawLabel: string | undefined | null,
  fallbackIndex = 0,
): ParsedQuestionLabel {
  const clean = String(rawLabel ?? '')
    .trim()
    .replace(/\s+/g, ' ');

  if (!clean) {
    const label = `Q${fallbackIndex + 1}`;
    return {
      parentKey: label,
      parentLabel: label,
      partLabel: null,
      displayLabel: label,
      isPart: false,
    };
  }

  // Match "Q1 (a)", "Q1(a)", "Question 1.(b)", "Q2 (ii)", "1(a)", "Q1a"
  const qPartMatch = clean.match(
    /^(?:Q(?:uestion)?\.?\s*)?(\d+)[.:]?\s*(?:\(\s*([a-z]|[ivx]{1,5}|\d+)\s*\)|([a-h])\s*$)/i,
  );
  if (qPartMatch) {
    const num = qPartMatch[1];
    const partToken = (qPartMatch[2] || qPartMatch[3] || '').toLowerCase();
    const parentLabel = `Q${num}`;
    const partLabel = `(${partToken})`;
    return {
      parentKey: parentLabel,
      parentLabel,
      partLabel,
      displayLabel: `${parentLabel}${partLabel}`,
      isPart: true,
    };
  }

  // Match plain "Q1", "Question 1", "Q1."
  const qOnlyMatch = clean.match(/^(?:Q(?:uestion)?\.?\s*)(\d+)[.:]?$/i);
  if (qOnlyMatch) {
    const parentLabel = `Q${qOnlyMatch[1]}`;
    return {
      parentKey: parentLabel,
      parentLabel,
      partLabel: null,
      displayLabel: parentLabel,
      isPart: false,
    };
  }

  // Match standalone part like "(a)" or "(ii)"
  const partOnlyMatch = clean.match(/^\(\s*([a-z]|[ivx]{1,5})\s*\)$/i);
  if (partOnlyMatch) {
    const partLabel = `(${partOnlyMatch[1].toLowerCase()})`;
    const parentLabel = `Q${fallbackIndex + 1}`;
    return {
      parentKey: partLabel,
      parentLabel: partLabel,
      partLabel,
      displayLabel: partLabel,
      isPart: true,
    };
  }

  // Match "Example 1 (a)" or "MCQ 1 (b)"
  const namedPartMatch = clean.match(
    /^([A-Za-z][A-Za-z\s]*?\s*\d+)[.:]?\s*\(\s*([a-z]|[ivx]{1,5}|\d+)\s*\)$/i,
  );
  if (namedPartMatch) {
    const parentLabel = namedPartMatch[1].trim().replace(/\s+/g, ' ');
    const partLabel = `(${namedPartMatch[2].toLowerCase()})`;
    return {
      parentKey: parentLabel.toLowerCase(),
      parentLabel,
      partLabel,
      displayLabel: `${parentLabel}${partLabel}`,
      isPart: true,
    };
  }

  return {
    parentKey: clean.toLowerCase(),
    parentLabel: clean,
    partLabel: null,
    displayLabel: clean,
    isPart: false,
  };
}

/**
 * Groups consecutive items belonging to the same parent question (e.g., Q1(a), Q1(b), Q1(c))
 * while preserving exact original order. Standalone questions remain single-entry groups.
 */
export function groupByQuestionParent<T>(
  items: ReadonlyArray<T>,
  getLabel: (item: T) => string | undefined | null,
  getFallbackIndex: (item: T, pos: number) => number = (_, pos) => pos,
): QuestionParentGroup<T>[] {
  const groups: QuestionParentGroup<T>[] = [];
  for (let pos = 0; pos < items.length; pos++) {
    const item = items[pos];
    const parsed = parseQuestionPartLabel(getLabel(item), getFallbackIndex(item, pos));
    const prev = groups[groups.length - 1];
    if (
      prev &&
      prev.parentKey === parsed.parentKey &&
      (parsed.isPart || prev.entries.some((e) => e.parsed.isPart))
    ) {
      prev.entries.push({ item, parsed });
      prev.hasParts = true;
    } else {
      groups.push({
        key: `${groups.length}-${parsed.parentKey}`,
        parentKey: parsed.parentKey,
        parentLabel: parsed.parentLabel,
        hasParts: parsed.isPart,
        entries: [{ item, parsed }],
      });
    }
  }
  return groups;
}

/**
 * Returns true ONLY when the user or a specific question explicitly asks for
 * a definition or example (e.g. "Define prime numbers", "with an example",
 * "give an example", "what is a rational number", "definition of matrix").
 * Passive textbook boxes like "Definition: ..." or "Example 1: ..." return false
 * so uploaded exercises do not trigger unrequested definitions or examples.
 */
export function asksForExampleOrDefinition(rawText: string): boolean {
  const text = String(rawText ?? '').trim();
  if (!text) return false;
  return (
    /\b(?:define|defining)\b/i.test(text) ||
    /\b(?:give|show|write|provide|include|add|state|explain|with|using|list|need|want|please|plz)\b[^.\n]{0,40}\b(?:definitions?|examples?)\b/i.test(
      text,
    ) ||
    /\b(?:definitions?|examples?)\s+(?:and|&|with)\s+(?:definitions?|examples?)\b/i.test(text) ||
    /\b(?:meaning|concept)\s+of\b/i.test(text) ||
    /\bwhat\s+(?:is|are)\s+(?:meant\s+by|(?:a|an)\s+(?!number\b|sum\b|value\b|digit\b|fraction\b|percent\b|percentage\b|angle\b|triangle\b|side\b|length\b|width\b|height\b|radius\b|area\b|perimeter\b|volume\b|product\b|quotient\b|remainder\b|total\b)[a-z])/i.test(
      text,
    ) ||
    /^(?:definition|def\.?|example|examples)\s+(?:of|for)\s+[a-z]/im.test(text) ||
    /\b(?:with|and)\s+(?:an?\s+|two\s+|three\s+|\d+\s+)?examples?\b/i.test(text)
  );
}

/**
 * Returns true for passive textbook theory/definition/example lines (e.g.
 * "Definition: ...", "Theorem 1: ...", "Solved Example: ...", "Example 1: ...")
 * that are NOT numbered exercise questions asking the student to define/give an example.
 */
export function isPassiveTheoryOrExampleLine(rawLine: string): boolean {
  const trimmed = String(rawLine ?? '').trim();
  if (!trimmed) return false;
  if (/^(?:q(?:uestion)?\.?\s*\d+|\d+\s*[.)]|\([a-zivx]{1,4}\)\s+)/i.test(trimmed)) {
    return false;
  }
  if (asksForExampleOrDefinition(trimmed)) {
    return false;
  }
  return (
    /^(?:definition|definitions|def\.?|theorem|theorems|property|properties|concept|concepts|rule|rules|formula|formulas|law|axiom|note|notes|summary|key\s+points?|remember)\s*\d*\s*[:\-–—]/i.test(
      trimmed,
    ) ||
    /^(?:definition|definitions|theorem|theorems|property|properties|concept|concepts|notes?|summary|key\s+points?|solved\s+examples?|worked\s+examples?)\s*[:\-–—]?$/i.test(
      trimmed,
    ) ||
    /^(?:(?:solved|worked|practice|illustrative)\s+)?(?:example|ex\.?|e\.?\s*g\.?)\s*\d*(?:\s*\([a-zivx]+\))?\s*[:\-–—]/i.test(
      trimmed,
    )
  );
}

/**
 * Detects whether text contains an exercise heading or multiple numbered questions/parts.
 */
export function hasExerciseContent(rawText: string): boolean {
  const lines = String(rawText ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return false;

  const hasExerciseHeading = lines.some((l) => Boolean(detectExerciseHeading(l)));
  const hasQuestionLines = lines.some((l) =>
    /^(?:q(?:uestion)?\s*\d+|\d+\s*[.)]|\([a-zivx]{1,4}\)\s+)/i.test(l),
  );
  return hasExerciseHeading || (hasQuestionLines && lines.length >= 2);
}

/**
 * Detects when uploaded or pasted text is an exercise where unrequested definitions
 * and examples should NOT be added. Returns false when no exercise is present or when
 * the user explicitly asks for definitions/examples.
 */
export function isExerciseOnlyText(rawText: string): boolean {
  if (!hasExerciseContent(rawText)) return false;
  return !asksForExampleOrDefinition(rawText);
}
