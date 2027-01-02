import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeMathAnswer,
  parseNumericValue,
  checkPracticeAnswer,
  computeTopicProgress,
  formatSolutionPlainText,
  formatAnswerKeyList,
  isSolutionSolved,
  partitionQuestionList,
  filterQuestionList,
  getSolvedProblems,
  buildWordDocumentHtml,
  validateSolveInput,
  parseUnsolvedQuestionList,
} from './mathEngine';
import type { MathSolution, PracticeProblem } from '../types/math';

test('normalizeMathAnswer strips variable prefixes, unicode symbols, and extra spaces', () => {
  assert.equal(normalizeMathAnswer('x = 5'), '5');
  assert.equal(normalizeMathAnswer('  2 / 3  '), '2/3');
  assert.equal(normalizeMathAnswer('3 × 4 − 2'), '3*4-2');
});

test('parseNumericValue handles integers, decimals, fractions, and mixed numbers', () => {
  assert.equal(parseNumericValue('42'), 42);
  assert.equal(parseNumericValue('3/4'), 0.75);
  assert.equal(parseNumericValue('1 5/12'), 1 + 5 / 12);
  assert.equal(parseNumericValue('-2 1/2'), -2.5);
  assert.equal(parseNumericValue('1/0'), null);
});

test('checkPracticeAnswer accepts equivalent formats and rejects empty or wrong answers', () => {
  assert.equal(checkPracticeAnswer('x = 5', ['5', 'x = 5']), true);
  assert.equal(checkPracticeAnswer('0.75', ['3/4']), true);
  assert.equal(checkPracticeAnswer('1 5/12', ['17/12']), true);
  assert.equal(checkPracticeAnswer('Rs. 200 and Rs. 300', ['200, 300', 'Rs. 200 and Rs. 300']), true);
  assert.equal(checkPracticeAnswer('   ', ['5']), false);
  assert.equal(checkPracticeAnswer('6', ['5']), false);
});

test('computeTopicProgress returns accurate counts and rounded percentages', () => {
  const sampleProblems: PracticeProblem[] = [
    {
      id: 'p1',
      difficulty: 'Foundation',
      prompt: '1 + 1',
      placeholder: '2',
      acceptedAnswers: ['2'],
      hint: 'Add',
      solution: { topic: 'T', question: '1+1', steps: [], answer: '2' },
    },
    {
      id: 'p2',
      difficulty: 'Intermediate',
      prompt: '2 + 2',
      placeholder: '4',
      acceptedAnswers: ['4'],
      hint: 'Add',
      solution: { topic: 'T', question: '2+2', steps: [], answer: '4' },
    },
    {
      id: 'p3',
      difficulty: 'Challenge',
      prompt: '3 + 3',
      placeholder: '6',
      acceptedAnswers: ['6'],
      hint: 'Add',
      solution: { topic: 'T', question: '3+3', steps: [], answer: '6' },
    },
  ];
  assert.deepEqual(computeTopicProgress(sampleProblems, ['p1', 'p3']), {
    completed: 2,
    total: 3,
    percent: 67,
  });
  assert.deepEqual(computeTopicProgress([], ['p1']), {
    completed: 0,
    total: 0,
    percent: 0,
  });
});

