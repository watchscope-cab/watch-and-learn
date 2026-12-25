import test from 'node:test';
import assert from 'node:assert/strict';
import { groupPdfTextItemsIntoLines } from './offlinePdf';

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
