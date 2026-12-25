import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isNetworkOfflineError,
  loadBoardSession,
  loadClassroomCache,
  lookupCachedSolution,
  normalizeOfflineCacheKey,
  saveBoardSession,
  saveCachedSolution,
  saveClassroomCache,
  STORAGE_BOARD_SESSION_KEY,
  STORAGE_SOLVE_CACHE_KEY,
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

test('board session saves, restores, and clamps indices safely', () => {
  const storage = createMemoryStorage();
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
});

test('board session recovers cleanly from corrupt JSON', () => {
  const storage = createMemoryStorage();
  storage.setItem(STORAGE_BOARD_SESSION_KEY, '{broken json');
  assert.equal(loadBoardSession(storage), null);
});

test('offline solve cache stores and retrieves matching queries case-insensitively', () => {
  const storage = createMemoryStorage();
  saveCachedSolution('  2x + 4 = 10 ', [sampleSolution], storage);
  const hit = lookupCachedSolution('2X + 4   = 10', storage);
  assert.ok(hit);
  assert.equal(hit.length, 1);
  assert.equal(hit[0].answer, 'x = 3');
  assert.equal(lookupCachedSolution('unknown query', storage), null);
});

test('offline solve cache ignores malformed entries', () => {
  const storage = createMemoryStorage();
  storage.setItem(STORAGE_SOLVE_CACHE_KEY, JSON.stringify([{ key: 'bad', problems: [{}] }]));
  assert.equal(lookupCachedSolution('bad', storage), null);
});

test('classroom cache round-trips saved courses and details', () => {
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
  );
  const loaded = loadClassroomCache(storage);
  assert.ok(loaded);
  assert.equal(loaded.courses[0].name, 'Class 8 Maths');
  assert.equal(loaded.selectedCourseId, 'c1');
  assert.ok(loaded.detailsByCourseId.c1);
});

test('isNetworkOfflineError recognizes fetch failures', () => {
  assert.equal(isNetworkOfflineError(new TypeError('Failed to fetch')), true);
  assert.equal(isNetworkOfflineError(new Error('NetworkError when attempting to fetch resource.')), true);
  assert.equal(isNetworkOfflineError(new Error('Invalid equation syntax')), false);
});
