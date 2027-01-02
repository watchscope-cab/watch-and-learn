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

test('parseQuestionPartLabel normalizes question and sub-part labels into Q1 (a) format through Q1 (z)', async () => {
  const { parseQuestionPartLabel, normalizeQuestionPartLabel } = await import('./exerciseHelpers.ts');

  const p1 = parseQuestionPartLabel('Q1 (a)', 0);
  assert.equal(p1.parentLabel, 'Q1');
  assert.equal(p1.partLabel, '(a)');
  assert.equal(p1.displayLabel, 'Q1 (a)');
  assert.equal(p1.isPart, true);

  const p2 = parseQuestionPartLabel('Question 2. (ii)', 1);
  assert.equal(p2.parentLabel, 'Q2');
  assert.equal(p2.partLabel, '(ii)');
  assert.equal(p2.displayLabel, 'Q2 (ii)');
  assert.equal(p2.isPart, true);

  const p3 = parseQuestionPartLabel('Q3(b)', 2);
  assert.equal(p3.parentLabel, 'Q3');
  assert.equal(p3.partLabel, '(b)');
  assert.equal(p3.displayLabel, 'Q3 (b)');
  assert.equal(p3.isPart, true);

  const p4 = parseQuestionPartLabel('Q4', 3);
  assert.equal(p4.parentLabel, 'Q4');
  assert.equal(p4.partLabel, null);
  assert.equal(p4.displayLabel, 'Q4');
  assert.equal(p4.isPart, false);

  const p5 = parseQuestionPartLabel('1(c)', 4);
  assert.equal(p5.parentLabel, 'Q1');
  assert.equal(p5.partLabel, '(c)');
  assert.equal(p5.displayLabel, 'Q1 (c)');
  assert.equal(p5.isPart, true);

  const pI = parseQuestionPartLabel('Q1i', 5);
  assert.equal(pI.displayLabel, 'Q1 (i)');
  assert.equal(pI.isPart, true);

  const pZ = parseQuestionPartLabel('Q1z', 6);
  assert.equal(pZ.displayLabel, 'Q1 (z)');
  assert.equal(pZ.isPart, true);

  assert.equal(normalizeQuestionPartLabel('D1·Q1(a)'), 'D1·Q1 (a)');

  const p6 = parseQuestionPartLabel('Example 2', 7);
  assert.equal(p6.displayLabel, 'Example 2');
  assert.equal(p6.isPart, false);
});

test('groupByQuestionParent nests consecutive parts under their parent question in order', async () => {
  const { groupByQuestionParent } = await import('./exerciseHelpers.ts');

  const items = [
    { questionNumber: 'Q1 (a)', idx: 0 },
    { questionNumber: 'Q1 (b)', idx: 1 },
    { questionNumber: 'Q1 (z)', idx: 2 },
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
    ['Q1 (a)', 'Q1 (b)', 'Q1 (z)'],
  );

  assert.equal(groups[1].parentLabel, 'Q2');
  assert.equal(groups[1].hasParts, false);
  assert.equal(groups[1].entries.length, 1);

  assert.equal(groups[2].parentLabel, 'Q3');
  assert.equal(groups[2].hasParts, true);
  assert.deepEqual(
    groups[2].entries.map((e) => e.parsed.displayLabel),
    ['Q3 (i)', 'Q3 (ii)'],
  );

  assert.equal(groups[3].parentLabel, 'Q4');
  assert.equal(groups[3].hasParts, false);
});

