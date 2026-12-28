import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectExerciseHeading,
  groupByExercise,
  hasExerciseGroups,
} from './exerciseHelpers.ts';

test('detectExerciseHeading recognizes common textbook exercise and section labels', () => {
  assert.equal(detectExerciseHeading('Exercise 1.1'), 'Exercise 1.1');
  assert.equal(detectExerciseHeading('EX. 2.3'), 'Exercise 2.3');
  assert.equal(detectExerciseHeading('ex 4'), 'Exercise 4');
  assert.equal(detectExerciseHeading('Exercise 1.2 - Linear Equations'), 'Exercise 1.2: Linear Equations');
  assert.equal(detectExerciseHeading('Practice Set 3.1'), 'Practice Set 3.1');
  assert.equal(detectExerciseHeading('Review Exercise'), 'Review Exercise');
  assert.equal(detectExerciseHeading('Miscellaneous Exercise'), 'Miscellaneous Exercise');
  assert.equal(detectExerciseHeading('Worksheet 5'), 'Worksheet 5');
  assert.equal(detectExerciseHeading('Section a'), 'Section A');
  assert.equal(detectExerciseHeading('Part II'), 'Part II');
  assert.equal(detectExerciseHeading('Chapter 2 Exercise 2.1'), 'Chapter 2 Exercise 2.1');
  assert.equal(detectExerciseHeading('Exercise-2.1'), 'Exercise 2.1');
  assert.equal(detectExerciseHeading('Exercise No. 3.2'), 'Exercise 3.2');
  assert.equal(detectExerciseHeading('Exercise 4a'), 'Exercise 4A');
  assert.equal(detectExerciseHeading('Revision Exercise'), 'Revision Exercise');
  assert.equal(detectExerciseHeading('Chapter Test'), 'Chapter Test');
});

test('detectExerciseHeading rejects regular math questions and equations', () => {
  assert.equal(detectExerciseHeading('2x + 5 = 17'), null);
  assert.equal(detectExerciseHeading('Exercise 1.1: 1. 2x + 5 = 17'), null);
  assert.equal(detectExerciseHeading('Exercise 1.1 - 3 + 4'), null);
  assert.equal(detectExerciseHeading('1. Solve 3x + 2 = 11'), null);
  assert.equal(detectExerciseHeading('Find the area of a triangle'), null);
  assert.equal(detectExerciseHeading('Exercise'), null);
  assert.equal(detectExerciseHeading('Exercise 1.1 ........ 14'), null);
});

test('groupByExercise groups consecutive items in order and detects exercise presence', () => {
  const items = [
    { exercise: 'Exercise 1.1', questionNumber: 'Q1' },
    { exercise: 'Exercise 1.1', questionNumber: 'Q2' },
    { exercise: 'Exercise 1.2', questionNumber: 'Q1' },
  ];
  assert.equal(hasExerciseGroups(items), true);
  assert.equal(hasExerciseGroups([{ exercise: undefined }]), false);

  const grouped = groupByExercise(items, (i) => i.exercise);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].exercise, 'Exercise 1.1');
  assert.equal(grouped[0].entries.length, 2);
  assert.equal(grouped[1].exercise, 'Exercise 1.2');
  assert.equal(grouped[1].entries.length, 1);
});

test('solveMathLocally and mathEngine exports group multi-exercise files exercise-wise and question-wise', async () => {
  const { solveMathLocally } = await import('./localMathSolver.ts');
  const {
    parseUnsolvedQuestionList,
    formatSolutionPlainText,
    formatAnswerKeyList,
    buildWordDocumentHtml,
  } = await import('./mathEngine.ts');

  const input = [
    'Exercise 1.1',
    '1. Solve 2x + 5 = 17',
    '2. 3/4 + 1/2',
    'Ex. 1.2',
    '1. 20% of 150',
    '2. 5x - 3 = 12',
  ].join('\n');

  const unsolved = parseUnsolvedQuestionList(input);
  assert.equal(unsolved.length, 4);
  assert.equal(unsolved[0].exercise, 'Exercise 1.1');
  assert.equal(unsolved[0].questionNumber, 'Q1');
  assert.equal(unsolved[2].exercise, 'Exercise 1.2');
  assert.equal(unsolved[2].questionNumber, 'Q1');

  const solved = solveMathLocally(input);
  assert.ok(solved && solved.length === 4);
  assert.equal(solved[0].exercise, 'Exercise 1.1');
  assert.equal(solved[0].questionNumber, 'Q1');
  assert.equal(solved[1].exercise, 'Exercise 1.1');
  assert.equal(solved[1].questionNumber, 'Q2');
  assert.equal(solved[2].exercise, 'Exercise 1.2');
  assert.equal(solved[2].questionNumber, 'Q1');
  assert.equal(solved[3].exercise, 'Exercise 1.2');
  assert.equal(solved[3].questionNumber, 'Q2');

  const plain = formatSolutionPlainText(solved);
  assert.match(plain, /=== Exercise 1\.1 ===/);
  assert.match(plain, /=== Exercise 1\.2 ===/);

  const key = formatAnswerKeyList(solved);
  assert.match(key, /\[Exercise 1\.1\]/);
  assert.match(key, /\[Exercise 1\.2\]/);

  const docHtml = buildWordDocumentHtml(solved);
  assert.match(docHtml, />Exercise 1\.1</);
  assert.match(docHtml, />Exercise 1\.2</);
});
