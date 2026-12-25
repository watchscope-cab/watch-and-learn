import test from 'node:test';
import assert from 'node:assert/strict';
import { solveWordProblemLocally } from './localWordProblemSolver.ts';

test('solveWordProblemLocally solves speed, distance, and time problems', () => {
  const sp = solveWordProblemLocally('A train travels 180 km in 3 hours. What is its average speed?');
  assert.ok(sp);
  assert.equal(sp.answer, '60 km/h');

  const dist = solveWordProblemLocally('A car drives at 55 km/h for 4 hours. Find the distance traveled.');
  assert.ok(dist);
  assert.equal(dist.answer, '220 km');
});

test('solveWordProblemLocally solves unitary proportion, discount, profit/loss, and interest', () => {
  const unit = solveWordProblemLocally('If 4 notebooks cost $12, how much do 7 notebooks cost?');
  assert.ok(unit);
  assert.equal(unit.answer, '$21');

  const disc = solveWordProblemLocally('Find the final price after a discount of 20% on $80');
  assert.ok(disc);
  assert.equal(disc.answer, '$64');

  const profit = solveWordProblemLocally('A shopkeeper bought a bag for $500 and sold it for $625. Find the profit percent.');
  assert.ok(profit);
  assert.equal(profit.answer, '25% profit');

  const si = solveWordProblemLocally('Find the simple interest on a principal of $1000 at 5% for 3 years.');
  assert.ok(si);
  assert.equal(si.answer, '$150');

  const ci = solveWordProblemLocally('Find the compound interest on principal 1000 at 10% for 2 years.');
  assert.ok(ci);
  assert.equal(ci.answer, '210');
});

test('solveWordProblemLocally solves geometry, statistics, ratio sharing, and probability', () => {
  const rect = solveWordProblemLocally('Find the area of a rectangle with length 12 cm and width 5 cm');
  assert.ok(rect);
  assert.equal(rect.answer, '60 cm²');

  const perim = solveWordProblemLocally('Find the perimeter of a rectangle with length 12 m and width 5 m');
  assert.ok(perim);
  assert.equal(perim.answer, '34 m');

  const mean = solveWordProblemLocally('Find the mean of 10, 20, 30, 40, 50');
  assert.ok(mean);
  assert.equal(mean.answer, '30');

  const median = solveWordProblemLocally('Median of 7, 2, 9, 4');
  assert.ok(median);
  assert.equal(median.answer, '5.5');

  const ratio = solveWordProblemLocally('Divide $120 in the ratio 2:3');
  assert.ok(ratio);
  assert.equal(ratio.answer, '$48 : $72');

  const prob = solveWordProblemLocally('A bag has 3 red and 5 blue balls. Find the probability of picking a red ball.');
  assert.ok(prob);
  assert.equal(prob.answer, '3/8');
});

test('solveWordProblemLocally returns null for complex or multi-clause word problems so AI handles them', () => {
  const ages = solveWordProblemLocally(
    'Maria is 4 years older than twice her brother Sam. The sum of their ages is 34. How old is each?',
  );
  assert.equal(ages, null);

  const twoStageSpeed = solveWordProblemLocally(
    'A train travels 120 km in 2 hours and then travels another 60 km in 3 hours. Find the average speed.',
  );
  assert.equal(twoStageSpeed, null);

  const semiAnnualCI = solveWordProblemLocally(
    'Find the compound interest on principal $1000 at 10% for 2 years compounded half-yearly.',
  );
  assert.equal(semiAnnualCI, null);

  const multiInline = solveWordProblemLocally(
    'Q1. Solve: (a) 2x + 4 = 10 (b) 3y - 1 = 8 Q2. A train travels 180 km in 3 hours. What is its average speed? Q3. Find the area of a rectangle with length 12 cm and width 5 cm.',
  );
  assert.equal(multiInline, null);

  const unitPeriod = solveWordProblemLocally('If 5 pens cost $15, how much do 8 pens cost.');
  assert.ok(unitPeriod);
  assert.equal(unitPeriod.answer, '$24');
});
