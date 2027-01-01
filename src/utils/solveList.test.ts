import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeSolvedOverrides, partitionLocalSolveList } from './solveList.ts';
import type { MathSolution } from '../types/math';

test('partitionLocalSolveList solves mixed arithmetic, algebra, fractions, and keeps unknown items in place', () => {
  const input = [
    '1. 2x + 4 = 10',
    '2. 24 + 12 ÷ 3',
    '3. A mysterious dragon walked around a castle in unknown loops',
    '4. 3/4 + 1/2',
  ].join('\n');

  const result = partitionLocalSolveList(input, 'Class 7');
  assert.equal(result.items.length, 4);
  assert.equal(result.solvedCount, 3);
  assert.deepEqual(result.unresolvedIndices, [2]);

  assert.equal(result.items[0].questionNumber, 'Q1');
  assert.equal(result.items[0].answer, 'x = 3');
  assert.equal(result.items[1].questionNumber, 'Q2');
  assert.equal(result.items[1].answer, '28');
  assert.equal(result.items[2].questionNumber, 'Q3');
  assert.equal(result.items[2].steps.length, 0);
  assert.equal(result.items[2].answer, '');
  assert.equal(result.items[3].questionNumber, 'Q4');
  assert.match(result.items[3].answer, /5\/4/);
});

test('mergeSolvedOverrides places server solutions at exact unresolved indices while keeping Q labels', () => {
  const base = partitionLocalSolveList(
    ['1. 2x + 4 = 10', '2. Solve complex riddle one', '3. 3/4 + 1/2'].join('\n'),
  );
  const apiSolved: MathSolution[] = [
    {
      questionNumber: 'Q1',
      topic: 'Word Problem',
      question: 'Solve complex riddle one',
      steps: [{ lhs: 'Answer', op: '=', rhs: '42', note: 'Worked out' }],
      answer: '42',
    },
  ];

  const { merged, newlySolvedCount, stillUnsolvedCount } = mergeSolvedOverrides(
    base.items,
    base.unresolvedIndices,
    apiSolved,
  );

  assert.equal(newlySolvedCount, 1);
  assert.equal(stillUnsolvedCount, 0);
  assert.equal(merged[0].answer, 'x = 3');
  assert.equal(merged[1].questionNumber, 'Q2');
  assert.equal(merged[1].answer, '42');
  assert.match(merged[2].answer, /5\/4/);
});

test('partitionLocalSolveList keeps rich parent instruction headings attached to sub-parts and routes them to AI solver', () => {
  const input = [
    'Q1. Solve the following by factorisation:',
    '(a) x^2 - 5x + 6 = 0',
    '(b) x^2 - 9 = 0',
    'Q2. Round to 2 decimal places:',
    '(a) 15% of 83',
  ].join('\n');

  const result = partitionLocalSolveList(input, 'Class 9');
  assert.equal(result.items.length, 3);
  assert.equal(result.solvedCount, 0);
  assert.deepEqual(result.unresolvedIndices, [0, 1, 2]);
  assert.equal(result.items[0].questionNumber, 'Q1 (a)');
  assert.equal(result.items[0].question, 'Solve the following by factorisation: x^2 - 5x + 6 = 0');
  assert.equal(result.items[1].questionNumber, 'Q1 (b)');
  assert.equal(result.items[1].question, 'Solve the following by factorisation: x^2 - 9 = 0');
  assert.equal(result.items[2].questionNumber, 'Q2 (a)');
  assert.equal(result.items[2].question, 'Round to 2 decimal places: 15% of 83');
});

test('partitionLocalSolveList keeps theoretical questions inside exercises unresolved for statement-only theory solving', () => {
  const input = [
    'Exercise 3.1',
    '1. Define a prime number.',
    '2. 2x + 4 = 10',
    '3. Differentiate between a line and a ray.',
    '4. True or False: Every square is a rectangle.',
  ].join('\n');

  const result = partitionLocalSolveList(input, 'Class 6');
  assert.equal(result.items.length, 4);
  assert.equal(result.solvedCount, 1);
  assert.deepEqual(result.unresolvedIndices, [0, 2, 3]);
  assert.equal(result.items[0].exercise, 'Exercise 3.1');
  assert.equal(result.items[0].questionNumber, 'Q1');
  assert.equal(result.items[1].answer, 'x = 3');
  assert.equal(result.items[2].questionNumber, 'Q3');
  assert.equal(result.items[3].questionNumber, 'Q4');
});
