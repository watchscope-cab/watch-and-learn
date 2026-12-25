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
