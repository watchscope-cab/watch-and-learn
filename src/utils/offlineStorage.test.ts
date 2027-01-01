import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearLegacyUnscopedStorage,
  clearUserInputLocalStorage,
  isNetworkOfflineError,
  LEGACY_UNSCOPED_STORAGE_KEYS,
  loadBoardSession,
  loadClassroomCache,
  lookupCachedSolution,
  normalizeOfflineCacheKey,
  saveBoardSession,
  saveCachedSolution,
  saveClassroomCache,
  scopedStorageKey,
  setActiveStorageUserScope,
  STORAGE_BOARD_SESSION_KEY,
  STORAGE_SOLVE_CACHE_KEY,
  USER_INPUT_STORAGE_KEYS,
} from './offlineStorage';
import type { MathSolution } from '../types/math';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => (map.has(key) ? map.get(key)! : null),
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

const sampleSolution: MathSolution = {
  questionNumber: 'Q1',
  topic: 'Linear Equations',
  question: '2x + 4 = 10',
  steps: [
    { lhs: '2x + 4', op: '=', rhs: '10', note: 'Given' },
    { lhs: 'x', op: '=', rhs: '3', note: 'Solved' },
  ],
  answer: 'x = 3',
};

test('normalizeOfflineCacheKey collapses case and whitespace', () => {
  assert.equal(normalizeOfflineCacheKey('  Find   Area\n of Triangle '), 'find area of triangle');
});

test('board session saves, restores, and clamps indices safely within user scope', () => {
  const storage = createMemoryStorage();
  setActiveStorageUserScope('user_alpha');
  saveBoardSession(
    {
      activeTab: 'solver',
      selectedTopicId: 'fractions',
      boardProblems: [sampleSolution],
      activeProblemIndex: 9,
      visibleStepCount: 99,
      boardSourceLabel: 'Homework Set',
      boardDefaultShowList: true,
      boardStartUnsolved: false,
    },
    storage,
  );

  const loaded = loadBoardSession(storage);
  assert.ok(loaded);
  assert.equal(loaded.activeTab, 'solver');
  assert.equal(loaded.selectedTopicId, 'fractions');
  assert.equal(loaded.boardProblems.length, 1);
  assert.equal(loaded.activeProblemIndex, 0);
  assert.equal(loaded.visibleStepCount, 2);
  assert.equal(loaded.boardSourceLabel, 'Homework Set');
  assert.equal(loaded.boardDefaultShowList, true);
  assert.equal(loaded.boardStartUnsolved, false);

  // User B must NEVER see User A's board session
  assert.equal(loadBoardSession(storage, 'user_beta'), null);
  // Signed-out user must NEVER see any board session
  setActiveStorageUserScope(null);
  assert.equal(loadBoardSession(storage), null);
});

test('board session recovers cleanly from corrupt JSON', () => {
  const storage = createMemoryStorage();
  const key = scopedStorageKey(STORAGE_BOARD_SESSION_KEY, 'user_corrupt')!;
  storage.setItem(key, '{broken json');
  assert.equal(loadBoardSession(storage, 'user_corrupt'), null);
});

test('offline solve cache isolates entries strictly per user UID', () => {
  const storage = createMemoryStorage();
  saveCachedSolution('  2x + 4 = 10 ', [sampleSolution], storage, 'uid_alice');
  const aliceHit = lookupCachedSolution('2X + 4   = 10', storage, 'uid_alice');
  assert.ok(aliceHit);
  assert.equal(aliceHit.length, 1);
  assert.equal(aliceHit[0].answer, 'x = 3');

  // Bob cannot see Alice's cached solution
  assert.equal(lookupCachedSolution('2x + 4 = 10', storage, 'uid_bob'), null);
  // Signed-out cannot read or write solve cache
  setActiveStorageUserScope(null);
  assert.equal(lookupCachedSolution('2x + 4 = 10', storage), null);
  assert.equal(lookupCachedSolution('unknown query', storage, 'uid_alice'), null);

  // Class-scoped cache isolation
  saveCachedSolution('2x + 4 = 10', [sampleSolution], storage, 'uid_alice', 6);
  assert.ok(lookupCachedSolution('2x + 4 = 10', storage, 'uid_alice', 6));
  assert.equal(lookupCachedSolution('2x + 4 = 10', storage, 'uid_alice', 10), null);
});

test('offline solve cache ignores malformed entries', () => {
  const storage = createMemoryStorage();
  const key = scopedStorageKey(STORAGE_SOLVE_CACHE_KEY, 'uid_test')!;
  storage.setItem(key, JSON.stringify([{ key: 'bad', problems: [{}] }]));
  assert.equal(lookupCachedSolution('bad', storage, 'uid_test'), null);
});

test('classroom cache isolates courses and details per user UID', () => {
  const storage = createMemoryStorage();
  saveClassroomCache(
    {
      courses: [{ id: 'c1', name: 'Class 8 Maths' }],
      selectedCourseId: 'c1',
      detailsByCourseId: {
        c1: {
          courseWork: [],
          announcements: [],
          materials: [],
          topics: [],
          teachers: [],
          students: [],
          submissions: [],
          savedAt: '2026-12-22T00:00:00.000Z',
        },
      },
      savedAt: '2026-12-22T00:00:00.000Z',
    },
    storage,
    'uid_teacher_a',
  );
  const loaded = loadClassroomCache(storage, 'uid_teacher_a');
  assert.ok(loaded);
  assert.equal(loaded.courses[0].name, 'Class 8 Maths');
  assert.equal(loadClassroomCache(storage, 'uid_teacher_b'), null);
});

test('clearLegacyUnscopedStorage removes all old shared keys', () => {
  const storage = createMemoryStorage();
  for (const key of LEGACY_UNSCOPED_STORAGE_KEYS) {
    storage.setItem(key, 'stale-secret-data');
  }
  clearLegacyUnscopedStorage(storage);
  for (const key of LEGACY_UNSCOPED_STORAGE_KEYS) {
    assert.equal(storage.getItem(key), null);
  }
});

test('clearUserInputLocalStorage removes only the target user input/history/document keys', () => {
  const storage = createMemoryStorage();
  for (const baseKey of USER_INPUT_STORAGE_KEYS) {
    storage.setItem(scopedStorageKey(baseKey, 'uid_one')!, 'old-data');
    storage.setItem(scopedStorageKey(baseKey, 'uid_two')!, 'other-user-data');
  }
  const prefsKey = scopedStorageKey('mathboard_board_prefs_v1', 'uid_one')!;
  const classKey = scopedStorageKey('mathboard_selected_class_v1', 'uid_one')!;
  storage.setItem(prefsKey, '{"theme":"whiteboard"}');
  storage.setItem(classKey, '6');

  clearUserInputLocalStorage('uid_one', storage);

  for (const baseKey of USER_INPUT_STORAGE_KEYS) {
    assert.equal(storage.getItem(scopedStorageKey(baseKey, 'uid_one')!), null);
    assert.equal(storage.getItem(scopedStorageKey(baseKey, 'uid_two')!), 'other-user-data');
  }
  assert.equal(storage.getItem(prefsKey), '{"theme":"whiteboard"}');
  assert.equal(storage.getItem(classKey), '6');
});

test('isNetworkOfflineError recognizes fetch failures', () => {
  assert.equal(isNetworkOfflineError(new TypeError('Failed to fetch')), true);
  assert.equal(isNetworkOfflineError(new Error('NetworkError when attempting to fetch resource.')), true);
  assert.equal(isNetworkOfflineError(new Error('Invalid equation syntax')), false);
});