test('formatSolutionPlainText and buildWordDocumentHtml escape HTML and preserve vertical steps', () => {
  const sol: MathSolution = {
    topic: 'Linear <Equations>',
    question: '2x + 3 = 11',
    steps: [
      { lhs: '2x + 3', op: '=', rhs: '11', note: 'Given equation' },
      { lhs: '2x', op: '=', rhs: '8', note: 'Subtract 3' },
      { lhs: 'x', op: '=', rhs: '4', note: 'Divide by 2' },
    ],
    answer: 'x = 4',
  };
  const plain = formatSolutionPlainText([sol]);
  assert.match(plain, /Q1 2x \+ 3 = 11/);
  assert.match(plain, /x = 4\s+\(Divide by 2\)/);

  const html = buildWordDocumentHtml([sol]);
  assert.match(html, /Linear &lt;Equations&gt;/);
  assert.match(html, /Q1 2x \+ 3 = 11/);
  assert.match(html, /Final Answer: x = 4/);

  const expSol: MathSolution = {
    topic: 'Exponents',
    question: '2^(3+4) ÷ 2⁵',
    steps: [{ lhs: 'Result', op: '=', rhs: '2^2', note: 'Subtract <exponents>' }],
    answer: '2^2 = 4',
  };
  const expHtml = buildWordDocumentHtml([expSol]);
  assert.match(expHtml, /2<sup [^>]*>3\+4<\/sup> ÷ 2<sup [^>]*>5<\/sup>/);
  assert.match(expHtml, /Subtract &lt;exponents&gt;/);
  assert.match(expHtml, /Final Answer: 2<sup [^>]*>2<\/sup> = 4/);

  const fracSol: MathSolution = {
    topic: 'Fractions',
    question: '2/3 + x^(1/2)',
    steps: [{ lhs: 'dy/dx', op: '=', rhs: 'a^2/b^2', note: 'Use 1/2 rule' }],
    answer: '17/12',
  };
  const fracHtml = buildWordDocumentHtml([fracSol]);
  assert.match(fracHtml, /display:inline-table/);
  assert.match(fracHtml, />2<\/span><\/span><span style="display:table-row;"><span[^>]*>3<\/span>/);
  assert.match(fracHtml, />17<\/span><\/span><span style="display:table-row;"><span[^>]*>12<\/span>/);
  assert.match(fracHtml, /x<sup [^>]*><span style="display:inline-table;[^>]*>.*>1<.*>2<.*<\/sup>/);
  assert.match(fracHtml, />a<sup [^>]*>2<\/sup><\/span>/);

  const radSol: MathSolution = {
    topic: 'Radicals',
    question: '√144 + √(2/3) + ∛27',
    steps: [{ lhs: 'd', op: '=', rhs: '√(b^2 - 4ac)', note: 'Rationalize 6 / √3' }],
    answer: '12 + √(2/3) + 3',
  };
  const radHtml = buildWordDocumentHtml([radSol]);
  assert.match(radHtml, /&#8730;<\/span><span style="border-top:1\.25px solid currentColor;[^>]*>144<\/span>/);
  assert.match(radHtml, /<sup [^>]*>3<\/sup><span [^>]*>&#8730;<\/span><span style="border-top:1\.25px solid currentColor;[^>]*>27<\/span>/);
  assert.match(radHtml, /&#8730;<\/span><span style="border-top:1\.25px solid currentColor;[^>]*><span style="display:inline-table;/);
  assert.match(radHtml, /b<sup [^>]*>2<\/sup> - 4ac/);
  assert.match(radHtml, />6<\/span><\/span><span style="display:table-row;"><span[^>]*>.*&#8730;.*3<\/span>/);
});

test('formatAnswerKeyList creates a numbered summary list with solved and unsolved counts', () => {
  const items: MathSolution[] = [
    {
      questionNumber: 'Q1(a)',
      topic: 'Linear',
      question: '2x + 4 = 10',
      steps: [{ lhs: 'x', op: '=', rhs: '3', note: 'Solve' }],
      answer: 'x = 3',
    },
    {
      questionNumber: 'Q1(b)',
      topic: 'Speed',
      question: '180 km in 3 hours',
      steps: [{ lhs: 'Speed', op: '=', rhs: '60 km/h', note: 'd/t' }],
      answer: '60 km/h',
    },
    {
      questionNumber: 'Q2',
      topic: 'Area',
      question: 'Rectangle 12 cm by 5 cm',
      steps: [],
      answer: '',
    },
  ];

  const listAll = formatAnswerKeyList(items, 'worksheet.pdf');
  assert.match(listAll, /Question List — worksheet\.pdf \(3 total · 2 solved · 1 unsolved\)/);
  assert.match(listAll, /1\. Q1\(a\): 2x \+ 4 = 10  ->  x = 3/);
  assert.match(listAll, /2\. Q1\(b\): 180 km in 3 hours  ->  60 km\/h/);
  assert.match(listAll, /3\. Q2: Rectangle 12 cm by 5 cm  ->  \[Unsolved\]/);

  const hiddenSet = new Set<number>([1]);
  assert.equal(isSolutionSolved(items[0], hiddenSet, 0), true);
  assert.equal(isSolutionSolved(items[1], hiddenSet, 1), false);
  assert.equal(isSolutionSolved(items[2], hiddenSet, 2), false);

  const part = partitionQuestionList(items, hiddenSet);
  assert.equal(part.solvedCount, 1);
  assert.equal(part.unsolvedCount, 2);
  assert.equal(filterQuestionList(part.items, 'solved').length, 1);
  assert.equal(filterQuestionList(part.items, 'unsolved').length, 2);
  assert.equal(filterQuestionList(part.items, 'all').length, 3);

  const solvedOnly = getSolvedProblems(items, hiddenSet);
  assert.equal(solvedOnly.length, 1);
  assert.equal(solvedOnly[0].questionNumber, 'Q1(a)');
  assert.equal(getSolvedProblems(items).length, 2);

  const listHidden = formatAnswerKeyList(items, 'worksheet.pdf', hiddenSet);
  assert.match(listHidden, /2\. Q1\(b\): 180 km in 3 hours  ->  \[Unsolved\]/);
});

test('validateSolveInput catches empty submissions', () => {
  assert.notEqual(validateSolveInput('   ', false), null);
  assert.equal(validateSolveInput('   ', true), null);
  assert.equal(validateSolveInput('2x + 4 = 10', false), null);
});

test('parseUnsolvedQuestionList parses numbered, sub-part, and plain lines as unsolved items', () => {
  const raw = [
    '--- Homework.txt ---',
    '1. Solve the following:',
    '(a) 2x + 5 = 15',
    '(b) 3/4 + 1/2',
    '2. Find area of circle radius 7 cm',
    '- Find the perimeter of a square side 9 cm',
    '24 + 12 ÷ 3 × 2 - 4',
    'Q3 5x - 10 = 15',
  ].join('\n');
  const parsed = parseUnsolvedQuestionList(raw, 'Class 7');
  assert.equal(parsed.length, 6);
  assert.equal(parsed[0].questionNumber, 'Q1 (a)');
  assert.equal(parsed[0].question, '2x + 5 = 15');
  assert.equal(parsed[0].topic, 'Class 7');
  assert.equal(parsed[0].steps.length, 0);
  assert.equal(parsed[0].answer, '');
  assert.equal(parsed[1].questionNumber, 'Q1 (b)');
  assert.equal(parsed[2].questionNumber, 'Q2');
  assert.equal(parsed[3].question, 'Find the perimeter of a square side 9 cm');
  assert.equal(parsed[4].questionNumber, 'Q5');
  assert.equal(parsed[4].question, '24 + 12 ÷ 3 × 2 - 4');
  assert.equal(parsed[5].questionNumber, 'Q3');
  assert.equal(parsed[5].question, '5x - 10 = 15');

  const semi = parseUnsolvedQuestionList('2x + 4 = 10; 3/4 + 1/2; 15% of 200');
  assert.equal(semi.length, 3);
  assert.equal(semi[0].question, '2x + 4 = 10');
  assert.equal(semi[1].question, '3/4 + 1/2');
  assert.equal(semi[2].question, '15% of 200');
});

