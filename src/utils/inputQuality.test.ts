import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assessInputQuality,
  parseRawTextIntoEditableRows,
  remapUnsolvedIndicesAfterDelete,
  serializeEditableRows,
} from './inputQuality.ts';

test('assessInputQuality flags images and scanned PDFs as low quality', () => {
  const imgResult = assessInputQuality({
    fileName: 'photo.jpg',
    mimeType: 'image/jpeg',
    width: 1600,
    height: 1200,
  });
  assert.equal(imgResult.isLowQuality, true);
  assert.ok(imgResult.reasons.length >= 1);

  const scanPdfResult = assessInputQuality({
    fileName: 'notes.pdf',
    mimeType: 'application/pdf',
    hasNativePdfText: false,
    scanNote: 'scanned PDF · OCR ready',
  });
  assert.equal(scanPdfResult.isLowQuality, true);
});

test('assessInputQuality flags noisy OCR text and short broken lines', () => {
  const noisy = assessInputQuality({
    fileName: 'sheet.txt',
    mimeType: 'text/plain',
    extractedText: '1. 2x + 3 = 7\n||| ~~\n¤¤ ##\na\nb\nc',
  });
  assert.equal(noisy.isLowQuality, true);
  assert.ok(noisy.reasons.some((r) => /noisy|broken/i.test(r)));

  const cleanDigital = assessInputQuality({
    fileName: 'homework.pdf',
    mimeType: 'application/pdf',
    hasNativePdfText: true,
    extractedText: '1. Solve 2x + 3 = 11\n2. Find 15% of 200',
  });
  assert.equal(cleanDigital.isLowQuality, false);
  assert.equal(cleanDigital.reasons.length, 0);
});

test('parseRawTextIntoEditableRows preserves exercises and skips file headers', () => {
  const raw = '--- page1.jpg ---\nExercise 1.2\n1. 2x + 4 = 10\n2. 3x - 1 = 8\n';
  const rows = parseRawTextIntoEditableRows(raw);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].kind, 'exercise');
  assert.equal(rows[1].kind, 'question');
  assert.equal(rows[1].exerciseLabel, 'Exercise 1.2');
  assert.equal(rows[2].text, '2. 3x - 1 = 8');

  const withoutBad = rows.filter((_, i) => i !== 1);
  assert.equal(serializeEditableRows(withoutBad), 'Exercise 1.2\n2. 3x - 1 = 8');
});

test('remapUnsolvedIndicesAfterDelete drops deleted index and shifts higher ones down', () => {
  const prev = new Set([0, 2, 4]);
  const afterDelete1 = remapUnsolvedIndicesAfterDelete(prev, 1);
  assert.deepEqual([...afterDelete1].sort((a, b) => a - b), [0, 1, 3]);

  const afterDelete2 = remapUnsolvedIndicesAfterDelete(prev, 2);
  assert.deepEqual([...afterDelete2].sort((a, b) => a - b), [0, 3]);
});

test('parseRawTextIntoEditableRows and serializeEditableRows keep two files strictly isolated', () => {
  const twoFiles = [
    '--- fileA.pdf ---',
    'Exercise 1.1',
    'Q1: 2x + 3 = 11',
    '',
    '--- fileB.pdf ---',
    'Q1: 2x + 3 = 11',
    'Q2: 5x = 25',
  ].join('\n');

  const rows = parseRawTextIntoEditableRows(twoFiles);
  const qRows = rows.filter((r) => r.kind === 'question');
  assert.equal(qRows.length, 3);
  assert.equal(qRows[0].fileName, 'fileA.pdf');
  assert.equal(qRows[0].exerciseLabel, 'Exercise 1.1');
  assert.equal(qRows[1].fileName, 'fileB.pdf');
  assert.equal(qRows[1].exerciseLabel, undefined);
  assert.equal(qRows[2].fileName, 'fileB.pdf');

  const serialized = serializeEditableRows(rows);
  assert.match(serialized, /--- fileA\.pdf ---/);
  assert.match(serialized, /--- fileB\.pdf ---/);
  assert.equal((serialized.match(/Q1: 2x \+ 3 = 11/g) || []).length, 2);
});

test('parseRawTextIntoEditableRows preserves Self Practice 8A, nested Q1 (a)(i), mixed fractions, and compare boxes', () => {
  const sample = [
    'Self Practice 8A',
    '1. (a) (i) 1/5 (ii) 3/4 (iii) 2 9/10',
    '2. (e) 62 1/2% (f) 133 1/3%',
    '4. (a) 5/8 □ 70% (b) 64% □ 3/5',
  ].join('\n');

  const rows = parseRawTextIntoEditableRows(sample);
  assert.equal(rows[0].kind, 'exercise');
  assert.equal(rows[0].text, 'Self Practice 8A');

  const qTexts = rows.filter((r) => r.kind === 'question').map((r) => r.text);
  assert.ok(qTexts.some((t) => t.startsWith('Q1 (a)(i)') && t.includes('1/5')));
  assert.ok(qTexts.some((t) => t.startsWith('Q1 (a)(ii)') && t.includes('3/4')));
  assert.ok(qTexts.some((t) => t.startsWith('Q1 (a)(iii)') && t.includes('2 9/10')));
  assert.ok(qTexts.some((t) => t.startsWith('Q2 (e)') && t.includes('62 1/2%')));
  assert.ok(qTexts.some((t) => t.startsWith('Q2 (f)') && t.includes('133 1/3%')));
  assert.ok(qTexts.some((t) => t.startsWith('Q4 (a)') && t.includes('5/8 □ 70%')));
  assert.ok(qTexts.some((t) => t.startsWith('Q4 (b)') && t.includes('64% □ 3/5')));
});
