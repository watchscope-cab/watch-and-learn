import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyDocumentFile,
  mergeExtractedTexts,
  relabelBatchProblems,
  formatDurationLabel,
} from './documentBatch.ts';

test('classifyDocumentFile recognizes text, docx, pdf, images, and rejects unsupported types', () => {
  assert.equal(classifyDocumentFile('notes.txt', 'text/plain'), 'text');
  assert.equal(classifyDocumentFile('sheet.csv', ''), 'text');
  assert.equal(classifyDocumentFile('homework.md', 'text/markdown'), 'text');
  assert.equal(classifyDocumentFile('worksheet.docx', ''), 'docx');
  assert.equal(classifyDocumentFile('exam.PDF', 'application/pdf'), 'pdf');
  assert.equal(classifyDocumentFile('photo.jpg', 'image/jpeg'), 'image');
  assert.equal(classifyDocumentFile('scan.heic', ''), 'image');
  assert.equal(classifyDocumentFile('archive.zip', 'application/zip'), 'unsupported');
});

test('mergeExtractedTexts omits headers for single file and labels multiple files cleanly', () => {
  assert.equal(mergeExtractedTexts([]), '');
  assert.equal(mergeExtractedTexts([{ fileName: 'a.txt', text: '3x + 5 = 20' }]), '3x + 5 = 20');
  assert.equal(
    mergeExtractedTexts([
      { fileName: 'page1.pdf', text: 'Q1: 2x = 8' },
      { fileName: 'page2.txt', text: '   ' },
      { fileName: 'page3.docx', text: 'Q1: 5x = 25' },
    ]),
    '--- page1.pdf ---\nQ1: 2x = 8\n\n--- page3.docx ---\nQ1: 5x = 25',
  );
});

test('relabelBatchProblems preserves single-doc labels and prevents collisions across multiple docs', () => {
  const single = relabelBatchProblems([
    { fileName: 'a.pdf', problems: [{ questionNumber: 'Q1(a)' }, { questionNumber: '' }] },
  ]);
  assert.deepEqual(
    single.map((p) => p.questionNumber),
    ['Q1(a)', 'Q2'],
  );

  const singleEach = relabelBatchProblems([
    { fileName: 'a.png', problems: [{ questionNumber: 'Q1' }] },
    { fileName: 'b.png', problems: [{ questionNumber: 'Q1' }] },
  ]);
  assert.deepEqual(
    singleEach.map((p) => p.questionNumber),
    ['Q1', 'Q2'],
  );

  const multiParts = relabelBatchProblems([
    { fileName: 'a.pdf', problems: [{ questionNumber: 'Q1(a)' }, { questionNumber: 'Q1(b)' }] },
    { fileName: 'b.pdf', problems: [{ questionNumber: 'Q1' }] },
  ]);
  assert.deepEqual(
    multiParts.map((p) => p.questionNumber),
    ['D1·Q1(a)', 'D1·Q1(b)', 'D2·Q1'],
  );
});

test('formatDurationLabel formats sub-200ms as instantly and seconds cleanly', () => {
  assert.equal(formatDurationLabel(45), 'instantly');
  assert.equal(formatDurationLabel(199), 'instantly');
  assert.equal(formatDurationLabel(1340), 'in 1.3s');
});
