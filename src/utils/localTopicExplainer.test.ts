import test from 'node:test';
import assert from 'node:assert/strict';
import { explainTopicLocally, looksLikeTopicQuery } from './localTopicExplainer.ts';

test('explainTopicLocally explains curriculum topics with definition, explanation, and example', () => {
  const frac = explainTopicLocally('Fractions');
  assert.ok(frac, 'Fractions should match offline');
  assert.equal(frac.kind, 'topic');
  assert.match(frac.topic, /Fractions/i);
  assert.ok(frac.definition && frac.definition.length > 15);
  assert.ok(frac.explanation && frac.explanation.length > 20);
  assert.ok(frac.keyFormula && frac.keyFormula.length > 3);
  assert.ok(frac.steps.length >= 2);
  assert.ok(frac.answer.length > 0);

  const quad = explainTopicLocally('define quadratic equations');
  assert.ok(quad);
  assert.equal(quad.kind, 'topic');
  assert.match(quad.topic, /Quadratic/i);

  const bodmas = explainTopicLocally('What is BODMAS?');
  assert.ok(bodmas);
  assert.match(bodmas.topic, /BODMAS/i);
});

test('explainTopicLocally covers extra core school topics and phrasing variants', () => {
  const prime = explainTopicLocally('Prime Numbers');
  assert.ok(prime);
  assert.equal(prime.topic, 'Prime Numbers');
  assert.match(prime.definition || '', /greater than 1/i);

  const pyth = explainTopicLocally('explain Pythagoras theorem with example');
  assert.ok(pyth);
  assert.equal(pyth.topic, 'Pythagoras Theorem');
  assert.equal(pyth.keyFormula, 'a² + b² = c²');

  const si = explainTopicLocally('Simple Interest definition');
  assert.ok(si);
  assert.equal(si.topic, 'Simple Interest');
  assert.match(si.keyFormula || '', /P × R × T/);

  const lcm = explainTopicLocally('LCM and HCF');
  assert.ok(lcm);
  assert.match(lcm.topic, /LCM & HCF/i);

  const prob = explainTopicLocally('probability');
  assert.ok(prob);
  assert.equal(prob.topic, 'Probability');
});

test('looksLikeTopicQuery rejects equations, arithmetic, and word problems with numbers', () => {
  assert.equal(looksLikeTopicQuery('3x + 5 = 20'), false);
  assert.equal(looksLikeTopicQuery('2/3 + 3/4'), false);
  assert.equal(looksLikeTopicQuery('Find 25% of 160'), false);
  assert.equal(looksLikeTopicQuery('A train travels 120 km in 2 hours. Find its speed.'), false);
  assert.equal(looksLikeTopicQuery('Find the simple interest on $1000 at 5% for 3 years.'), false);
  assert.equal(looksLikeTopicQuery('Q1. 2x = 10\nQ2. 3x = 12'), false);
  assert.equal(explainTopicLocally('2/3 + 3/4'), null);
  assert.equal(explainTopicLocally('Find the simple interest on $1000 at 5% for 3 years.'), null);

  // Unknown online-only topic should still look like a topic query so server.ts uses topic prompt
  assert.equal(looksLikeTopicQuery('Binomial Theorem'), true);
  assert.equal(explainTopicLocally('Binomial Theorem'), null);
});

test('looksLikeTheoryLine and parseTheoryLineLocally extract definitions, formulas, and examples', async () => {
  const { looksLikeTheoryLine, parseTheoryLineLocally } = await import('./localTopicExplainer.ts');
  const { solveMathLocally } = await import('./localMathSolver.ts');

  assert.equal(looksLikeTheoryLine('Definition: A prime number is a natural number greater than 1 with two factors.'), true);
  assert.equal(looksLikeTheoryLine('Isosceles Triangle: A triangle that has two equal sides.'), true);
  assert.equal(looksLikeTheoryLine('2x + 5 = 17'), false);
  assert.equal(looksLikeTheoryLine('1. Solve 2x + 5 = 17'), false);

  const primeDef = parseTheoryLineLocally('Definition: A prime number is a natural number greater than 1 with only two factors. e.g. 2, 3, 5, 7');
  assert.ok(primeDef);
  assert.equal(primeDef.kind, 'topic');
  assert.match(primeDef.definition || '', /prime number/i);
  assert.match(primeDef.explanation || '', /building blocks|evenly/i);
  assert.match(primeDef.question, /2, 3, 5, 7/);

  const customDef = parseTheoryLineLocally('Theorem: A straight angle always measures exactly 180 degrees.');
  assert.ok(customDef);
  assert.equal(customDef.kind, 'topic');
  assert.match(customDef.definition || '', /180 degrees/);
  assert.ok(customDef.steps.length >= 2);

  const mixed = solveMathLocally([
    'Exercise 1.1',
    'Definition: A prime number is a number greater than 1 divisible only by 1 and itself.',
    'Example: 2, 3, 5, 7, 11',
    '1. Solve 2x + 5 = 17',
  ].join('\n'));
  assert.ok(mixed && mixed.length === 1);
  assert.equal(mixed[0].kind, 'problem');
  assert.equal(mixed[0].exercise, 'Exercise 1.1');
  assert.equal(mixed[0].questionNumber, 'Q1');
  assert.equal(mixed[0].answer, 'x = 6');
  assert.equal(mixed[0].definition, undefined);
  assert.equal(mixed[0].explanation, undefined);

  const standaloneTheory = solveMathLocally(
    'Definition: A prime number is a number greater than 1 divisible only by 1 and itself.\nExample: 2, 3, 5, 7, 11',
  );
  assert.ok(standaloneTheory && standaloneTheory.length === 1);
  assert.equal(standaloneTheory[0].kind, 'topic');
  assert.match(standaloneTheory[0].question, /2, 3, 5, 7, 11/);
});
