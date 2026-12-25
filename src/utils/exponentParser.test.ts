import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseBookishExponents,
  isInsideExponentGroup,
  formatBookishExponentsHtml,
} from './exponentParser.ts';

test('parseBookishExponents converts caret numbers, variables, negatives, and stops before trailing vars', () => {
  assert.deepEqual(parseBookishExponents('2^3'), [
    { type: 'text', value: '2' },
    { type: 'sup', value: '3' },
  ]);

  assert.deepEqual(parseBookishExponents('x^2 + 3x + 2'), [
    { type: 'text', value: 'x' },
    { type: 'sup', value: '2' },
    { type: 'text', value: ' + 3x + 2' },
  ]);

  assert.deepEqual(parseBookishExponents('3x^2y'), [
    { type: 'text', value: '3x' },
    { type: 'sup', value: '2' },
    { type: 'text', value: 'y' },
  ]);

  assert.deepEqual(parseBookishExponents('2^-3'), [
    { type: 'text', value: '2' },
    { type: 'sup', value: '−3' },
  ]);

  assert.deepEqual(parseBookishExponents('a^m × a^n = a^(m+n)'), [
    { type: 'text', value: 'a' },
    { type: 'sup', value: 'm' },
    { type: 'text', value: ' × a' },
    { type: 'sup', value: 'n' },
    { type: 'text', value: ' = a' },
    { type: 'sup', value: 'm+n' },
  ]);
});

test('parseBookishExponents handles parenthesized, braced, and closing-paren bases', () => {
  assert.deepEqual(parseBookishExponents('3^(2×3) ÷ 3^4'), [
    { type: 'text', value: '3' },
    { type: 'sup', value: '2×3' },
    { type: 'text', value: ' ÷ 3' },
    { type: 'sup', value: '4' },
  ]);

  assert.deepEqual(parseBookishExponents('2^{n-1}'), [
    { type: 'text', value: '2' },
    { type: 'sup', value: 'n-1' },
  ]);

  assert.deepEqual(parseBookishExponents(')^T'), [
    { type: 'text', value: ')' },
    { type: 'sup', value: 'T' },
  ]);

  assert.deepEqual(parseBookishExponents('x^(1/2)'), [
    { type: 'text', value: 'x' },
    { type: 'sup', value: '1/2' },
  ]);
});

test('parseBookishExponents converts Unicode superscript runs into consistent textbook exponents', () => {
  assert.deepEqual(parseBookishExponents('2^(3+4) ÷ 2⁵'), [
    { type: 'text', value: '2' },
    { type: 'sup', value: '3+4' },
    { type: 'text', value: ' ÷ 2' },
    { type: 'sup', value: '5' },
  ]);

  assert.deepEqual(parseBookishExponents('aⁿ⁻ʳ · bʳ'), [
    { type: 'text', value: 'a' },
    { type: 'sup', value: 'n−r' },
    { type: 'text', value: ' · b' },
    { type: 'sup', value: 'r' },
  ]);

  assert.deepEqual(parseBookishExponents('eᵏˣ'), [
    { type: 'text', value: 'e' },
    { type: 'sup', value: 'kx' },
  ]);

  assert.deepEqual(parseBookishExponents('9.8 m/s²'), [
    { type: 'text', value: '9.8 m/s' },
    { type: 'sup', value: '2' },
  ]);
});

test('parseBookishExponents handles spaced math carets while leaving lone or prose carets untouched', () => {
  assert.deepEqual(parseBookishExponents('2 ^ 3 × 2 ^ 4'), [
    { type: 'text', value: '2' },
    { type: 'sup', value: '3' },
    { type: 'text', value: ' × 2' },
    { type: 'sup', value: '4' },
  ]);
  assert.deepEqual(parseBookishExponents('2 ^ (3 + 1) ÷ 2 ^ 2'), [
    { type: 'text', value: '2' },
    { type: 'sup', value: '3 + 1' },
    { type: 'text', value: ' ÷ 2' },
    { type: 'sup', value: '2' },
  ]);
  assert.deepEqual(parseBookishExponents('press ^ key'), [
    { type: 'text', value: 'press ^ key' },
  ]);
  assert.deepEqual(parseBookishExponents('^2'), [
    { type: 'text', value: '^2' },
  ]);
});

test('isInsideExponentGroup distinguishes fractional exponents from parenthesized bases with fractions', () => {
  assert.equal(isInsideExponentGroup('x^(1/2)', 4), true);
  assert.equal(isInsideExponentGroup('2^{3/4}', 4), true);
  assert.equal(isInsideExponentGroup('P × (1 + R/100)^T', 11), false);
  assert.equal(isInsideExponentGroup('x^2/a^2', 3), false);
});

test('formatBookishExponentsHtml formats superscripts safely on pre-escaped HTML', () => {
  const escaped = '3x^2 &lt; y⁵';
  const html = formatBookishExponentsHtml(escaped);
  assert.match(html, /^3x<sup [^>]*>2<\/sup> &lt; y<sup [^>]*>5<\/sup>$/);
  assert.equal(formatBookishExponentsHtml('2x + 3 = 7'), '2x + 3 = 7');
});
