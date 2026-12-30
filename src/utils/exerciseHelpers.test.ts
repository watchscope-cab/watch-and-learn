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

test('parseQuestionPartLabel normalizes question and sub-part labels into Q1(a) format', async () => {
  const { parseQuestionPartLabel } = await import('./exerciseHelpers.ts');

  const p1 = parseQuestionPartLabel('Q1 (a)', 0);
  assert.equal(p1.parentLabel, 'Q1');
  assert.equal(p1.partLabel, '(a)');
  assert.equal(p1.displayLabel, 'Q1(a)');
  assert.equal(p1.isPart, true);

  const p2 = parseQuestionPartLabel('Question 2. (ii)', 1);
  assert.equal(p2.parentLabel, 'Q2');
  assert.equal(p2.partLabel, '(ii)');
  assert.equal(p2.displayLabel, 'Q2(ii)');
  assert.equal(p2.isPart, true);

  const p3 = parseQuestionPartLabel('Q3(b)', 2);
  assert.equal(p3.parentLabel, 'Q3');
  assert.equal(p3.partLabel, '(b)');
  assert.equal(p3.displayLabel, 'Q3(b)');
  assert.equal(p3.isPart, true);

  const p4 = parseQuestionPartLabel('Q4', 3);
  assert.equal(p4.parentLabel, 'Q4');
  assert.equal(p4.partLabel, null);
  assert.equal(p4.displayLabel, 'Q4');
  assert.equal(p4.isPart, false);

  const p5 = parseQuestionPartLabel('1(c)', 4);
  assert.equal(p5.parentLabel, 'Q1');
  assert.equal(p5.partLabel, '(c)');
  assert.equal(p5.displayLabel, 'Q1(c)');
  assert.equal(p5.isPart, true);

  const p6 = parseQuestionPartLabel('Example 2', 5);
  assert.equal(p6.displayLabel, 'Example 2');
  assert.equal(p6.isPart, false);
});

test('groupByQuestionParent nests consecutive parts under their parent question in order', async () => {
  const { groupByQuestionParent } = await import('./exerciseHelpers.ts');

  const items = [
    { questionNumber: 'Q1 (a)', idx: 0 },
    { questionNumber: 'Q1 (b)', idx: 1 },
    { questionNumber: 'Q1 (c)', idx: 2 },
    { questionNumber: 'Q2', idx: 3 },
    { questionNumber: 'Q3(i)', idx: 4 },
    { questionNumber: 'Q3(ii)', idx: 5 },
    { questionNumber: 'Q4', idx: 6 },
  ];

  const groups = groupByQuestionParent(items, (i) => i.questionNumber, (i) => i.idx);
  assert.equal(groups.length, 4);

  assert.equal(groups[0].parentLabel, 'Q1');
  assert.equal(groups[0].hasParts, true);
  assert.deepEqual(
    groups[0].entries.map((e) => e.parsed.displayLabel),
    ['Q1(a)', 'Q1(b)', 'Q1(c)'],
  );

  assert.equal(groups[1].parentLabel, 'Q2');
  assert.equal(groups[1].hasParts, false);
  assert.equal(groups[1].entries.length, 1);

  assert.equal(groups[2].parentLabel, 'Q3');
  assert.equal(groups[2].hasParts, true);
  assert.deepEqual(
    groups[2].entries.map((e) => e.parsed.displayLabel),
    ['Q3(i)', 'Q3(ii)'],
  );

  assert.equal(groups[3].parentLabel, 'Q4');
  assert.equal(groups[3].hasParts, false);
});

test('isExerciseOnlyText suppresses unrequested definitions and examples in any exercise upload', async () => {
  const {
    isExerciseOnlyText,
    asksForExampleOrDefinition,
    isPassiveTheoryOrExampleLine,
    hasExerciseContent,
  } = await import('./exerciseHelpers.ts');

  assert.equal(
    isExerciseOnlyText('Exercise 1.1\n1. Solve by factorization: x^2 + 5x + 6 = 0\n2. x^2 - 9 = 0'),
    true,
  );
  assert.equal(
    isExerciseOnlyText('1. 2x + 4 = 10\n2. 3x - 6 = 9\n3. 5x = 25'),
    true,
  );
  // Passive textbook definition box or worked example on an exercise page does NOT disable exercise-only mode
  assert.equal(
    isExerciseOnlyText('Definition: Prime numbers have exactly two factors.\nExercise 1.1\n1. List primes under 10'),
    true,
  );
  assert.equal(
    isExerciseOnlyText('Exercise 1.1\nWorked Example 1: 2 + 2 = 4\n1. 3 + 5\n2. 6 + 7'),
    true,
  );
  // Explicit user request for definition/example DOES allow showing them
  assert.equal(
    isExerciseOnlyText('Exercise 1.1\n1. Define prime numbers and give an example\n2. 2x + 4 = 10'),
    false,
  );
  assert.equal(hasExerciseContent('Exercise 1.1\n1. Define prime numbers'), true);
  assert.equal(asksForExampleOrDefinition('Define Pythagoras theorem'), true);
  assert.equal(asksForExampleOrDefinition('Show example and definition for linear equation'), true);
  assert.equal(asksForExampleOrDefinition('What is a rational number?'), true);
  assert.equal(asksForExampleOrDefinition('Definition of matrix'), true);
  assert.equal(asksForExampleOrDefinition('Definition: Prime numbers have two factors.'), false);
  assert.equal(asksForExampleOrDefinition('Example 1: Solve 2x + 3 = 7'), false);
  assert.equal(asksForExampleOrDefinition('What is the area of a circle of radius 5?'), false);
  assert.equal(isPassiveTheoryOrExampleLine('Definition: Prime numbers have two factors.'), true);
  assert.equal(isPassiveTheoryOrExampleLine('Solved Example 1: Solve 2x + 3 = 7'), true);
  assert.equal(isPassiveTheoryOrExampleLine('Q1. Define prime numbers'), false);
  assert.equal(isExerciseOnlyText('Pythagoras Theorem'), false);
  assert.equal(isExerciseOnlyText(''), false);
});

test('solveMathLocally skips passive definitions and examples inside exercise uploads unless asked', async () => {
  const { solveMathLocally } = await import('./localMathSolver.ts');

  const exWithPassiveTheory = [
    'Definition: A linear equation has highest power 1.',
    'Example: 1 + 1 = 2',
    'Exercise 1.1',
    '1. 2x + 4 = 10',
    '2. 3x - 6 = 9',
  ].join('\n');

  const solved = solveMathLocally(exWithPassiveTheory);
  assert.ok(solved && solved.length === 2);
  assert.equal(solved[0].exercise, 'Exercise 1.1');
  assert.equal(solved[0].questionNumber, 'Q1');
  assert.equal(solved[0].definition, undefined);
  assert.equal(solved[0].explanation, undefined);
  assert.equal(solved[1].questionNumber, 'Q2');
  assert.ok(solved.every((item) => item.kind !== 'topic'));
});