test('sortExerciseProblemsByQuestionAndPart completes Q1 (a)-(z) before Q2 without mixing exercises', async () => {
  const { sortExerciseProblemsByQuestionAndPart, normalizeQuestionPartLabel } = await import(
    './exerciseHelpers.ts'
  );

  const shuffled = [
    { exercise: 'Exercise 1.1', questionNumber: 'Q2(b)' },
    { exercise: 'Exercise 1.1', questionNumber: 'Q1(z)' },
    { exercise: 'Exercise 1.1', questionNumber: 'Q1(a)' },
    { exercise: 'Exercise 1.1', questionNumber: 'Q1(i)' },
    { exercise: 'Exercise 1.1', questionNumber: 'Q2(a)' },
    { exercise: 'Exercise 1.1', questionNumber: 'Q3' },
    { exercise: 'Exercise 1.2', questionNumber: 'Q1(ii)' },
    { exercise: 'Exercise 1.2', questionNumber: 'Q1(i)' },
    { exercise: 'Exercise 1.2', questionNumber: 'Q1(v)' },
    { exercise: 'Exercise 1.2', questionNumber: 'Q1(iv)' },
  ];

  const ordered = sortExerciseProblemsByQuestionAndPart(
    shuffled,
    (p) => p.exercise,
    (p) => p.questionNumber,
  );

  assert.deepEqual(
    ordered.map((p) => `${p.exercise} :: ${normalizeQuestionPartLabel(p.questionNumber)}`),
    [
      'Exercise 1.1 :: Q1 (a)',
      'Exercise 1.1 :: Q1 (i)',
      'Exercise 1.1 :: Q1 (z)',
      'Exercise 1.1 :: Q2 (a)',
      'Exercise 1.1 :: Q2 (b)',
      'Exercise 1.1 :: Q3',
      'Exercise 1.2 :: Q1 (i)',
      'Exercise 1.2 :: Q1 (ii)',
      'Exercise 1.2 :: Q1 (iv)',
      'Exercise 1.2 :: Q1 (v)',
    ],
  );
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
  // A single numbered question asking for a definition does NOT unlock definitions/examples for the whole exercise
  assert.equal(
    isExerciseOnlyText('Exercise 1.1\n1. Define prime numbers and give an example\n2. 2x + 4 = 10'),
    true,
  );
  // Explicit user instruction outside numbered questions DOES allow definitions and examples
  assert.equal(
    isExerciseOnlyText('Please show definitions and examples\nExercise 1.1\n1. 2x + 4 = 10'),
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

test('stripUnrequestedExerciseTheory removes extra examples, definitions, Urdu theory, and formulas from exercise solve data', async () => {
  const {
    explicitlyRequestsDefinitionsOrExamples,
    isUnrequestedExampleOrDefLabel,
    stripUnrequestedExerciseTheory,
  } = await import('./exerciseHelpers.ts');

  assert.equal(
    explicitlyRequestsDefinitionsOrExamples('Exercise 2.1\n1. Define set\n2. Solve 2x + 4 = 10'),
    false,
  );
  assert.equal(
    explicitlyRequestsDefinitionsOrExamples('Also show definitions and examples\nExercise 2.1\n1. 2x + 4 = 10'),
    true,
  );
  assert.equal(isUnrequestedExampleOrDefLabel('Solved Example 1'), true);
  assert.equal(isUnrequestedExampleOrDefLabel('Illustration 2'), true);
  assert.equal(isUnrequestedExampleOrDefLabel('Def 1'), true);
  assert.equal(isUnrequestedExampleOrDefLabel('Note'), true);
  assert.equal(isUnrequestedExampleOrDefLabel('Q1 (a)'), false);

  const mixed = [
    {
      exercise: 'Exercise 2.1',
      questionNumber: 'Def 1',
      kind: 'topic' as const,
      question: 'Prime numbers have two factors.',
      definition: 'A number > 1 with two factors.',
      definitionUr: 'ایسا عدد جس کے دو اجزا ہوں۔',
      explanation: 'Only 1 and itself divide it.',
      explanationUr: 'صرف 1 اور خود سے تقسیم ہوتا ہے۔',
      keyFormula: 'factors = 2',
    },
    {
      exercise: 'Exercise 2.1',
      questionNumber: 'Worked Example 1',
      kind: 'problem' as const,
      question: 'Example: Solve x + 1 = 3',
      definition: 'Add/subtract rule',
    },
    {
      exercise: 'Exercise 2.1',
      questionNumber: 'Q1 (a)',
      kind: 'topic' as const,
      question: 'Solve 2x + 4 = 10',
      definition: 'Linear equation definition',
      definitionUr: 'خطی مساوات کی تعریف',
      explanation: 'Extra explanation',
      explanationUr: 'اضافی وضاحت',
      keyFormula: 'ax + b = c',
    },
    {
      exercise: 'Exercise 2.1',
      questionNumber: 'Q2',
      kind: 'topic' as const,
      question: 'Define prime numbers and give an example.',
      definition: 'A number greater than 1 with exactly two factors.',
    },
  ];

  const stripped = stripUnrequestedExerciseTheory(mixed, { forceExerciseStrict: true });
  assert.deepEqual(
    stripped.map((p) => p.questionNumber),
    ['Q1 (a)', 'Q2'],
  );
  assert.equal(stripped[0].kind, 'problem');
  assert.equal(stripped[0].definition, undefined);
  assert.equal(stripped[0].definitionUr, undefined);
  assert.equal(stripped[0].explanation, undefined);
  assert.equal(stripped[0].explanationUr, undefined);
  assert.equal(stripped[0].keyFormula, undefined);
  // Question explicitly asking for a definition keeps its answer
  assert.equal(stripped[1].questionNumber, 'Q2');
  assert.equal(stripped[1].definition, 'A number greater than 1 with exactly two factors.');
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

test('theoretical questions inside exercises are kept and routed to AI solver for statement-only theory answers', async () => {
  const { isTheoreticalExerciseQuestion } = await import('./exerciseHelpers.ts');
  const { solveMathLocally } = await import('./localMathSolver.ts');

  assert.equal(isTheoreticalExerciseQuestion('Q1. Define a ray.'), true);
  assert.equal(isTheoreticalExerciseQuestion('Q2. Differentiate between a line and a ray.'), true);
  assert.equal(isTheoreticalExerciseQuestion('Q3. True or False: Every square is a rectangle.'), true);
  assert.equal(isTheoreticalExerciseQuestion('Q4. List three properties of a parallelogram.'), true);
  assert.equal(isTheoreticalExerciseQuestion('Q5. Fill in the blanks: A triangle has ___ sides.'), true);
  assert.equal(isTheoreticalExerciseQuestion('Q6. Solve 2x + 4 = 10'), false);

  const mixedExercise = [
    'Exercise 2.1',
    'Definition: Extra textbook note not numbered.',
    'Q1. Define a prime number.',
    'Q2. 2x + 4 = 10',
  ].join('\n');
  assert.equal(solveMathLocally(mixedExercise), null);

  const subPartTheory = [
    'Exercise 2.2',
    'Q1. Answer the following:',
    '(a) What is a rational number?',
    '(b) 3 + 4 * 2',
  ].join('\n');
  assert.equal(solveMathLocally(subPartTheory), null);
});

test('splitInlineSubParts lists all parts one by one as Q1 (a), Q1 (b) or Q1 (i), Q1 (ii) before Q2', async () => {
  const { splitInlineSubParts } = await import('./exerciseHelpers.ts');
  const { parseUnsolvedQuestionList } = await import('./mathEngine.ts');
  const { parseRawTextIntoEditableRows } = await import('./inputQuality.ts');

  const alpha = splitInlineSubParts('Solve: (a) 2x + 4 = 10  (b) 3y - 1 = 8  (c) z + 5 = 9');
  assert.ok(alpha);
  assert.equal(alpha.stem, 'Solve');
  assert.deepEqual(
    alpha.parts.map((p) => p.partLabel),
    ['(a)', '(b)', '(c)'],
  );

  const roman = splitInlineSubParts('Evaluate: (i) 3 + 4 * 2  (ii) 25% of 80  (iii) 3/4 + 1/2');
  assert.ok(roman);
  assert.deepEqual(
    roman.parts.map((p) => p.partLabel),
    ['(i)', '(ii)', '(iii)'],
  );

  // MCQs and Latin abbreviations must NOT be split as sub-parts
  assert.equal(splitInlineSubParts('Which is prime? (A) 4 (B) 6 (C) 7 (D) 9'), null);
  assert.equal(splitInlineSubParts('Use prime numbers, e.g. 2 and i.e. smallest.'), null);

  const mixed = [
    'Exercise 1.5',
    'Q1. Solve: (a) 2x + 4 = 10  (b) 3y - 1 = 8',
    'Q2. Evaluate: (i) 3 + 4 * 2  (ii) 25% of 80',
    'Q1. (c) 5x = 25',
  ].join('\n');

  const parsed = parseUnsolvedQuestionList(mixed);
  assert.deepEqual(
    parsed.map((p) => p.questionNumber),
    ['Q1 (a)', 'Q1 (b)', 'Q1 (c)', 'Q2 (i)', 'Q2 (ii)'],
  );

  const previewRows = parseRawTextIntoEditableRows(
    'Q1. Solve: (a) 2x + 4 = 10  (b) 3y - 1 = 8\nQ2. (i) 10 + 5  (ii) 20 - 4',
  );
  assert.deepEqual(
    previewRows.map((r) => r.text),
    ['Q1 (a) 2x + 4 = 10', 'Q1 (b) 3y - 1 = 8', 'Q2 (i) 10 + 5', 'Q2 (ii) 20 - 4'],
  );
});

test('Exercise 6B with noise, wrapped lines, passive theory, and duplicate parses to exactly 10 questions', async () => {
  const { parseUnsolvedQuestionList } = await import('./mathEngine.ts');
  const { parseRawTextIntoEditableRows } = await import('./inputQuality.ts');
  const { deduplicateExerciseProblems } = await import('./exerciseHelpers.ts');

  const exercise6B = [
    'Chapter 6: Linear Equations',
    '© Oxford University Press. All rights reserved.',
    'Definition: A linear equation has degree one.',
    'Example 1: Solve x + 2 = 5',
    'Exercise 6B',
    'Solve the following questions:',
    '1. 2x + 3 = 11',
    '2. 5x - 4 = 16',
    '3. Ali bought 4 notebooks and 2 pens for Rs. 180.',
    'If each pen costs Rs. 15, find the cost of one notebook.',
    'Page 42',
    '42',
    '3. Ali bought 4 notebooks and 2 pens for Rs. 180. If each pen costs Rs. 15, find the cost of one notebook.',
    '4. 3(x + 2) = 21',
    '5. x/4 + 2 = 7',
    '6. 7x - 5 = 2x + 15',
    '7. The sum of two consecutive integers is 45.',
    'Find the smaller integer.',
    '8. 4x + 9 = 25',
    '9. 12 - 3x = 0',
    '10. 6x = 54',
    'Answers:',
    'Page 43',
  ].join('\n');

  const unsolved = parseUnsolvedQuestionList(exercise6B);
  assert.equal(unsolved.length, 10);
  assert.deepEqual(
    unsolved.map((u) => u.questionNumber),
    ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9', 'Q10'],
  );
  assert.ok(unsolved.every((u) => u.exercise === 'Exercise 6B'));
  assert.match(unsolved[2].question, /find the cost of one notebook/i);
  assert.match(unsolved[6].question, /Find the smaller integer/i);

  const editableRows = parseRawTextIntoEditableRows(exercise6B);
  assert.equal(editableRows.filter((r) => r.kind === 'exercise').length, 1);
  assert.equal(editableRows.filter((r) => r.kind === 'question').length, 10);

  // Deduplication drops noise rows, instruction-only parent rows with sub-parts, and exact duplicates
  const withPhantom = [
    { exercise: 'Exercise 6B', questionNumber: 'Q1', question: 'Page 42' },
    { exercise: 'Exercise 6B', questionNumber: 'Q2', question: 'Simplify the following:' },
    { exercise: 'Exercise 6B', questionNumber: 'Q2 (a)', question: '2x + 4 = 10', answer: 'x = 3', steps: ['2x = 6'] },
    { exercise: 'Exercise 6B', questionNumber: 'Q2 (b)', question: '3x - 6 = 9', answer: 'x = 5', steps: ['3x = 15'] },
    { exercise: 'Exercise 6B', questionNumber: 'Q2 (a)', question: '2x + 4 = 10' },
  ];
  const deduped = deduplicateExerciseProblems(withPhantom);
  assert.deepEqual(
    deduped.map((d) => d.questionNumber),
    ['Q2 (a)', 'Q2 (b)'],
  );
  assert.equal(deduped[0].answer, 'x = 3');
});

test('formatFullQuestionText and stripLeadingQuestionPartPrefix output full Q1 (a) 2+3 form without duplicates', async () => {
  const { formatFullQuestionText, stripLeadingQuestionPartPrefix } = await import('./exerciseHelpers.ts');

  assert.equal(formatFullQuestionText('Q1 (a)', '2+3'), 'Q1 (a) 2+3');
  assert.equal(formatFullQuestionText('Q1 (a)', '(a) 2+3'), 'Q1 (a) 2+3');
  assert.equal(formatFullQuestionText('Question 1 (a)', 'Q1 (a) 2+3'), 'Q1 (a) 2+3');
  assert.equal(formatFullQuestionText('Q1 (b)', 'Solve:\n(b) 5+7'), 'Q1 (b) Solve: 5+7');
  assert.equal(formatFullQuestionText('Question 2', 'Q2. 8-3'), 'Q2 8-3');
  assert.equal(formatFullQuestionText(undefined, '4+6', 1), 'Q2 4+6');
  assert.equal(stripLeadingQuestionPartPrefix('Q1 (a)', '(a) 2+3'), '2+3');
  assert.equal(stripLeadingQuestionPartPrefix('Q1 (a)', 'Q1. (a) 2+3'), '2+3');
});

test('detectExerciseHeading recognizes Self Practice 8A and nested sub-parts sort and format cleanly', async () => {
  const {
    detectExerciseHeading,
    parseQuestionPartLabel,
    formatFullQuestionText,
    sortExerciseProblemsByQuestionAndPart,
  } = await import('./exerciseHelpers.ts');

  assert.equal(detectExerciseHeading('Self Practice 8A'), 'Self Practice 8A');
  assert.equal(detectExerciseHeading('self practice 12'), 'Self Practice 12');
  assert.equal(detectExerciseHeading('Quick Practice 3'), 'Quick Practice 3');
  assert.equal(detectExerciseHeading('Mental Math'), 'Mental Math');
  assert.equal(detectExerciseHeading('Test Yourself'), 'Test Yourself');

  const pA1 = parseQuestionPartLabel('Q1 (a)(i)', 0);
  assert.equal(pA1.parentLabel, 'Q1');
  assert.equal(pA1.partLabel, '(a)(i)');
  assert.equal(pA1.displayLabel, 'Q1 (a)(i)');
  assert.equal(pA1.isPart, true);

  const pB10 = parseQuestionPartLabel('Question 1. (b) (x)', 1);
  assert.equal(pB10.displayLabel, 'Q1 (b)(x)');
  assert.equal(pB10.isPart, true);

  assert.equal(formatFullQuestionText('Q1 (a)(i)', '(a)(i) 2 9/10'), 'Q1 (a)(i) 2 9/10');
  assert.equal(formatFullQuestionText('Q1 (b)(x)', 'Q1 (b)(x) 0.75'), 'Q1 (b)(x) 0.75');

  const scrambled = [
    { exercise: 'Self Practice 8A', questionNumber: 'Q1 (b)(x)', value: '0.75' },
    { exercise: 'Self Practice 8A', questionNumber: 'Q1 (a)(vi)', value: '2 8/25' },
    { exercise: 'Self Practice 8A', questionNumber: 'Q1 (b)(ii)', value: '0.47' },
    { exercise: 'Self Practice 8A', questionNumber: 'Q1 (a)(i)', value: '1/5' },
  ];
  const sorted = sortExerciseProblemsByQuestionAndPart(
    scrambled,
    (x) => x.exercise,
    (x) => x.questionNumber,
  );
  assert.deepEqual(
    sorted.map((x) => x.questionNumber),
    ['Q1 (a)(i)', 'Q1 (a)(vi)', 'Q1 (b)(ii)', 'Q1 (b)(x)'],
  );
});
