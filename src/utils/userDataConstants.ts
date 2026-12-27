import type {
  BoardFontSize,
  BoardPattern,
  BoardTheme,
  DifficultyLevel,
  MathSolution,
  PracticeProblem,
  SolverHistoryEntry,
  WorkspaceTab,
} from '../types/math';

// Constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const ID_MAX_LENGTH = 128;
export const TOPIC_ID_MAX_LENGTH = 80;
export const LABEL_MAX_LENGTH = 200;
export const SAVED_AT_MAX_LENGTH = 40;
export const PROMPT_MAX_LENGTH = 1000;
export const PLACEHOLDER_MAX_LENGTH = 200;
export const HINT_MAX_LENGTH = 500;
export const MAX_COMPLETED_IDS = 500;
export const MAX_BOARD_PROBLEMS = 30;
export const MAX_HISTORY_ENTRIES = 12;
export const MAX_CUSTOM_PROBLEMS_LOAD = 100;
export const MAX_CUSTOM_ANSWERS = 20;
export const MAX_STEPS_PER_PROBLEM = 40;
export const MAX_INDEX_VALUE = 200;
export const STEP_TEXT_MAX_LENGTH = 500;
export const QUESTION_TEXT_MAX_LENGTH = 1200;
export const ANSWER_TEXT_MAX_LENGTH = 500;

const VALID_THEMES = new Set<BoardTheme>(['whiteboard', 'chalkboard']);
const VALID_PATTERNS = new Set<BoardPattern>(['plain', 'grid', 'lined']);
const VALID_FONT_SIZES = new Set<BoardFontSize>(['sm', 'md', 'lg']);
const VALID_TABS = new Set<WorkspaceTab>([
  'home',
  'topics',
  'practice',
  'solver',
  'figures',
  'classroom',
]);
const VALID_DIFFICULTIES = new Set<DifficultyLevel>([
  'Foundation',
  'Intermediate',
  'Challenge',
]);

export interface SanitizedWorkspaceFields {
  uid: string;
  theme: BoardTheme;
  pattern: BoardPattern;
  fontSize: BoardFontSize;
  activeTab: WorkspaceTab;
  selectedTopicId: string;
  completedProblemIds: string[];
  boardSourceLabel: string;
  activeProblemIndex: number;
  visibleStepCount: number;
  boardDefaultShowList: boolean;
  boardStartUnsolved: boolean;
  boardProblems: MathSolution[];
}

export interface SanitizedSolverHistoryFields {
  uid: string;
  entryId: string;
  label: string;
  savedAt: string;
  problems: MathSolution[];
}

export interface SanitizedCustomProblemFields {
  uid: string;
  problemId: string;
  topicId: string;
  difficulty: DifficultyLevel;
  prompt: string;
  placeholder: string;
  acceptedAnswers: string[];
  hint: string;
  solution: MathSolution;
}

function clampString(value: unknown, maxLen: number): string {
  return String(value ?? '').slice(0, maxLen);
}

