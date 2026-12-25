import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBookishFractions } from './fractionParser.ts';

test('parseBookishFractions converts numeric, algebraic, mixed, and parenthesized fractions', () => {
  assert.deepEqual(parseBookishFractions('2/3 + 3/4'), [
    { type: 'fraction', num: '2', den: '3' },
    { type: 'text', value: ' + ' },
    { type: 'fraction', num: '3', den: '4' },
  ]);

  assert.deepEqual(parseBookishFractions('x = 30 / 3'), [
    { type: 'text', value: 'x = ' },
    { type: 'fraction', num: '30', den: '3' },
  ]);

  assert.deepEqual(parseBookishFractions('1 5/12'), [
    { type: 'text', value: '1 ' },
    { type: 'fraction', num: '5', den: '12' },
  ]);

  assert.deepEqual(parseBookishFractions('(-b ± √D) / 2a'), [
    { type: 'fraction', num: '-b ± √D', den: '2a' },
  ]);

  assert.deepEqual(parseBookishFractions('(P × R × T) / 100'), [
    { type: 'fraction', num: 'P × R × T', den: '100' },
  ]);

  assert.deepEqual(parseBookishFractions('R/100'), [
    { type: 'fraction', num: 'R', den: '100' },
  ]);
});

test('parseBookishFractions converts unicode fraction characters like ½ and ¾', () => {
  assert.deepEqual(parseBookishFractions('Area = ½ × b × h'), [
    { type: 'text', value: 'Area = ' },
    { type: 'fraction', num: '1', den: '2' },
    { type: 'text', value: ' × b × h' },
  ]);
});

test('parseBookishFractions preserves units, dates, URLs, and prose pairs', () => {
  assert.deepEqual(parseBookishFractions('60 km/h'), [
    { type: 'text', value: '60 km/h' },
  ]);
  assert.deepEqual(parseBookishFractions('9.8 m/s²'), [
    { type: 'text', value: '9.8 m/s²' },
  ]);
  assert.deepEqual(parseBookishFractions('21/12/2026'), [
    { type: 'text', value: '21/12/2026' },
  ]);
  assert.deepEqual(parseBookishFractions('profit/loss ratio'), [
    { type: 'text', value: 'profit/loss ratio' },
  ]);
  assert.deepEqual(parseBookishFractions('Speed = Distance / Time'), [
    { type: 'text', value: 'Speed = Distance / Time' },
  ]);
});

test('parseBookishFractions supports powers inside fractions and preserves fractional exponents', () => {
  assert.deepEqual(parseBookishFractions('x^2/a^2 + y²/b² = 1'), [
    { type: 'fraction', num: 'x^2', den: 'a^2' },
    { type: 'text', value: ' + ' },
    { type: 'fraction', num: 'y²', den: 'b²' },
    { type: 'text', value: ' = 1' },
  ]);
  assert.deepEqual(parseBookishFractions('a⁵/a²'), [
    { type: 'fraction', num: 'a⁵', den: 'a²' },
  ]);
  assert.deepEqual(parseBookishFractions('3x^2 / 2'), [
    { type: 'fraction', num: '3x^2', den: '2' },
  ]);
  assert.deepEqual(parseBookishFractions('x^(1/2)'), [
    { type: 'text', value: 'x^(1/2)' },
  ]);
  assert.deepEqual(parseBookishFractions('P × (1 + R/100)^T'), [
    { type: 'text', value: 'P × (1 + ' },
    { type: 'fraction', num: 'R', den: '100' },
    { type: 'text', value: ')^T' },
  ]);
  assert.deepEqual(parseBookishFractions('2^(3+1) / 2^2'), [
    { type: 'fraction', num: '2^(3+1)', den: '2^2' },
  ]);
});

test('parseBookishFractions converts derivatives, factorials, function ratios, norms, and multi-paren fractions', () => {
  assert.deepEqual(parseBookishFractions('dy/dx = 2x'), [
    { type: 'fraction', num: 'dy', den: 'dx' },
    { type: 'text', value: ' = 2x' },
  ]);
  assert.deepEqual(parseBookishFractions('(d²y/dx²)³ + dy/dx = 0'), [
    { type: 'text', value: '(' },
    { type: 'fraction', num: 'd²y', den: 'dx²' },
    { type: 'text', value: ')³ + ' },
    { type: 'fraction', num: 'dy', den: 'dx' },
    { type: 'text', value: ' = 0' },
  ]);
  assert.deepEqual(parseBookishFractions('nPr = n! / (n - r)!'), [
    { type: 'text', value: 'nPr = ' },
    { type: 'fraction', num: 'n!', den: '(n - r)!' },
  ]);
  assert.deepEqual(parseBookishFractions('5! / (2! × 3!)'), [
    { type: 'fraction', num: '5!', den: '2! × 3!' },
  ]);
  assert.deepEqual(parseBookishFractions('lim(x→0) [sin(x) / x] = 1'), [
    { type: 'text', value: 'lim(x→0) [' },
    { type: 'fraction', num: 'sin(x)', den: 'x' },
    { type: 'text', value: '] = 1' },
  ]);
  assert.deepEqual(parseBookishFractions('P(A | B) = P(A ∩ B) / P(B)'), [
    { type: 'text', value: 'P(A | B) = ' },
    { type: 'fraction', num: 'P(A ∩ B)', den: 'P(B)' },
  ]);
  assert.deepEqual(parseBookishFractions('(x - 3)(x + 3) / (x - 3)'), [
    { type: 'fraction', num: '(x - 3)(x + 3)', den: 'x - 3' },
  ]);
  assert.deepEqual(parseBookishFractions('â = a / |a|'), [
    { type: 'text', value: 'â = ' },
    { type: 'fraction', num: 'a', den: '|a|' },
  ]);
  assert.deepEqual(parseBookishFractions('log(M/N)'), [
    { type: 'text', value: 'log(' },
    { type: 'fraction', num: 'M', den: 'N' },
    { type: 'text', value: ')' },
  ]);
  assert.deepEqual(parseBookishFractions('words/min and sin/cos stay text'), [
    { type: 'text', value: 'words/min and sin/cos stay text' },
  ]);
});

test('parseBookishFractions preserves fractions inside radicals and parses radical fractions', () => {
  assert.deepEqual(parseBookishFractions('√(2/3)'), [{ type: 'text', value: '√(2/3)' }]);
  assert.deepEqual(parseBookishFractions('sqrt(a / b)'), [{ type: 'text', value: 'sqrt(a / b)' }]);
  assert.deepEqual(parseBookishFractions('6 / √3'), [
    { type: 'fraction', num: '6', den: '√3' },
  ]);
  assert.deepEqual(parseBookishFractions('√3 / 2'), [
    { type: 'fraction', num: '√3', den: '2' },
  ]);
  assert.deepEqual(parseBookishFractions('√a / √b'), [
    { type: 'fraction', num: '√a', den: '√b' },
  ]);
});

