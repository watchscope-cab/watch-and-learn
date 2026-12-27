export interface ExerciseGroup<T> {
  key: string;
  exercise: string | null;
  entries: T[];
}

const STANDALONE_HEADING_RE =
  /^(?:(chapter\s+\d+(?:\.\d+)?)\s*[-:·,]?\s*)?(exercise|ex\.?|practice\s+set|practice\s+exercise|review\s+exercise|miscellaneous\s+exercise|worksheet|section|part)(?:\s+([0-9]+(?:\.[0-9]+)*|[A-Z]|[IVX]{1,4}))?(?:\s*[-:–—]\s*(.+))?$/i;

const NO_NUMBER_ALLOWED = new Set([
  'review exercise',
  'miscellaneous exercise',
]);

function normalizeHeadingPrefix(rawPrefix: string): string {
  const lower = rawPrefix.trim().replace(/\s+/g, ' ').toLowerCase();
  if (lower === 'ex' || lower === 'ex.') return 'Exercise';
  if (lower === 'exercise') return 'Exercise';
  if (lower === 'practice set') return 'Practice Set';
  if (lower === 'practice exercise') return 'Practice Exercise';
  if (lower === 'review exercise') return 'Review Exercise';
  if (lower === 'miscellaneous exercise') return 'Miscellaneous Exercise';
  if (lower === 'worksheet') return 'Worksheet';
  if (lower === 'section') return 'Section';
  if (lower === 'part') return 'Part';
  return rawPrefix.trim();
}

/**
 * Detects a textbook exercise or section heading line such as:
 * "Exercise 1.1", "Ex. 2.3", "Practice Set 1.2", "Review Exercise",
 * "Worksheet 4", "Section A", "Part B: Word Problems".
 * Returns a normalized display label, or null when the line is a math question.
 */
export function detectExerciseHeading(rawLine: string): string | null {
  const trimmed = String(rawLine ?? '')
    .trim()
    .replace(/^#+\s*/, '')
    .replace(/^\*+(.+?)\*+$/, '$1')
    .replace(/\s+/g, ' ')
    .replace(/\.+$/, '')
    .trim();

  if (!trimmed || trimmed.length > 80) return null;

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
  const numPart = (m[3] || '').trim();
  const subtitle = (m[4] || '').trim();

  // Require a number/letter identifier unless it is explicitly "Review Exercise" / "Miscellaneous Exercise"
  if (!numPart && !NO_NUMBER_ALLOWED.has(prefix.toLowerCase())) {
    return null;
  }

  // If subtitle looks like a math question (e.g. "2x + 5" or starts with "1."), reject as heading
  if (subtitle && (/^\d+[.)]/.test(subtitle) || /\d+\s*[-+*/]\s*\d+/.test(subtitle))) {
    return null;
  }

  const formattedNum =
    numPart && /^[a-z]$/i.test(numPart) ? numPart.toUpperCase() : numPart;
  const formattedChapter = chapterPart
    ? chapterPart.replace(/^chapter/i, 'Chapter')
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
