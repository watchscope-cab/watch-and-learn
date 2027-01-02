export interface ExerciseGroup<T> {
  key: string;
  exercise: string | null;
  entries: T[];
}

const STANDALONE_HEADING_RE =
  /^(?:((?:chapter|unit)\s+(?:no\.?\s*)?\d+(?:\.\d+)?)\s*[-:·,]?\s*)?(exercise|ex\.?|self\s+practice|practice\s+set|practice\s+exercise|quick\s+practice|mental\s+math|review\s+exercise|revision\s+exercise|miscellaneous\s+exercise|chapter\s+test|test\s+yourself|assessment|drill|worksheet|section|part)(?:\s*(?:no\.?|[-:])?\s*([0-9]+(?:\.[0-9]+)*[A-Za-z]?|\d+\s*\([A-Za-z]\)|[A-Z]|[IVX]{1,4}))?(?:\s*[-:–—]\s*(.+))?$/i;

const NO_NUMBER_ALLOWED = new Set([
  'review exercise',
  'revision exercise',
  'miscellaneous exercise',
  'chapter test',
  'test yourself',
  'mental math',
]);

function normalizeHeadingPrefix(rawPrefix: string): string {
  const lower = rawPrefix.trim().replace(/\s+/g, ' ').toLowerCase();
  if (lower === 'ex' || lower === 'ex.') return 'Exercise';
  if (lower === 'exercise') return 'Exercise';
  if (lower === 'self practice') return 'Self Practice';
  if (lower === 'practice set') return 'Practice Set';
  if (lower === 'practice exercise') return 'Practice Exercise';
  if (lower === 'quick practice') return 'Quick Practice';
  if (lower === 'mental math') return 'Mental Math';
  if (lower === 'review exercise') return 'Review Exercise';
  if (lower === 'revision exercise') return 'Revision Exercise';
  if (lower === 'miscellaneous exercise') return 'Miscellaneous Exercise';
  if (lower === 'chapter test') return 'Chapter Test';
  if (lower === 'test yourself') return 'Test Yourself';
  if (lower === 'assessment') return 'Assessment';
  if (lower === 'drill') return 'Drill';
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
 * Normalizes textbook question and sub-part labels into a clean, consistent form:
 * - "Q1 (a)", "Q1(a)", "Question 1 (a)", "Q1. (a)", "1(a)", "Q1a" -> parentLabel: "Q1", partLabel: "(a)", displayLabel: "Q1 (a)"
 * - "Q1z", "Q1 (z)" -> parentLabel: "Q1", partLabel: "(z)", displayLabel: "Q1 (z)"
 * - "Q2 (ii)", "Q2(ii)" -> parentLabel: "Q2", partLabel: "(ii)", displayLabel: "Q2 (ii)"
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

  // Preserve batch document prefixes like "D1·Q1(a)" while normalizing the inner label
  const docPrefixMatch = clean.match(/^(D\d+\s*[·•]\s*)(.+)$/i);
  if (docPrefixMatch) {
    const docPrefix = docPrefixMatch[1].replace(/\s+/g, '');
    const inner = parseQuestionPartLabel(docPrefixMatch[2], fallbackIndex);
    return {
      parentKey: `${docPrefix.toLowerCase()}${inner.parentKey}`,
      parentLabel: `${docPrefix}${inner.parentLabel}`,
      partLabel: inner.partLabel,
      displayLabel: `${docPrefix}${inner.displayLabel}`,
      isPart: inner.isPart,
    };
  }

  // Match nested sub-parts like "Q1 (a)(i)", "Q1 (a) (ii)", "Question 1. (b)(x)", "1(a)(iii)"
  const qNestedPartMatch = clean.match(
    /^(?:Q(?:uestion)?\.?\s*)?(\d+)[.:]?\s*\(\s*([a-z]|[ivxlc]{1,6}|\d+)\s*\)\s*\(\s*([a-z]|[ivxlc]{1,6}|\d+)\s*\)[.:]?$/i,
  );
  if (qNestedPartMatch) {
    const num = qNestedPartMatch[1];
    const outerToken = qNestedPartMatch[2].toLowerCase();
    const innerToken = qNestedPartMatch[3].toLowerCase();
    const parentLabel = `Q${num}`;
    const partLabel = `(${outerToken})(${innerToken})`;
    return {
      parentKey: parentLabel,
      parentLabel,
      partLabel,
      displayLabel: `${parentLabel} ${partLabel}`,
      isPart: true,
    };
  }

  // Match "Q1 (a)", "Q1(a)", "Question 1.(b)", "Q2 (ii)", "1(a)", "Q1a" through "Q1z"
  const qPartMatch = clean.match(
    /^(?:Q(?:uestion)?\.?\s*)?(\d+)[.:]?\s*(?:\(\s*([a-z]|[ivxlc]{1,6}|\d+)\s*\)|([a-z])\s*)$/i,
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
      displayLabel: `${parentLabel} ${partLabel}`,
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

  // Match standalone part like "(a)" .. "(z)" or "(ii)"
  const partOnlyMatch = clean.match(/^\(\s*([a-z]|[ivxlc]{1,6}|\d+)\s*\)$/i);
  if (partOnlyMatch) {
    const partLabel = `(${partOnlyMatch[1].toLowerCase()})`;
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
    /^([A-Za-z][A-Za-z\s]*?\s*\d+)[.:]?\s*\(\s*([a-z]|[ivxlc]{1,6}|\d+)\s*\)$/i,
  );
  if (namedPartMatch) {
    const parentLabel = namedPartMatch[1].trim().replace(/\s+/g, ' ');
    const partLabel = `(${namedPartMatch[2].toLowerCase()})`;
    return {
      parentKey: parentLabel.toLowerCase(),
      parentLabel,
      partLabel,
      displayLabel: `${parentLabel} ${partLabel}`,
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
 * Returns the normalized question/sub-part label string (e.g. "Q1 (a)", "Q1 (z)", "Q2").
 */
export function normalizeQuestionPartLabel(
  rawLabel: string | undefined | null,
  fallbackIndex = 0,
): string {
  return parseQuestionPartLabel(rawLabel, fallbackIndex).displayLabel;
}

/**
 * Strips any redundant leading "Q1 (a)", "Question 1 (a)", or "(a)" prefix from a
 * question body so combining the label with the body never produces "Q1 (a) (a) 2+3".
 */
export function stripLeadingQuestionPartPrefix(
  rawLabel: string | undefined | null,
  question: string,
  fallbackIndex = 0,
): string {
  const raw = String(question ?? '').trim();
  if (!raw) return '';
  const parsed = parseQuestionPartLabel(rawLabel, fallbackIndex);
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  let cleaned = raw;
  // Remove leading full label like "Q1 (a)", "Q1 (a)(i)", or "Question 1. (a) (ii)"
  if (parsed.isPart && parsed.partLabel) {
    const nestedTokens = Array.from(parsed.partLabel.matchAll(/\(([^)]+)\)/g)).map((m) => m[1]);
    const qNumMatch = parsed.parentLabel.match(/^Q(\d+)$/i);
    if (qNumMatch && nestedTokens.length > 1) {
      const num = qNumMatch[1];
      const tokenPattern = nestedTokens.map((t) => `\\(\\s*${esc(t)}\\s*\\)`).join('\\s*');
      const fullNestedRe = new RegExp(
        `^(?:Q(?:uestion)?\\.?\\s*)?${esc(num)}[.:]?\\s*${tokenPattern}[.:]?\\s*`,
        'i',
      );
      cleaned = cleaned.replace(fullNestedRe, '').trim();
      const directNestedRe = new RegExp(`^${tokenPattern}[.:]?\\s+`, 'i');
      cleaned = cleaned.replace(directNestedRe, '').trim();
      const lastToken = nestedTokens[nestedTokens.length - 1];
      const trailingLeafRe = new RegExp(`^\\(\\s*${esc(lastToken)}\\s*\\)[.:]?\\s+`, 'i');
      cleaned = cleaned.replace(trailingLeafRe, '').trim();
    } else if (qNumMatch) {
      const num = qNumMatch[1];
      const partToken = parsed.partLabel.replace(/[()]/g, '');
      const fullRe = new RegExp(
        `^(?:Q(?:uestion)?\\.?\\s*)?${esc(num)}[.:]?\\s*\\(\\s*${esc(partToken)}\\s*\\)[.:]?\\s*`,
        'i',
      );
      cleaned = cleaned.replace(fullRe, '').trim();
    }
    if (nestedTokens.length === 1) {
      const bareToken = nestedTokens[0];
      // Also strip leading "(a) " directly on single-line body
      const directPartRe = new RegExp(`^\\(\\s*${esc(bareToken)}\\s*\\)[.:]?\\s+`, 'i');
      cleaned = cleaned.replace(directPartRe, '').trim();
      // Or on a second line after a short stem like "Solve:\n(a) 2+3" -> "Solve: 2+3"
      const multilinePartRe = new RegExp(`\\n\\s*\\(\\s*${esc(bareToken)}\\s*\\)[.:]?\\s+`, 'i');
      cleaned = cleaned.replace(multilinePartRe, ' ').trim();
    }
  } else {
    const qNumMatch = parsed.parentLabel.match(/^Q(\d+)$/i);
    if (qNumMatch) {
      const num = qNumMatch[1];
      const qRe = new RegExp(`^(?:Q(?:uestion)?\\.?\\s*${esc(num)}[.:]?\\s+|${esc(num)}[.)]\\s+)`, 'i');
      cleaned = cleaned.replace(qRe, '').trim();
    }
  }
  return cleaned.replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim() || raw;
}

/**
 * Formats a question in full readable form including its parent number and part label,
 * e.g. "Q1 (a) 2+3" or "Q2 5+7". Never duplicates an already-present prefix.
 */
export function formatFullQuestionText(
  rawLabel: string | undefined | null,
  question: string,
  fallbackIndex = 0,
): string {
  const parsed = parseQuestionPartLabel(rawLabel, fallbackIndex);
  const body = stripLeadingQuestionPartPrefix(rawLabel, question, fallbackIndex);
  if (!body) return parsed.displayLabel;
  return `${parsed.displayLabel} ${body}`.trim();
}

const ROMAN_VALUES: Record<string, number> = {
  i: 1,
  v: 5,
  x: 10,
  l: 50,
  c: 100,
};

function romanToNumber(token: string): number | null {
  const s = token.toLowerCase();
  if (!/^[ivxlc]+$/.test(s)) return null;
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const cur = ROMAN_VALUES[s[i]] || 0;
    const next = ROMAN_VALUES[s[i + 1]] || 0;
    total += cur < next ? -cur : cur;
  }
  return total > 0 ? total : null;
}

export interface InlineSubPart {
  token: string;
  partLabel: string;
  body: string;
}

export interface SplitInlineSubPartsResult {
  stem: string;
  parts: InlineSubPart[];
}

const INLINE_SUB_PART_TOKEN_RE =
  /(?:^|(?<=[\s:;,.\n]))(\((?:xx|xix|xviii|xvii|xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i|[a-zA-Z])\)|(?:xx|xix|xviii|xvii|xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i|[a-zA-Z])\)|(?:xx|xix|xviii|xvii|xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i|[a-zA-Z])\.)(?=\s+)/g;

function getSubPartStyle(rawToken: string): 'paren' | 'rparen' | 'dot' {
  if (rawToken.startsWith('(')) return 'paren';
  if (rawToken.endsWith(')')) return 'rparen';
  return 'dot';
}

function matchesSequentialProgression(tokens: string[]): boolean {
  if (tokens.length < 2) return false;
  // Test Roman progression first when starting with "i" (e.g. i, ii, iii, iv, v)
  const asRomans = tokens.map((t) => romanToNumber(t));
  if (asRomans.every((n): n is number => n !== null && n >= 1 && n <= 20)) {
    const romanSequential = asRomans.every((n, idx) => idx === 0 || n === asRomans[idx - 1] + 1);
    if (romanSequential) return true;
  }
  // Test alphabetical progression (a, b, c, ..., z)
  if (tokens.every((t) => /^[a-z]$/.test(t))) {
    const codes = tokens.map((t) => t.charCodeAt(0));
    if (codes.every((c, idx) => idx === 0 || c === codes[idx - 1] + 1)) {
      return true;
    }
  }
  return false;
}

/**
 * Splits a single line containing 2 or more inline sub-parts (e.g.
 * "Solve: (a) 2x + 4 = 10  (b) 3y - 1 = 8" or "(i) 3 + 4  (ii) 5 * 6")
 * into its parent stem and ordered individual sub-parts.
 * Requires matching delimiter style and sequential progression to avoid false positives.
 */
export function splitInlineSubParts(rawText: string): SplitInlineSubPartsResult | null {
  const text = String(rawText ?? '').trim();
  if (!text) return null;

  const hits: Array<{
    start: number;
    end: number;
    rawToken: string;
    bare: string;
    style: 'paren' | 'rparen' | 'dot';
    isUpper: boolean;
  }> = [];

  INLINE_SUB_PART_TOKEN_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = INLINE_SUB_PART_TOKEN_RE.exec(text)) !== null) {
    const rawToken = m[1].trim();
    const offset = m[0].indexOf(rawToken);
    const start = m.index + offset;
    const end = m.index + m[0].length;
    const bareRaw = rawToken.replace(/^[(\s]+|[).\s]+$/g, '');
    const bare = bareRaw.toLowerCase();

    // Ignore Latin abbreviations like "e.g." and "i.e."
    const afterToken = text.slice(end).trimStart();
    if ((bare === 'e' && /^g\./i.test(afterToken)) || (bare === 'i' && /^e\./i.test(afterToken))) {
      continue;
    }
    // Ignore function calls or multiplication glued directly like "f(a)" or "2(a)"
    if (rawToken.startsWith('(') && start > 0 && /[A-Za-z0-9]/.test(text[start - 1])) {
      continue;
    }
    // Ignore dot labels glued to a preceding character like "Fig.a."
    if (rawToken.endsWith('.') && start > 0 && !/[\s\n:;,;]/.test(text[start - 1])) {
      continue;
    }

    hits.push({
      start,
      end,
      rawToken,
      bare,
      style: getSubPartStyle(rawToken),
      isUpper: /[A-Z]/.test(bareRaw),
    });
  }

  if (hits.length < 2) return null;

  // Prefer the first contiguous sequential run sharing the same delimiter style
  let chosen: typeof hits | null = null;
  for (let i = 0; i < hits.length; i++) {
    const run = [hits[i]];
    for (let j = i + 1; j < hits.length; j++) {
      if (hits[j].style !== hits[i].style) continue;
      if (hits[j].isUpper !== hits[i].isUpper) continue;
      const candidateTokens = [...run.map((h) => h.bare), hits[j].bare];
      if (matchesSequentialProgression(candidateTokens)) {
        run.push(hits[j]);
      }
    }
    if (run.length >= 2) {
      chosen = run;
      break;
    }
  }

  if (!chosen || chosen.length < 2) return null;

  const stem = text.slice(0, chosen[0].start).trim().replace(/[:;,\s]+$/, '').trim();
  const parts: InlineSubPart[] = [];
  for (let i = 0; i < chosen.length; i++) {
    const nextStart = i + 1 < chosen.length ? chosen[i + 1].start : text.length;
    const body = text
      .slice(chosen[i].end, nextStart)
      .trim()
      .replace(/[;,]+$/, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!body) continue;
    parts.push({
      token: chosen[i].bare,
      partLabel: `(${chosen[i].bare})`,
      body,
    });
  }

  if (parts.length < 2) return null;

  // Do not split multiple-choice questions like "Which is prime? (A) 4 (B) 6 (C) 7 (D) 9"
  const looksLikeMcq =
    /\?$/.test(stem) &&
    chosen[0].isUpper &&
    chosen[0].bare === 'a' &&
    parts.length >= 3 &&
    parts.length <= 5 &&
    parts.every((p) => p.body.length <= 45);
  if (looksLikeMcq) return null;

  return {
    stem,
    parts,
  };
}

