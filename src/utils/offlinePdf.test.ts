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

