import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildClassScopedCacheKey,
  buildClassSolveInstruction,
  isValidSelectedClass,
  normalizeSelectedClassLevel,
} from './classSolveGuide';

test('normalizeSelectedClassLevel accepts integers 1-12 and Class labels only', () => {
  assert.equal(normalizeSelectedClassLevel(1), 1);
  assert.equal(normalizeSelectedClassLevel(6), 6);
  assert.equal(normalizeSelectedClassLevel(12), 12);
  assert.equal(normalizeSelectedClassLevel('Class 9'), 9);
  assert.equal(normalizeSelectedClassLevel('10'), 10);
  assert.equal(normalizeSelectedClassLevel(0), null);
  assert.equal(normalizeSelectedClassLevel(13), null);
  assert.equal(normalizeSelectedClassLevel(-2), null);
  assert.equal(normalizeSelectedClassLevel(5.5), null);
  assert.equal(normalizeSelectedClassLevel(''), null);
  assert.equal(normalizeSelectedClassLevel(undefined), null);
});

test('isValidSelectedClass matches 1..12 strictly', () => {
  assert.equal(isValidSelectedClass(1), true);
  assert.equal(isValidSelectedClass(12), true);
  assert.equal(isValidSelectedClass(0), false);
  assert.equal(isValidSelectedClass(null), false);
  assert.equal(isValidSelectedClass(99), false);
});

test('buildClassSolveInstruction tailors level for primary, middle, matric, and intermediate', () => {
  assert.match(buildClassSolveInstruction(2), /Class 2 \(Early Primary\)/);
  assert.match(buildClassSolveInstruction(5), /Class 5 \(Primary\)/);
  assert.match(buildClassSolveInstruction(7), /Class 7 \(Middle School\)/);
  assert.match(buildClassSolveInstruction(10), /Class 10 \(Matric \/ Secondary\)/);
  assert.match(buildClassSolveInstruction(12), /Class 12 \(Intermediate \/ Higher Secondary\)/);
  assert.equal(buildClassSolveInstruction(0), '');
});

test('buildClassScopedCacheKey isolates cached solutions across classes', () => {
  const k5 = buildClassScopedCacheKey('  2x + 4 = 10 ', 5);
  const k10 = buildClassScopedCacheKey('2X + 4   = 10', 10);
  const kNone = buildClassScopedCacheKey('2x + 4 = 10');
  assert.notEqual(k5, k10);
  assert.notEqual(k5, kNone);
  assert.equal(k5, 'class:5::2x + 4 = 10');
  assert.equal(k10, 'class:10::2x + 4 = 10');
  assert.equal(kNone, '2x + 4 = 10');
});