function getSubPartSortRank(partLabel: string | null): { kind: number; num: number; text: string } {
  if (!partLabel) return { kind: 0, num: 0, text: '' };
  const token = partLabel.replace(/[()]/g, '').trim().toLowerCase();
  if (/^\d+$/.test(token)) {
    return { kind: 1, num: Number(token), text: token };
  }
  if (/^[a-z]$/.test(token)) {
    return { kind: 2, num: token.charCodeAt(0) - 96, text: token };
  }
  const roman = romanToNumber(token);
  if (roman !== null) {
    return { kind: 3, num: roman, text: token };
  }
  return { kind: 4, num: 0, text: token };
}

function getParentSortNumber(parentKey: string): number | null {
  const m = parentKey.match(/^(?:d\d+[·•])?q(\d+)$/i);
  return m ? Number(m[1]) : null;
}

/**
 * Orders items strictly within each exercise group so ALL sub-parts of a parent question
 * stay together in ascending order (e.g., Q1 (a), Q1 (b), ..., Q1 (z)) before moving to Q2.
 * Never mixes items across different exercises.
 */
export function sortExerciseProblemsByQuestionAndPart<T>(
  items: ReadonlyArray<T>,
  getExercise: (item: T) => string | undefined | null,
  getLabel: (item: T) => string | undefined | null,
): T[] {
  if (items.length <= 1) return [...items];

  const exOrder: string[] = [];
  const exBuckets = new Map<string, Array<{ item: T; originalIdx: number; parsed: ParsedQuestionLabel }>>();

  items.forEach((item, originalIdx) => {
    const exKey = (getExercise(item) || '').trim().toLowerCase();
    if (!exBuckets.has(exKey)) {
      exOrder.push(exKey);
      exBuckets.set(exKey, []);
    }
    const parsed = parseQuestionPartLabel(getLabel(item), originalIdx);
    exBuckets.get(exKey)!.push({ item, originalIdx, parsed });
  });

  const result: T[] = [];

  for (const exKey of exOrder) {
    const bucket = exBuckets.get(exKey)!;
    const parentFirstPos = new Map<string, number>();
    const parentHasNumber = new Map<string, number | null>();

    const parentUsesRoman = new Map<string, boolean>();

    for (const entry of bucket) {
      if (!parentFirstPos.has(entry.parsed.parentKey)) {
        parentFirstPos.set(entry.parsed.parentKey, entry.originalIdx);
        parentHasNumber.set(entry.parsed.parentKey, getParentSortNumber(entry.parsed.parentKey));
      }
      const token = (entry.parsed.partLabel || '').replace(/[()]/g, '').trim().toLowerCase();
      if (token.length >= 2 && romanToNumber(token) !== null) {
        parentUsesRoman.set(entry.parsed.parentKey, true);
      }
    }

    // Group entries by parent key so e.g. Q1 (a) .. Q1 (z) always stay together before Q2
    const hasInterleavedSameParent = bucket.some((entry, idx) => {
      if (idx === 0) return false;
      const prevKey = bucket[idx - 1].parsed.parentKey;
      if (prevKey === entry.parsed.parentKey) return false;
      return bucket.slice(0, idx - 1).some((b) => b.parsed.parentKey === entry.parsed.parentKey);
    });

    const sorted = [...bucket].sort((a, b) => {
      const aNum = parentHasNumber.get(a.parsed.parentKey) ?? null;
      const bNum = parentHasNumber.get(b.parsed.parentKey) ?? null;

      if (a.parsed.parentKey !== b.parsed.parentKey) {
        if (aNum !== null && bNum !== null && hasInterleavedSameParent) {
          return aNum - bNum;
        }
        if (aNum !== null && bNum !== null) {
          if (aNum !== bNum) return aNum - bNum;
        }
        const firstA = parentFirstPos.get(a.parsed.parentKey) ?? a.originalIdx;
        const firstB = parentFirstPos.get(b.parsed.parentKey) ?? b.originalIdx;
        return firstA - firstB;
      }

      const aSegments = a.parsed.partLabel
        ? Array.from(a.parsed.partLabel.matchAll(/\(([^)]+)\)/g)).map((m) => `(${m[1]})`)
        : [];
      const bSegments = b.parsed.partLabel
        ? Array.from(b.parsed.partLabel.matchAll(/\(([^)]+)\)/g)).map((m) => `(${m[1]})`)
        : [];

      if (aSegments.length > 1 || bSegments.length > 1) {
        const minLen = Math.min(aSegments.length, bSegments.length);
        for (let i = 0; i < minLen; i++) {
          const rA = getSubPartSortRank(aSegments[i]);
          const rB = getSubPartSortRank(bSegments[i]);
          if (i > 0) {
            const aRom = romanToNumber(aSegments[i].replace(/[()]/g, ''));
            const bRom = romanToNumber(bSegments[i].replace(/[()]/g, ''));
            if (aRom !== null && bRom !== null && aRom !== bRom) {
              return aRom - bRom;
            }
          }
          if (rA.kind !== rB.kind) return rA.kind - rB.kind;
          if (rA.num !== rB.num) return rA.num - rB.num;
        }
        if (aSegments.length !== bSegments.length) return aSegments.length - bSegments.length;
        return a.originalIdx - b.originalIdx;
      }

      if (parentUsesRoman.get(a.parsed.parentKey)) {
        const aRoman = a.parsed.partLabel ? romanToNumber(a.parsed.partLabel.replace(/[()]/g, '')) : null;
        const bRoman = b.parsed.partLabel ? romanToNumber(b.parsed.partLabel.replace(/[()]/g, '')) : null;
        if (aRoman !== null && bRoman !== null) {
          return aRoman - bRoman;
        }
      }

      const rankA = getSubPartSortRank(a.parsed.partLabel);
      const rankB = getSubPartSortRank(b.parsed.partLabel);
      if (rankA.kind !== rankB.kind) {
        return rankA.kind - rankB.kind;
      }
      if (rankA.num !== rankB.num) return rankA.num - rankB.num;
      return a.originalIdx - b.originalIdx;
    });

    for (const entry of sorted) {
      result.push(entry.item);
    }
  }

  return result;
}