function clampInt(value: unknown, min: number, max: number): number {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export function sanitizeDocId(rawId: string, fallbackPrefix = 'item'): string {
  const cleaned = String(rawId ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, ID_MAX_LENGTH);
  if (cleaned.length >= 1 && ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}_${Date.now()}`.slice(0, ID_MAX_LENGTH);
}

export function sanitizeMathSolution(raw: MathSolution): MathSolution {
  const safeSteps = (Array.isArray(raw.steps) ? raw.steps : [])
    .slice(0, MAX_STEPS_PER_PROBLEM)
    .map((s) => ({
      lhs: clampString(s?.lhs, STEP_TEXT_MAX_LENGTH),
      op: clampString(s?.op, 24),
      rhs: clampString(s?.rhs, STEP_TEXT_MAX_LENGTH),
      note: clampString(s?.note, STEP_TEXT_MAX_LENGTH),
    }));

  const clean: MathSolution = {
    topic: clampString(raw.topic || 'Math Problem', 160),
    question: clampString(raw.question || '', QUESTION_TEXT_MAX_LENGTH),
    steps: safeSteps,
    answer: clampString(raw.answer || '', ANSWER_TEXT_MAX_LENGTH),
  };

  if (raw.exercise) clean.exercise = clampString(raw.exercise, 160);
  if (raw.questionNumber) clean.questionNumber = clampString(raw.questionNumber, 40);
  if (raw.kind === 'problem' || raw.kind === 'topic') clean.kind = raw.kind;
  if (raw.definition) clean.definition = clampString(raw.definition, QUESTION_TEXT_MAX_LENGTH);
  if (raw.explanation) clean.explanation = clampString(raw.explanation, QUESTION_TEXT_MAX_LENGTH);
  if (raw.keyFormula) clean.keyFormula = clampString(raw.keyFormula, STEP_TEXT_MAX_LENGTH);

  if (raw.diagram && typeof raw.diagram === 'object' && raw.diagram.type) {
    const cleanLabels: Record<string, string> = {};
    if (raw.diagram.labels && typeof raw.diagram.labels === 'object') {
      Object.entries(raw.diagram.labels)
        .slice(0, 16)
        .forEach(([k, v]) => {
          if (k && k.length <= 32) {
            cleanLabels[k] = clampString(v, 80);
          }
        });
    }
    clean.diagram = {
      type: raw.diagram.type,
      ...(raw.diagram.caption ? { caption: clampString(raw.diagram.caption, 200) } : {}),
      ...(Object.keys(cleanLabels).length > 0 ? { labels: cleanLabels } : {}),
    };
  }

  return clean;
}

export function sanitizeWorkspacePayload(
  uid: string,
  input: {
    theme: BoardTheme;
    pattern: BoardPattern;
    fontSize: BoardFontSize;
    activeTab: WorkspaceTab;
    selectedTopicId: string;
    completedProblemIds: string[];
    boardSourceLabel: string | null;
    activeProblemIndex: number;
    visibleStepCount: number;
    boardDefaultShowList: boolean;
    boardStartUnsolved: boolean;
    boardProblems: MathSolution[];
  },
): SanitizedWorkspaceFields {
  const safeUid = sanitizeDocId(uid, 'user');
  const safeTopic = clampString(input.selectedTopicId || 'linear', TOPIC_ID_MAX_LENGTH).trim() || 'linear';
  const uniqueCompleted = Array.from(
    new Set(
      (Array.isArray(input.completedProblemIds) ? input.completedProblemIds : [])
        .map((id) => clampString(id, ID_MAX_LENGTH).trim())
        .filter(Boolean),
    ),
  ).slice(0, MAX_COMPLETED_IDS);

  const safeProblems = (Array.isArray(input.boardProblems) ? input.boardProblems : [])
    .slice(0, MAX_BOARD_PROBLEMS)
    .map(sanitizeMathSolution);

  const clampedIdx =
    safeProblems.length > 0
      ? clampInt(input.activeProblemIndex, 0, Math.min(safeProblems.length - 1, MAX_INDEX_VALUE))
      : 0;

  return {
    uid: safeUid,
    theme: VALID_THEMES.has(input.theme) ? input.theme : 'whiteboard',
    pattern: VALID_PATTERNS.has(input.pattern) ? input.pattern : 'lined',
    fontSize: VALID_FONT_SIZES.has(input.fontSize) ? input.fontSize : 'md',
    activeTab: VALID_TABS.has(input.activeTab) ? input.activeTab : 'home',
    selectedTopicId: safeTopic,
    completedProblemIds: uniqueCompleted,
    boardSourceLabel: clampString(input.boardSourceLabel ?? '', LABEL_MAX_LENGTH),
    activeProblemIndex: clampedIdx,
    visibleStepCount: clampInt(input.visibleStepCount, 0, MAX_INDEX_VALUE),
    boardDefaultShowList: Boolean(input.boardDefaultShowList),
    boardStartUnsolved: Boolean(input.boardStartUnsolved),
    boardProblems: safeProblems,
  };
}

export function sanitizeSolverHistoryPayload(
  uid: string,
  entry: SolverHistoryEntry,
): SanitizedSolverHistoryFields {
  const safeUid = sanitizeDocId(uid, 'user');
  const safeEntryId = sanitizeDocId(entry.id, 'hist');
  const safeLabel = clampString(entry.label || 'Solved Set', LABEL_MAX_LENGTH).trim() || 'Solved Set';
  const safeSavedAt = clampString(entry.savedAt || 'Just now', SAVED_AT_MAX_LENGTH).trim() || 'Just now';
  const safeProblems = (Array.isArray(entry.problems) ? entry.problems : [])
    .slice(0, MAX_BOARD_PROBLEMS)
    .map(sanitizeMathSolution);

  return {
    uid: safeUid,
    entryId: safeEntryId,
    label: safeLabel,
    savedAt: safeSavedAt,
    problems: safeProblems,
  };
}

export function sanitizeCustomProblemPayload(
  uid: string,
  topicId: string,
  problem: PracticeProblem,
): SanitizedCustomProblemFields {
  const safeUid = sanitizeDocId(uid, 'user');
  const safeProblemId = sanitizeDocId(problem.id, 'prob');
  const safeTopicId = clampString(topicId || 'linear', TOPIC_ID_MAX_LENGTH).trim() || 'linear';
  const safeDifficulty: DifficultyLevel = VALID_DIFFICULTIES.has(problem.difficulty)
    ? problem.difficulty
    : 'Intermediate';
  const safePrompt = clampString(problem.prompt || 'Practice problem', PROMPT_MAX_LENGTH).trim() || 'Practice problem';
  const safePlaceholder = clampString(problem.placeholder || '', PLACEHOLDER_MAX_LENGTH);
  const safeAnswers = (Array.isArray(problem.acceptedAnswers) ? problem.acceptedAnswers : [])
    .map((a) => clampString(a, ANSWER_TEXT_MAX_LENGTH).trim())
    .filter(Boolean)
    .slice(0, MAX_CUSTOM_ANSWERS);
  const safeHint = clampString(problem.hint || '', HINT_MAX_LENGTH);

  return {
    uid: safeUid,
    problemId: safeProblemId,
    topicId: safeTopicId,
    difficulty: safeDifficulty,
    prompt: safePrompt,
    placeholder: safePlaceholder,
    acceptedAnswers: safeAnswers,
    hint: safeHint,
    solution: sanitizeMathSolution(problem.solution),
  };
}

export function buildWorkspaceFingerprint(payload: SanitizedWorkspaceFields): string {
  return JSON.stringify(payload);
}
