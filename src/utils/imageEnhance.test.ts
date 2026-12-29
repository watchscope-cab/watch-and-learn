import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isGarbledPdfText,
  sharpenImageRgba,
  stretchImageContrastRgba,
  stripRtfFormatting,
} from './imageEnhance.ts';

test('isGarbledPdfText flags sparse or broken font-encoded text layers', () => {
  assert.equal(isGarbledPdfText(''), true);
  assert.equal(isGarbledPdfText('Page 1'), true);
  assert.equal(isGarbledPdfText('\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFDabcdefghijabcdefghijabcdefghij'), true);
  assert.equal(
    isGarbledPdfText('Chapter 1: Matrices and Determinants\nExercise 1.1 Question 1: Find the order.'),
    false,
  );
});

test('stretchImageContrastRgba boosts low-contrast dim photos toward readable black-on-white', () => {
  const pixels = new Uint8ClampedArray(64 * 4);
  for (let i = 0; i < 64; i++) {
    const val = i < 32 ? 95 : 155;
    pixels[i * 4] = val;
    pixels[i * 4 + 1] = val;
    pixels[i * 4 + 2] = val;
    pixels[i * 4 + 3] = 255;
  }
  const changed = stretchImageContrastRgba(pixels);
  assert.equal(changed, true);
  assert.equal(pixels[0], 0);
  assert.equal(pixels[63 * 4], 255);
});

test('sharpenImageRgba keeps pixel bounds safe on small images', () => {
  const pixels = new Uint8ClampedArray(9 * 4).fill(120);
  // Bright center pixel
  pixels[4 * 4] = 200;
  pixels[4 * 4 + 1] = 200;
  pixels[4 * 4 + 2] = 200;
  sharpenImageRgba(pixels, 3, 3, 0.5);
  assert.ok(pixels[4 * 4] > 200 && pixels[4 * 4] <= 255);
});

test('stripRtfFormatting extracts readable plain text from RTF documents', () => {
  const rtf = '{\\rtf1\\ansi Exercise 1.1\\par Question 1: Solve 2x + 4 = 10\\par}';
  const plain = stripRtfFormatting(rtf);
  assert.match(plain, /Exercise 1\.1/);
  assert.match(plain, /Question 1: Solve 2x \+ 4 = 10/);
  assert.ok(!plain.includes('\\par'));
});
