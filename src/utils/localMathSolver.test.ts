import test from 'node:test';
import assert from 'node:assert/strict';
import { solveMathLocally, solveSingleMathLocally } from './localMathSolver.ts';

test('solveSingleMathLocally solves linear equations with variables on one or both sides', () => {
  const eq1 = solveSingleMathLocally('3x + 5 = 20');
  assert.ok(eq1);
  assert.equal(eq1.answer, 'x = 5');
  assert.ok(eq1.steps.length >= 3);

  const eq2 = solveSingleMathLocally('5x - 4 = 2x + 11');
  assert.ok(eq2);
  assert.equal(eq2.answer, 'x = 5');

  const eq3 = solveSingleMathLocally('2(y + 3) = 18');
  assert.ok(eq3);
  assert.equal(eq3.answer, 'y = 6');
});

test('solveSingleMathLocally solves quadratic equations with exact roots', () => {
  const q1 = solveSingleMathLocally('x^2 - 5x + 6 = 0');
  assert.ok(q1);
  assert.equal(q1.answer, 'x = 3, 2');

  const q2 = solveSingleMathLocally('x^2 - 9 = 0');
  assert.ok(q2);
  assert.equal(q2.answer, 'x = 3, -3');
});

test('solveSingleMathLocally evaluates BODMAS arithmetic, fractions, and percentages', () => {
  const bodmas = solveSingleMathLocally('3 + 4 * (6 - 2)');
  assert.ok(bodmas);
  assert.equal(bodmas.answer, '19');

  const frac = solveSingleMathLocally('3/4 + 1/2');
  assert.ok(frac);
  assert.equal(frac.answer, '5/4');

  const pct = solveSingleMathLocally('25% of 80');
  assert.ok(pct);
  assert.equal(pct.answer, '20');
});

test('solveMathLocally solves multi-line numbered problems and sub-parts with question numbers', () => {
  const multi = solveMathLocally('1(a) 2x + 6 = 14\n1(b) 3y - 5 = 16\n2. 15% of 200');
  assert.ok(multi);
  assert.equal(multi.length, 3);
  assert.equal(multi[0].questionNumber, 'Q1 (a)');
  assert.equal(multi[0].answer, 'x = 4');
  assert.equal(multi[1].questionNumber, 'Q1 (b)');
  assert.equal(multi[1].answer, 'y = 7');
  assert.equal(multi[2].questionNumber, 'Q2');
  assert.equal(multi[2].answer, '30');

  const withCommands = solveMathLocally('Q1(a):Solve: 2x + 6 = 14\nQ1(b) Evaluate 3 + 4 * 2');
  assert.ok(withCommands);
  assert.equal(withCommands.length, 2);
  assert.equal(withCommands[0].questionNumber, 'Q1 (a)');
  assert.equal(withCommands[0].answer, 'x = 4');
  assert.equal(withCommands[1].questionNumber, 'Q1 (b)');
  assert.equal(withCommands[1].answer, '11');

  const inc = solveSingleMathLocally('increase 200 by 15%');
  assert.ok(inc);
  assert.equal(inc.answer, '230');

  const dec = solveSingleMathLocally('80 - 25%');
  assert.ok(dec);
  assert.equal(dec.answer, '60');

  const rt = solveSingleMathLocally('√144');
  assert.ok(rt);
  assert.equal(rt.answer, '12');

  const rt2 = solveSingleMathLocally('sqrt(81)');
  assert.ok(rt2);
  assert.equal(rt2.answer, '9');

  const wordProblem = solveMathLocally('A train travels 120 km in 2 hours. Find its speed.');
  assert.ok(wordProblem);
  assert.equal(wordProblem[0].answer, '60 km/h');

  const complexWord = solveMathLocally(
    'Maria is 4 years older than twice her brother Sam. The sum of their ages is 34. How old is each?',
  );
  assert.equal(complexWord, null);
});

test('solveMathLocally pairs parent question headings with standalone sub-parts (a)-(z) and ignores file dividers', () => {
  const nested = solveMathLocally(
    '--- exam.txt ---\nQ1. Solve:\n(a) 2x + 4 = 10\n(z) 3y - 1 = 8\n2. Evaluate:\ni) 10 + 2 * 5\nii) 25% of 80',
  );
  assert.ok(nested);
  assert.equal(nested.length, 4);
  assert.deepEqual(
    nested.map((p) => p.questionNumber),
    ['Q1 (a)', 'Q1 (z)', 'Q2 (i)', 'Q2 (ii)'],
  );
  assert.deepEqual(
    nested.map((p) => p.answer),
    ['x = 3', 'y = 3', '20', '20'],
  );
});
