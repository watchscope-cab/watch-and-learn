import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatBookMinus,
  hasBookMathSyntax,
  normalizeLatexToBookText,
  parseBookMath,
  parseBookSubscripts,
  tokenizeBookTypography,
} from './bookMathParser';

test('normalizeLatexToBookText converts trig, geometry, calculus, and Greek LaTeX commands', () => {
  assert.equal(normalizeLatexToBookText('\\sin^2\\theta + \\cos^2\\theta = 1'), 'sin^2θ + cos^2θ = 1');
  assert.equal(normalizeLatexToBookText('\\triangle ABC \\cong \\triangle DEF'), '△ ABC ≅ △ DEF');
  assert.equal(normalizeLatexToBookText('\\angle ABC = 90^{\\circ}'), '∠ ABC = 90°');
  assert.equal(normalizeLatexToBookText('\\alpha + \\beta = \\pi'), 'α + β = π');
  assert.equal(normalizeLatexToBookText('$$\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1$$'), 'lim_{x → 0} \\frac{sin x}{x} = 1');
  // Preserve currency dollars
  assert.equal(normalizeLatexToBookText('Pay $14 and get $6 change'), 'Pay $14 and get $6 change');
  // Preserve structured commands for AST parser
  assert.equal(normalizeLatexToBookText('\\dfrac{a}{b}'), '\\frac{a}{b}');
  assert.equal(normalizeLatexToBookText('\\bar{x}'), '\\overline{x}');
});

test('parseBookMath parses stacked limits in Unicode, ASCII, and LaTeX forms', () => {
  assert.deepEqual(parseBookMath('lim(x→0) [sin(x) / x] = 1'), [
    { type: 'limit', operator: 'lim', sub: 'x→0' },
    { type: 'text', value: ' [sin(x) / x] = 1' },
  ]);

  assert.deepEqual(parseBookMath('lim(x→c⁻) f(x) = lim(x→c⁺) f(x)'), [
    { type: 'limit', operator: 'lim', sub: 'x→c⁻' },
    { type: 'text', value: ' f(x) = ' },
    { type: 'limit', operator: 'lim', sub: 'x→c⁺' },
    { type: 'text', value: ' f(x)' },
  ]);

  assert.deepEqual(parseBookMath('\\lim_{x \\to \\infty} \\frac{1}{x}'), [
    { type: 'limit', operator: 'lim', sub: 'x → ∞' },
    { type: 'text', value: ' ' },
    { type: 'fraction', num: '1', den: 'x' },
  ]);

  assert.deepEqual(parseBookMath('lim x->2 (x+3)'), [
    { type: 'limit', operator: 'lim', sub: 'x→2' },
    { type: 'text', value: ' (x+3)' },
  ]);
});

test('parseBookMath parses definite and indefinite integrals and evaluation brackets', () => {
  assert.deepEqual(parseBookMath('∫₁³ (2x + 1) dx'), [
    { type: 'integral', kind: 'int', lower: '1', upper: '3' },
    { type: 'text', value: ' (2x + 1) dx' },
  ]);

  assert.deepEqual(parseBookMath('∫₀² 3x² dx'), [
    { type: 'integral', kind: 'int', lower: '0', upper: '2' },
    { type: 'text', value: ' 3x² dx' },
  ]);

  assert.deepEqual(parseBookMath('\\int_{0}^{\\pi/2} \\sin(x) dx'), [
    { type: 'integral', kind: 'int', lower: '0', upper: 'π/2' },
    { type: 'text', value: ' sin(x) dx' },
  ]);

  assert.deepEqual(parseBookMath('[x² + x]₁³ = 12 - 2'), [
    { type: 'evalBracket', inner: 'x² + x', lower: '1', upper: '3' },
    { type: 'text', value: ' = 12 - 2' },
  ]);

  assert.deepEqual(parseBookMath('∮ F·dr'), [
    { type: 'integral', kind: 'oint', lower: undefined, upper: undefined },
    { type: 'text', value: ' F·dr' },
  ]);
});

