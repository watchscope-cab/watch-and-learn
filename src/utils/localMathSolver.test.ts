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

test('solveSingleMathLocally writes and solves percentages in bookish stacked-fraction style', async () => {
  const { parseBookishFractions } = await import('./fractionParser.ts');

  const pctOf = solveSingleMathLocally('15% of 200');
  assert.ok(pctOf);
  assert.equal(pctOf.answer, '30');
  assert.equal(pctOf.steps[1].rhs, '15/100 × 200');
  assert.ok(parseBookishFractions(pctOf.steps[1].rhs).some((p) => p.type === 'fraction'));
  assert.equal(pctOf.steps[2].rhs, '15 × 2');

  const pctUnits = solveSingleMathLocally('20% of Rs. 500');
  assert.ok(pctUnits);
  assert.equal(pctUnits.answer, 'Rs. 100');

  const pctMul = solveSingleMathLocally('25% × 80');
  assert.ok(pctMul);
  assert.equal(pctMul.answer, '20');
  assert.equal(pctMul.steps[1].rhs, '25/100 × 80');

  const pctToFrac = solveSingleMathLocally('Convert 12.5% into a fraction');
  assert.ok(pctToFrac);
  assert.equal(pctToFrac.answer, '1/8');
  assert.equal(pctToFrac.steps[1].rhs, '12.5/100');
  assert.equal(pctToFrac.steps[2].rhs, '125/1000');

  const pctToDec = solveSingleMathLocally('Express 35% as a decimal');
  assert.ok(pctToDec);
  assert.equal(pctToDec.answer, '0.35');
  assert.equal(pctToDec.steps[1].rhs, '35/100');

  const fracToPct = solveSingleMathLocally('Convert 3/4 to percentage');
  assert.ok(fracToPct);
  assert.equal(fracToPct.answer, '75%');
  assert.equal(fracToPct.steps[1].rhs, '3/4 × 100%');

  const decToPct = solveSingleMathLocally('Express 0.45 as %');
  assert.ok(decToPct);
  assert.equal(decToPct.answer, '45%');

  const whatPct = solveSingleMathLocally('What percent of 80 is 20?');
  assert.ok(whatPct);
  assert.equal(whatPct.answer, '25%');
  assert.equal(whatPct.steps[0].rhs, '20/80 × 100%');
});

test('solveMathLocally routes specific-method, rounding, check, and rich parent instruction statements to AI solver', async () => {
  const { requiresSpecificMethodOrFormat } = await import('./localMathSolver.ts');

  assert.equal(requiresSpecificMethodOrFormat('Solve x^2 - 5x + 6 = 0 by factorisation'), true);
  assert.equal(requiresSpecificMethodOrFormat('Solve 2x + 3 = 11 and check your answer'), true);
  assert.equal(requiresSpecificMethodOrFormat('Round 15% of 83 to the nearest whole number'), true);
  assert.equal(requiresSpecificMethodOrFormat('x^2 - 5x + 6 = 0'), false);
  assert.equal(requiresSpecificMethodOrFormat('15% of 200'), false);
  assert.equal(requiresSpecificMethodOrFormat('Express 35% as a decimal'), false);

  assert.equal(solveMathLocally('Solve x^2 - 5x + 6 = 0 by factorisation'), null);
  assert.equal(solveMathLocally('Solve 2x + 3 = 11 and check your answer'), null);
  assert.equal(solveMathLocally('Round 15% of 83 to the nearest whole number'), null);
  assert.equal(solveMathLocally('Q1. Solve by completing the square:\n(a) x^2 + 6x + 5 = 0'), null);
  assert.equal(solveMathLocally('Q1. Find the reciprocal of:\n(a) 3/4 + 1/2'), null);
  assert.equal(solveMathLocally('Q2. Round to 2 decimal places:\n(a) 15% of 83'), null);

  // Plain problems without extra constraints still solve locally
  assert.equal(solveMathLocally('x^2 - 5x + 6 = 0')?.[0].answer, 'x = 3, 2');
  assert.equal(solveMathLocally('15% of 200')?.[0].answer, '30');
  assert.equal(solveMathLocally('Express 35% as a decimal')?.[0].answer, '0.35');
});

test('solveMathLocally splits and solves inline sub-parts one by one before moving to the next question', () => {
  const inline = solveMathLocally(
    'Q1. Solve: (a) 2x + 4 = 10  (b) 3y - 1 = 8\nQ2. Evaluate: (i) 3 + 4 * 2  (ii) 25% of 80',
  );
  assert.ok(inline);
  assert.deepEqual(
    inline.map((p) => p.questionNumber),
    ['Q1 (a)', 'Q1 (b)', 'Q2 (i)', 'Q2 (ii)'],
  );
  assert.deepEqual(
    inline.map((p) => p.answer),
    ['x = 3', 'y = 3', '11', '20'],
  );

  // Rich parent instruction on inline parts routes to /api/solve intact
  assert.equal(
    solveMathLocally('Q1. Solve by factorisation: (a) x^2 - 5x + 6 = 0  (b) x^2 - 9 = 0'),
    null,
  );
});
