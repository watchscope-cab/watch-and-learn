import test from 'node:test';
import assert from 'node:assert/strict';
import { assessPdfTextLayerQuality, groupPdfTextItemsIntoLines } from './offlinePdf';

test('groupPdfTextItemsIntoLines sorts top-to-bottom and left-to-right', () => {
  const text = groupPdfTextItemsIntoLines([
    { str: '10', x: 120, y: 700 },
    { str: '1. 2x + 4 =', x: 40, y: 701 },
    { str: '2. 25% of 80', x: 40, y: 670 },
    { str: '   ', x: 80, y: 650 },
  ]);
  assert.equal(text, '1. 2x + 4 = 10\n2. 25% of 80');
});

test('groupPdfTextItemsIntoLines returns empty string for blank input', () => {
  assert.equal(groupPdfTextItemsIntoLines([]), '');
  assert.equal(groupPdfTextItemsIntoLines([{ str: '   ', x: 0, y: 0 }]), '');
});

test('groupPdfTextItemsIntoLines joins split character/word spans cleanly using width', () => {
  const text = groupPdfTextItemsIntoLines([
    { str: 'Ex', x: 40, y: 720, width: 12, height: 10 },
    { str: 'ercise', x: 52.3, y: 720, width: 30, height: 10 },
    { str: '1', x: 87, y: 720, width: 6, height: 10 },
    { str: '.', x: 93, y: 720, width: 3, height: 10 },
    { str: '1', x: 96, y: 720, width: 6, height: 10 },
  ]);
  assert.equal(text, 'Exercise 1.1');
});

test('groupPdfTextItemsIntoLines reconstructs raised superscripts and lowered subscripts in book style', () => {
  const text = groupPdfTextItemsIntoLines([
    { str: 'x', x: 40, y: 700, width: 6, height: 10 },
    { str: '2', x: 46.2, y: 703.5, width: 4, height: 6.5 },
    { str: '+', x: 54, y: 700, width: 7, height: 10 },
    { str: 'a', x: 64, y: 700, width: 6, height: 10 },
    { str: '1', x: 70.2, y: 697.5, width: 4, height: 6.5 },
  ]);
  assert.equal(text, 'x² + a₁');
});

test('groupPdfTextItemsIntoLines reads full left column before right column on two-column worksheets', () => {
  const text = groupPdfTextItemsIntoLines([
    { str: '1. 2x + 3 = 11', x: 40, y: 720, width: 90, height: 10 },
    { str: '4. 5x - 1 = 19', x: 320, y: 720, width: 90, height: 10 },
    { str: '2. 3x + 2 = 14', x: 40, y: 690, width: 90, height: 10 },
    { str: '5. 7x + 4 = 25', x: 320, y: 690, width: 90, height: 10 },
    { str: '3. 4x - 5 = 11', x: 40, y: 660, width: 90, height: 10 },
    { str: '6. 8x - 2 = 30', x: 320, y: 660, width: 90, height: 10 },
  ]);
  assert.equal(
    text,
    [
      '1. 2x + 3 = 11',
      '2. 3x + 2 = 14',
      '3. 4x - 5 = 11',
      '4. 5x - 1 = 19',
      '5. 7x + 4 = 25',
      '6. 8x - 2 = 30',
    ].join('\n'),
  );
});

test('assessPdfTextLayerQuality accepts clean PDFs and flags sparse, garbled, or broken-fraction layers', () => {
  const clean = assessPdfTextLayerQuality(
    'Exercise 6B\n1. Solve 2x + 3 = 11\n2. Solve 5x - 4 = 16\n3. Find the value of x if 3x = 18',
    1,
  );
  assert.equal(clean.reliable, true);
  assert.equal(clean.reasons.length, 0);

  const sparse = assessPdfTextLayerQuality('Exercise 6B', 1);
  assert.equal(sparse.reliable, false);

  const brokenFractions = assessPdfTextLayerQuality('1.\n3\n4\n+\n1\n2\n=\n?\n', 1);
  assert.equal(brokenFractions.reliable, false);

  const missingGlyphs = assessPdfTextLayerQuality(
    'Exercise 6B\n1. 2x □ 3 = 11\n2. 5x □ 4 = 16\n3. 7x + 1 = 15',
    1,
  );
  assert.equal(missingGlyphs.reliable, false);

  const brokenOps = assessPdfTextLayerQuality(
    'Exercise 2.1\n1. Find x = +\n2. Evaluate 5 ×\n3. Solve 2x + 4 = 10',
    1,
  );
  assert.equal(brokenOps.reliable, false);
});