/**
 * Groups consecutive items belonging to the same parent question (e.g., Q1 (a), Q1 (b), Q1 (c))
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
 * Returns true when an exercise question/sub-part asks for a theoretical answer
 * (e.g. Define..., What is/are..., State..., Differentiate..., List properties...,
 * True or False..., Fill in the blank..., Give reason/Why...).
 */
export function isTheoreticalExerciseQuestion(rawText: string): boolean {
  const text = String(rawText ?? '').trim();
  if (!text) return false;
  return (
    asksForExampleOrDefinition(text) ||
    /\b(?:differentiate|distinguish)\b/i.test(text) ||
    /\bdifference\s+between\b/i.test(text) ||
    /\btrue\s+or\s+false\b/i.test(text) ||
    /\bfill\s+in\s+the\s+blanks?\b/i.test(text) ||
    /\bgive\s+(?:a\s+|two\s+|three\s+|\d+\s+)?reasons?\b/i.test(text) ||
    /\bexplain\s+(?:why|the|how|briefly|in\s+your\s+own\s+words)\b/i.test(text) ||
    /\bstate\s+(?:the|any|two|three|\d+|whether|why|what)\b/i.test(text) ||
    /\b(?:list|name|write|mention|enumerate)\s+(?:any\s+|the\s+|two\s+|three\s+|four\s+|\d+\s+)?(?:types?|kinds?|properties|characteristics|features|laws?|rules?|theorems?|conditions?|parts?|uses?|examples?|differences?)\b/i.test(
      text,
    ) ||
    /\bshort\s+note\s+on\b/i.test(text) ||
    /\bclassify\s+(?:the\s+following|each|these)\b/i.test(text)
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
 * and examples should NOT be added. Returns false only when no exercise is present
 * or when the user explicitly requests definitions/examples for the whole task.
 */
export function isExerciseOnlyText(rawText: string): boolean {
  if (!hasExerciseContent(rawText)) return false;
  return !explicitlyRequestsDefinitionsOrExamples(rawText);
}

/**
 * Returns true ONLY when the user explicitly asked for definitions or examples
 * for the request as a whole — NOT merely because a numbered question inside an
 * uploaded/pasted exercise happens to ask "Define X".
 */
export function explicitlyRequestsDefinitionsOrExamples(rawText: string): boolean {
  const text = String(rawText ?? '').trim();
  if (!text) return false;
  if (!hasExerciseContent(text)) {
    return asksForExampleOrDefinition(text);
  }
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const instructionLines = lines.filter(
    (l) =>
      !detectExerciseHeading(l) &&
      !/^(?:q(?:uestion)?\.?\s*\d+|\d+\s*[.)]|\([a-zivx]{1,4}\)\s+)/i.test(l),
  );
  return instructionLines.some((l) => asksForExampleOrDefinition(l));
}

/**
 * Detects textbook labels for passive/unrequested examples, definitions, notes, or theory boxes.
 */
export function isUnrequestedExampleOrDefLabel(label: string): boolean {
  return /^(?:(?:solved|worked|practice|illustrative|extra|sample|additional)\s+)?(?:example|ex\.?|illustration|def\.?|definition|theorem|corollary|lemma|property|concept|rule|note|remark|tip|summary|key\s+points?|remember|try\s+these|formula)\b/i.test(
    String(label || '').trim(),
  );
}

/**
 * Strictly removes passive/unrequested definitions, explanations, Urdu theory,
 * key formulas, and worked examples from exercise solve data unless the user
 * explicitly asked for definitions/examples (or a specific question literally asks
 * for a definition or example).
 */
export function stripUnrequestedExerciseTheory<
  T extends {
    exercise?: string;
    questionNumber?: string;
    kind?: 'problem' | 'topic';
    question?: string;
    definition?: string;
    definitionUr?: string;
    explanation?: string;
    explanationUr?: string;
    keyFormula?: string;
  },
>(
  problems: T[],
  opts?: { forceExerciseStrict?: boolean; allowAllTheory?: boolean },
): T[] {
  if (!Array.isArray(problems) || problems.length === 0) return [];
  if (opts?.allowAllTheory) return problems;

  const hasExerciseItems = problems.some(
    (p) =>
      Boolean(String(p.exercise || '').trim()) ||
      /^q(?:uestion)?\s*\d/i.test(String(p.questionNumber || '').trim()),
  );
  if (!opts?.forceExerciseStrict && !hasExerciseItems) {
    return problems;
  }

  const filtered = problems.filter((p) => {
    const qText = String(p.question || '');
    const qLabel = String(p.questionNumber || '').trim();
    if (asksForExampleOrDefinition(qText)) return true;
    if (isUnrequestedExampleOrDefLabel(qLabel)) return false;
    // Keep numbered exercise questions (e.g. Q1, Q1 (a)) even if the model mistakenly tagged kind: 'topic' —
    // their extra definition/explanation/keyFormula fields will be stripped right below.
    if (/^q(?:uestion)?\.?\s*\d/i.test(qLabel)) return true;
    if (p.kind === 'topic') return false;
    return true;
  });

  const target = filtered.length > 0 ? filtered : problems;
  return target.map((p) => {
    if (asksForExampleOrDefinition(String(p.question || ''))) {
      return p;
    }
    const cleaned = { ...p, kind: 'problem' as const };
    delete cleaned.definition;
    delete cleaned.definitionUr;
    delete cleaned.explanation;
    delete cleaned.explanationUr;
    delete cleaned.keyFormula;
    return cleaned;
  });
}

/**
 * Returns true for non-question textbook clutter that OCR/PDF extraction often emits
 * on separate lines: page numbers, running headers/footers, copyright lines, marks/time
 * metadata, chapter banners, answer-key headings, or bare instruction headings.
 */
export function isNonQuestionNoiseLine(rawLine: string): boolean {
  const line = String(rawLine ?? '').trim().replace(/\s+/g, ' ');
  if (!line) return true;
  // Bare page numbers or "Page 12" / "p. 12" / "- 12 -" / "Page 2 of 4"
  if (/^(?:[-–—•*·]\s*)?\d{1,4}(?:\s*[-–—•*·])?$/.test(line)) return true;
  if (/^(?:page|pg\.?|p\.?)\s*\d+(?:\s*(?:of|\/)\s*\d+)?$/i.test(line)) return true;
  // Pure punctuation / divider lines
  if (/^[\s\-–—_=*~•·.|:;/\\()[\]{}]+$/.test(line)) return true;
  // Copyright / publisher footers / metadata rows
  if (/^(?:©|copyright\b|all rights reserved\b|printed\s+(?:in|at|by)\b|isbn\b|oxford\b|cambridge\b|punjab\s+textbook\b|sindh\s+textbook\b|national\s+book\s+foundation\b)/i.test(line)) {
    return true;
  }
  if (/^\(c\)\s*(?:(?:19|20)\d{2}\b|copyright\b|all rights reserved\b|.{0,60}\b(?:press|publish\w*|inc\.?|ltd\.?|pvt\.?|llc|university|foundation|textbook)\b)/i.test(line)) {
    return true;
  }
  if (/^(?:name|date|roll\s*no\.?|class|section|subject|time(?:\s+allowed)?|max\.?\s*marks|total\s+marks|marks|teacher'?s?\s+sign(?:ature)?|student'?s?\s+name)\s*[:_]/i.test(line)) {
    return true;
  }
  // Bare chapter/unit/answer/hint headers (without an actual question body)
  if (/^(?:chapter|unit|lesson|module|topic)\s*\d*(?:\.\d+)?(?:\s*[:\-–—]\s*[^=?+×÷*/^√]{0,60})?$/i.test(line)) {
    return true;
  }
  if (/^(?:answers?|answer\s+key|solutions?|hints?|instructions?|directions?|general\s+instructions?|level\s+\d+|basic\s+level|intermediate\s+level|advanced\s+level|challenge|mental\s+math(?:s)?|self[\s-]check|warm[\s-]up|quick\s+check)\s*[:\-–—]?$/i.test(line)) {
    return true;
  }
  // Bare unnumbered instruction headings (ending in ":" or referencing "following"/"below")
  // Never drop real word-problem sentences like "Find the smaller integer."
  if (
    !/\d/.test(line) &&
    !/[=+×÷*/^√<>≤≥]/.test(line) &&
    /^(?:please\s+)?(?:solve|answer|find|evaluate|simplify|calculate|compute|factor(?:ize|ise)?|expand|express|convert|write|state|show|prove|verify|determine|complete|match|fill\s+in|choose|select|tick|circle|underline|identify|classify|list|give|work\s+out|use\s+the|read\s+the|refer\s+to|study\s+the|look\s+at)\b/i.test(
      line,
    ) &&
    (/:\s*$/.test(line) && line.length <= 100 ||
      (/\b(?:following|below|these\s+questions|given\s+below|each\s+of\s+the\s+following)\b/i.test(
        line,
      ) &&
        line.length <= 100 &&
        /[:.]$/.test(line)))
  ) {
    return true;
  }
  return false;
}

/**
 * Returns true when a numbered parent row (e.g. "Q3") holds only an introductory
 * instruction like "Simplify the following:" while actual sub-parts Q3 (a), Q3 (b) exist.
 */
export function isParentInstructionOnlyText(rawQuestion: string): boolean {
  const text = String(rawQuestion ?? '').trim().replace(/\s+/g, ' ');
  if (!text) return true;
  if (/[=+×÷*/^√<>≤≥]/.test(text) || /\d/.test(text)) return false;
  if (/:\s*$/.test(text) && text.length <= 120) return true;
  return /^(?:solve|answer|find|evaluate|simplify|calculate|compute|factor(?:ize|ise)?|expand|express|convert|write|state|draw|classify|determine|work\s+out|do|attempt|reduce|change|round)\b.{0,80}\b(?:following|below|each|these|given)\b\.?$/i.test(
    text,
  );
}

/**
 * Removes duplicate questions (e.g. from overlapping multi-page scans), drops bare
 * noise/heading rows, and removes instruction-only parent rows when their sub-parts
 * (e.g. Q3 (a), Q3 (b)) are already present.
 */
export function deduplicateExerciseProblems<
  T extends {
    exercise?: string;
    questionNumber?: string;
    question?: string;
    answer?: string;
    steps?: unknown[];
  },
>(problems: T[]): T[] {
  if (!Array.isArray(problems) || problems.length <= 1) return problems ? [...problems] : [];

  // 1. Collect parent keys that have at least one real sub-part in the same exercise
  const parentsWithParts = new Set<string>();
  for (let i = 0; i < problems.length; i++) {
    const p = problems[i];
    const exKey = String(p.exercise || '').trim().toLowerCase();
    const parsed = parseQuestionPartLabel(p.questionNumber, i);
    if (parsed.isPart && parsed.partLabel && parsed.parentKey !== parsed.partLabel) {
      parentsWithParts.add(`${exKey}||${parsed.parentKey}`);
    }
  }

  // 2. Drop noise rows and instruction-only parent rows that already have sub-parts
  const cleaned: Array<{ item: T; exKey: string; displayLabel: string; normQ: string; hasSolution: boolean }> = [];
  for (let i = 0; i < problems.length; i++) {
    const p = problems[i];
    const qRaw = String(p.question || '').trim();
    const exKey = String(p.exercise || '').trim().toLowerCase();
    const parsed = parseQuestionPartLabel(p.questionNumber, i);
    const hasSolution = Boolean(
      String(p.answer || '').trim() && Array.isArray(p.steps) && p.steps.length > 0,
    );

    if (!hasSolution && (!qRaw || isNonQuestionNoiseLine(qRaw) || Boolean(detectExerciseHeading(qRaw)))) {
      continue;
    }

    if (
      !parsed.isPart &&
      parentsWithParts.has(`${exKey}||${parsed.parentKey}`) &&
      (!hasSolution || isParentInstructionOnlyText(qRaw)) &&
      isParentInstructionOnlyText(qRaw)
    ) {
      continue;
    }

    const normQ = qRaw.toLowerCase().replace(/\s+/g, ' ').replace(/[.,;:]+$/, '');
    cleaned.push({
      item: p,
      exKey,
      displayLabel: parsed.displayLabel.toLowerCase(),
      normQ,
      hasSolution,
    });
  }

  if (cleaned.length === 0) return [...problems];

  // 3. Deduplicate exact duplicate entries within the same exercise
  const seenByLabelAndText = new Map<string, number>();
  const seenByText = new Map<string, number>();
  const deduped: typeof cleaned = [];

  for (const entry of cleaned) {
    const exactKey = `${entry.exKey}||${entry.displayLabel}||${entry.normQ}`;
    const existingExactIdx = seenByLabelAndText.get(exactKey);
    if (existingExactIdx !== undefined) {
      if (entry.hasSolution && !deduped[existingExactIdx].hasSolution) {
        deduped[existingExactIdx] = entry;
      }
      continue;
    }

    // Also drop duplicate identical question text inside the same exercise when one is already solved or shares the same label
    if (entry.normQ.length >= 4) {
      const textKey = `${entry.exKey}||${entry.normQ}`;
      const existingTextIdx = seenByText.get(textKey);
      if (existingTextIdx !== undefined) {
        const prev = deduped[existingTextIdx];
        if (prev.displayLabel === entry.displayLabel || !entry.displayLabel) {
          if (entry.hasSolution && !prev.hasSolution) {
            deduped[existingTextIdx] = entry;
          }
          continue;
        }
      } else {
        seenByText.set(textKey, deduped.length);
      }
    }

    seenByLabelAndText.set(exactKey, deduped.length);
    deduped.push(entry);
  }

  return deduped.map((e) => e.item);
}