test('parseBookMath parses summations, products, LaTeX fractions, radicals, and geometry/vector accents', () => {
  assert.deepEqual(parseBookMath('∑_{i=1}^{n} i^2'), [
    { type: 'bigop', symbol: '∑', lower: 'i=1', upper: 'n' },
    { type: 'text', value: ' i^2' },
  ]);

  assert.deepEqual(parseBookMath('∏_{k=1}^{4} k'), [
    { type: 'bigop', symbol: '∏', lower: 'k=1', upper: '4' },
    { type: 'text', value: ' k' },
  ]);

  assert.deepEqual(parseBookMath('\\sqrt[3]{27} + \\frac{x^2 - 9}{x - 3}'), [
    { type: 'radical', index: '3', radicand: '27' },
    { type: 'text', value: ' + ' },
    { type: 'fraction', num: 'x^2 - 9', den: 'x - 3' },
  ]);

  assert.deepEqual(parseBookMath('\\overline{AB} ∥ \\overline{CD}'), [
    { type: 'over', style: 'bar', content: 'AB' },
    { type: 'text', value: ' ∥ ' },
    { type: 'over', style: 'bar', content: 'CD' },
  ]);

  assert.deepEqual(parseBookMath('\\vec{a} · \\vec{b} = 0'), [
    { type: 'over', style: 'vec', content: 'a' },
    { type: 'text', value: ' · ' },
    { type: 'over', style: 'vec', content: 'b' },
    { type: 'text', value: ' = 0' },
  ]);

  assert.deepEqual(parseBookMath('â = a / |a|'), [
    { type: 'over', style: 'hat', content: 'a' },
    { type: 'text', value: ' = a / |a|' },
  ]);

  assert.deepEqual(parseBookMath('\\overleftrightarrow{AB} ⊥ \\overrightarrow{CD}'), [
    { type: 'over', style: 'line', content: 'AB' },
    { type: 'text', value: ' ⊥ ' },
    { type: 'over', style: 'ray', content: 'CD' },
  ]);
});

test('parseBookSubscripts handles Unicode subscripts, ASCII subscripts, and stacked sub+sup pairs', () => {
  assert.deepEqual(parseBookSubscripts('a₁² + a₂² + a₃²'), [
    { type: 'text', value: 'a' },
    { type: 'scriptPair', sub: '1', sup: '2' },
    { type: 'text', value: ' + a' },
    { type: 'scriptPair', sub: '2', sup: '2' },
    { type: 'text', value: ' + a' },
    { type: 'scriptPair', sub: '3', sup: '2' },
  ]);

  assert.deepEqual(parseBookSubscripts('log_10(x) + V_cyl'), [
    { type: 'text', value: 'log' },
    { type: 'sub', value: '10' },
    { type: 'text', value: '(x) + V' },
    { type: 'sub', value: 'cyl' },
  ]);

  assert.deepEqual(parseBookSubscripts('x_i^2'), [
    { type: 'text', value: 'x' },
    { type: 'scriptPair', sub: 'i', sup: '2' },
  ]);

  // Preserve normal snake_case multi-word identifiers
  assert.deepEqual(parseBookSubscripts('file_name_test'), [
    { type: 'text', value: 'file_name_test' },
  ]);
});

test('tokenizeBookTypography styles functions upright, variables/Greek/vertices italic, and preserves English prose', () => {
  const trigTokens = tokenizeBookTypography('sin θ + cos θ');
  assert.equal(trigTokens.find((t) => t.value === 'sin')?.kind, 'func');
  assert.equal(trigTokens.find((t) => t.value === 'θ')?.kind, 'italic');
  assert.equal(trigTokens.find((t) => t.value === 'cos')?.kind, 'func');

  const geomTokens = tokenizeBookTypography('△ABC ≅ △DEF');
  assert.equal(geomTokens.find((t) => t.value === '△')?.kind, 'geom');
  assert.equal(geomTokens.find((t) => t.value === 'ABC')?.kind, 'italic');
  assert.equal(geomTokens.find((t) => t.value === '≅')?.kind, 'geom');
  assert.equal(geomTokens.find((t) => t.value === 'DEF')?.kind, 'italic');

  const proseTokens = tokenizeBookTypography('Find a right-angled triangle');
  assert.equal(proseTokens.find((t) => t.value === 'a')?.kind, 'plain');
  assert.equal(formatBookMinus('right-angled and step-by-step'), 'right-angled and step-by-step');
  assert.equal(formatBookMinus('x - 3 = -5'), 'x − 3 = −5');

  const diffTokens = tokenizeBookTypography('2x dx + dy');
  assert.equal(diffTokens.find((t) => t.value === 'dx')?.kind, 'italic');
  assert.equal(diffTokens.find((t) => t.value === 'dy')?.kind, 'italic');

  assert.equal(hasBookMathSyntax('x² + x'), true);
  assert.equal(hasBookMathSyntax('90°'), true);
  assert.equal(hasBookMathSyntax('lim_{x→0}'), true);
});
