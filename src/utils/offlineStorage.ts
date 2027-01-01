import type {
  MathSolution,
  WorkspaceTab,
} from '../types/math';
import { buildClassScopedCacheKey } from './classSolveGuide';
import type {
  ClassroomAnnouncement,
  ClassroomCourse,
  ClassroomCourseWork,
  ClassroomCourseWorkMaterial,
  ClassroomStudent,
  ClassroomSubmission,
  ClassroomTeacher,
  ClassroomTopic,
} from './classroomApi';

export const STORAGE_BOARD_SESSION_KEY = 'mathboard_board_session_v1';
export const STORAGE_SOLVE_CACHE_KEY = 'mathboard_solve_cache_v1';
export const STORAGE_CLASSROOM_CACHE_KEY = 'mathboard_classroom_cache_v1';

export const LEGACY_UNSCOPED_STORAGE_KEYS = [
  'mathboard_board_session_v1',
  'mathboard_solve_cache_v1',
  'mathboard_classroom_cache_v1',
  'mathboard_completed_problems_v1',
  'mathboard_board_prefs_v1',
  'mathboard_custom_problems_v1',
  'mathboard_solver_history_v1',
  'mathboard_selected_class_v1',
  'digimbs_book_reader_v1',
  'digimbs_voice_prefs_v1',
] as const;

const MAX_SOLVE_CACHE_ENTRIES = 120;

let activeUserScopeUid: string | null = null;

export function sanitizeStorageScope(uid: string | null | undefined): string | null {
  if (!uid || typeof uid !== 'string') return null;
  const cleaned = uid.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : null;
}

export function setActiveStorageUserScope(uid: string | null | undefined): void {
  activeUserScopeUid = sanitizeStorageScope(uid);
}

export function getActiveStorageUserScope(): string | null {
  return activeUserScopeUid;
}

export function scopedStorageKey(
  baseKey: string,
  uid: string | null | undefined = activeUserScopeUid,
): string | null {
  const safeUid = sanitizeStorageScope(uid);
  if (!safeUid) return null;
  return `${baseKey}__u_${safeUid}`;
}

export function clearLegacyUnscopedStorage(
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return;
  for (const key of LEGACY_UNSCOPED_STORAGE_KEYS) {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
  }
}

export const USER_INPUT_STORAGE_KEYS = [
  'mathboard_board_session_v1',
  'mathboard_solve_cache_v1',
  'mathboard_solver_history_v1',
  'digimbs_book_reader_v1',
  'mathboard_custom_problems_v1',
] as const;

export function clearUserInputLocalStorage(
  uid: string | null | undefined = activeUserScopeUid,
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return;
  for (const baseKey of USER_INPUT_STORAGE_KEYS) {
    const key = scopedStorageKey(baseKey, uid);
    if (!key) continue;
    try {
      storage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
  }
}

export interface SavedBoardSession {
  activeTab: WorkspaceTab;
  selectedTopicId: string;
  boardProblems: MathSolution[];
  activeProblemIndex: number;
  visibleStepCount: number;
  boardSourceLabel: string | null;
  boardDefaultShowList: boolean;
  boardStartUnsolved: boolean;
  savedAt: string;
}

export interface SolveCacheEntry {
  key: string;
  problems: MathSolution[];
  savedAt: number;
}

export interface CachedCourseDetails {
  courseWork: ClassroomCourseWork[];
  announcements: ClassroomAnnouncement[];
  materials: ClassroomCourseWorkMaterial[];
  topics: ClassroomTopic[];
  teachers: ClassroomTeacher[];
  students: ClassroomStudent[];
  submissions: ClassroomSubmission[];
  savedAt: string;
}

export interface CachedClassroomSnapshot {
  courses: ClassroomCourse[];
  selectedCourseId: string;
  detailsByCourseId: Record<string, CachedCourseDetails>;
  savedAt: string;
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors (private browsing / restricted iframes)
  }
  return null;
}

const VALID_TABS = new Set<WorkspaceTab>([
  'home',
  'topics',
  'practice',
  'solver',
  'figures',
  'classroom',
  'reader',
]);

