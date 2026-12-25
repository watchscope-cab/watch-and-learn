import test from 'node:test';
import assert from 'node:assert/strict';
import { isInsideRadicalGroup, parseBookishRadicals } from './radicalParser.ts';

test('parseBookishRadicals parses simple numeric and variable square roots', () => {
  assert.deepEqual(parseBookishRadicals('√144'), [
    { type: 'radical', index: null, radicand: '144' },
  ]);
  assert.deepEqual(parseBookishRadicals('5√2 + 3√2 = 8√2'), [
    { type: 'text', value: '5' },
    { type: 'radical', index: null, radicand: '2' },
    { type: 'text', value: ' + 3' },
    { type: 'radical', index: null, radicand: '2' },
    { type: 'text', value: ' = 8' },
    { type: 'radical', index: null, radicand: '2' },
  ]);
  assert.deepEqual(parseBookishRadicals('Check divisors up to √n'), [
    { type: 'text', value: 'Check divisors up to ' },
    { type: 'radical', index: null, radicand: 'n' },
  ]);
  assert.deepEqual(parseBookishRadicals('Take √r²'), [
    { type: 'text', value: 'Take ' },
    { type: 'radical', index: null, radicand: 'r²' },
  ]);
});

test('parseBookishRadicals parses parenthesized, nested, brace, and word-form roots', () => {
  assert.deepEqual(parseBookishRadicals('√(b² - 4ac)'), [
    { type: 'radical', index: null, radicand: 'b² - 4ac' },
  ]);
  assert.deepEqual(parseBookishRadicals('d = √((x₂ - x₁)² + (y₂ - y₁)²)'), [
    { type: 'text', value: 'd = ' },
    { type: 'radical', index: null, radicand: '(x₂ - x₁)² + (y₂ - y₁)²' },
  ]);
  assert.deepEqual(parseBookishRadicals('sqrt(81) + √{x+1}'), [
    { type: 'radical', index: null, radicand: '81' },
    { type: 'text', value: ' + ' },
    { type: 'radical', index: null, radicand: 'x+1' },
  ]);
  assert.deepEqual(parseBookishRadicals('√(2/3)'), [
    { type: 'radical', index: null, radicand: '2/3' },
  ]);
  assert.deepEqual(parseBookishRadicals('√(2 + √3)'), [
    { type: 'radical', index: null, radicand: '2 + √3' },
  ]);
});

test('parseBookishRadicals parses cube and fourth roots', () => {
  assert.deepEqual(parseBookishRadicals('∛27 + cbrt(8) + ∜16'), [
    { type: 'radical', index: '3', radicand: '27' },
    { type: 'text', value: ' + ' },
    { type: 'radical', index: '3', radicand: '8' },
    { type: 'text', value: ' + ' },
    { type: 'radical', index: '4', radicand: '16' },
  ]);
});

test('parseBookishRadicals leaves bare symbols, unclosed parens, and identifiers intact', () => {
  assert.deepEqual(parseBookishRadicals('√('), [{ type: 'text', value: '√(' }]);
  assert.deepEqual(parseBookishRadicals('Only split under √.'), [
    { type: 'text', value: 'Only split under √.' },
  ]);
  assert.deepEqual(parseBookishRadicals('mySqrt(9)'), [{ type: 'text', value: 'mySqrt(9)' }]);
  assert.deepEqual(parseBookishRadicals('√ab'), [
    { type: 'radical', index: null, radicand: 'ab' },
  ]);
});

test('isInsideRadicalGroup protects fractions inside radicals', () => {
  const expr = '√(2/3) + 1/4';
  assert.equal(isInsideRadicalGroup(expr, expr.indexOf('/')), true);
  assert.equal(isInsideRadicalGroup(expr, expr.lastIndexOf('/')), false);

  const fnExpr = 'sqrt(a / b) + x/y';
  assert.equal(isInsideRadicalGroup(fnExpr, fnExpr.indexOf('/')), true);
  assert.equal(isInsideRadicalGroup(fnExpr, fnExpr.lastIndexOf('/')), false);
});
