import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatBookStyleWriting,
  toSubscriptIfPossible,
  toSuperscriptIfPossible,
} from './bookStyleFormat.ts';

test('formatBookStyleWriting converts exponents, subscripts, radicals, and operators into book style', () => {
  assert.equal(formatBookStyleWriting('x^2 + 2x + 1 = 0'), 'x² + 2x + 1 = 0');
  assert.equal(formatBookStyleWriting('10^-3 * 5 <= 2'), '10⁻³ × 5 ≤ 2');
  assert.equal(formatBookStyleWriting('a_1 + a_2 = T_n'), 'a₁ + a₂ = Tₙ');
  assert.equal(formatBookStyleWriting('sqrt(b^2 - 4ac)'), '√(b² - 4ac)');
  assert.equal(formatBookStyleWriting('x = (-b +- sqrt(D)) / 2a'), 'x = (-b ± √(D)) / 2a');
  assert.equal(formatBookStyleWriting('\\frac{x^2 + 1}{2} >= 3'), '(x² + 1)/2 ≥ 3');
  assert.equal(formatBookStyleWriting('90 deg + 45^o'), '90° + 45°');
});

test('formatBookStyleWriting repairs PDF ligatures, broken hyphenation, and spacing without corrupting words', () => {
  assert.equal(formatBookStyleWriting('ﬁnd the equa-\ntion value ( a ) ,'), 'find the equation value (a),');
  assert.equal(formatBookStyleWriting('user_name_test'), 'user_name_test');
  assert.equal(formatBookStyleWriting('Exercise 2.1: Fractions'), 'Exercise 2.1: Fractions');
});

test('toSuperscriptIfPossible and toSubscriptIfPossible map valid tokens and reject unsupported chars', () => {
  assert.equal(toSuperscriptIfPossible('2'), '²');
  assert.equal(toSuperscriptIfPossible('-3'), '⁻³');
  assert.equal(toSuperscriptIfPossible('n'), 'ⁿ');
  assert.equal(toSuperscriptIfPossible('abc!'), null);

  assert.equal(toSubscriptIfPossible('12'), '₁₂');
  assert.equal(toSubscriptIfPossible('n'), 'ₙ');
  assert.equal(toSubscriptIfPossible('?'), null);
});