export function normalizeOfflineCacheKey(query: string): string {
  return String(query || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function isValidMathSolution(value: unknown): value is MathSolution {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<MathSolution>;
  return (
    typeof candidate.question === 'string' &&
    typeof candidate.topic === 'string' &&
    Array.isArray(candidate.steps) &&
    typeof candidate.answer === 'string'
  );
}

export function loadBoardSession(
  storage: StorageLike | null = getDefaultStorage(),
  uid: string | null | undefined = activeUserScopeUid,
): SavedBoardSession | null {
  if (!storage) return null;
  const key = scopedStorageKey(STORAGE_BOARD_SESSION_KEY, uid);
  if (!key) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedBoardSession>;
    if (!parsed || typeof parsed !== 'object') return null;
    const problems = Array.isArray(parsed.boardProblems)
      ? parsed.boardProblems.filter(isValidMathSolution)
      : [];
    const activeTab: WorkspaceTab =
      parsed.activeTab && VALID_TABS.has(parsed.activeTab)
        ? parsed.activeTab
        : 'home';
    const selectedTopicId =
      typeof parsed.selectedTopicId === 'string' && parsed.selectedTopicId.trim()
        ? parsed.selectedTopicId.trim()
        : 'linear';
    const clampedIdx =
      problems.length > 0
        ? Math.min(Math.max(0, Number(parsed.activeProblemIndex) || 0), problems.length - 1)
        : 0;
    const maxSteps = problems[clampedIdx]?.steps.length ?? 0;
    const visibleStepCount =
      maxSteps > 0
        ? Math.min(Math.max(0, Number(parsed.visibleStepCount) || 0), maxSteps)
        : 0;
    return {
      activeTab,
      selectedTopicId,
      boardProblems: problems,
      activeProblemIndex: clampedIdx,
      visibleStepCount,
      boardSourceLabel:
        typeof parsed.boardSourceLabel === 'string' ? parsed.boardSourceLabel : null,
      boardDefaultShowList: Boolean(parsed.boardDefaultShowList),
      boardStartUnsolved: Boolean(parsed.boardStartUnsolved),
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : '',
    };
  } catch {
    return null;
  }
}

export function saveBoardSession(
  session: Omit<SavedBoardSession, 'savedAt'>,
  storage: StorageLike | null = getDefaultStorage(),
  uid: string | null | undefined = activeUserScopeUid,
): void {
  if (!storage) return;
  const key = scopedStorageKey(STORAGE_BOARD_SESSION_KEY, uid);
  if (!key) return;
  try {
    const payload: SavedBoardSession = {
      ...session,
      savedAt: new Date().toISOString(),
    };
    storage.setItem(key, JSON.stringify(payload));
  } catch {
    // Ignore quota errors
  }
}

function readSolveCache(
  storage: StorageLike | null,
  uid: string | null | undefined = activeUserScopeUid,
): SolveCacheEntry[] {
  if (!storage) return [];
  const storageKey = scopedStorageKey(STORAGE_SOLVE_CACHE_KEY, uid);
  if (!storageKey) return [];
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SolveCacheEntry =>
        Boolean(
          item &&
            typeof item.key === 'string' &&
            Array.isArray(item.problems) &&
            item.problems.length > 0 &&
            item.problems.every(isValidMathSolution),
        ),
    );
  } catch {
    return [];
  }
}

export function saveCachedSolution(
  query: string,
  problems: MathSolution[],
  storage: StorageLike | null = getDefaultStorage(),
  uid: string | null | undefined = activeUserScopeUid,
  classLevel?: number | null,
): void {
  if (!storage || !Array.isArray(problems) || problems.length === 0) return;
  const storageKey = scopedStorageKey(STORAGE_SOLVE_CACHE_KEY, uid);
  if (!storageKey) return;
  const key = buildClassScopedCacheKey(query, classLevel);
  if (!key) return;
  const cleanProblems = problems.filter(isValidMathSolution);
  if (cleanProblems.length === 0) return;

  try {
    const existing = readSolveCache(storage, uid).filter((entry) => entry.key !== key);
    const updated: SolveCacheEntry[] = [
      { key, problems: cleanProblems, savedAt: Date.now() },
      ...existing,
    ].slice(0, MAX_SOLVE_CACHE_ENTRIES);
    storage.setItem(storageKey, JSON.stringify(updated));
  } catch {
    // Ignore quota errors
  }
}

export function lookupCachedSolution(
  query: string,
  storage: StorageLike | null = getDefaultStorage(),
  uid: string | null | undefined = activeUserScopeUid,
  classLevel?: number | null,
): MathSolution[] | null {
  const key = buildClassScopedCacheKey(query, classLevel);
  if (!key) return null;
  const entries = readSolveCache(storage, uid);
  const found = entries.find((entry) => entry.key === key);
  return found ? found.problems : null;
}

export function loadClassroomCache(
  storage: StorageLike | null = getDefaultStorage(),
  uid: string | null | undefined = activeUserScopeUid,
): CachedClassroomSnapshot | null {
  if (!storage) return null;
  const key = scopedStorageKey(STORAGE_CLASSROOM_CACHE_KEY, uid);
  if (!key) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedClassroomSnapshot>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.courses)) {
      return null;
    }
    return {
      courses: parsed.courses,
      selectedCourseId:
        typeof parsed.selectedCourseId === 'string' ? parsed.selectedCourseId : '',
      detailsByCourseId:
        parsed.detailsByCourseId &&
        typeof parsed.detailsByCourseId === 'object' &&
        !Array.isArray(parsed.detailsByCourseId)
          ? parsed.detailsByCourseId
          : {},
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : '',
    };
  } catch {
    return null;
  }
}

export function saveClassroomCache(
  snapshot: CachedClassroomSnapshot,
  storage: StorageLike | null = getDefaultStorage(),
  uid: string | null | undefined = activeUserScopeUid,
): void {
  if (!storage) return;
  const key = scopedStorageKey(STORAGE_CLASSROOM_CACHE_KEY, uid);
  if (!key) return;
  try {
    storage.setItem(key, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors
  }
}

/**
 * Returns true when an error was caused by being offline / unreachable server
 * rather than a validation or application error.
 */
export function isNetworkOfflineError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true;
  }
  if (!err) return false;
  if (err instanceof TypeError) {
    return /fetch|network|load failed/i.test(err.message);
  }
  const msg = err instanceof Error ? err.message : String(err);
  return /failed to fetch|networkerror|network request failed|load failed|offline|internet connection/i.test(
    msg,
  );
}
