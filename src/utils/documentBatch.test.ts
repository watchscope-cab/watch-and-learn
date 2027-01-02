import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_MB,
  classifyDocumentFile,
  isFileWithinUploadLimit,
  mergeExtractedTexts,
  relabelBatchProblems,
  formatDurationLabel,
  runWithConcurrency,
  splitMergedFileTexts,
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

test('upload limit accepts files up to 100 MB and rejects larger files', () => {
  assert.equal(MAX_UPLOAD_MB, 100);
  assert.equal(MAX_UPLOAD_BYTES, 100 * 1024 * 1024);
  assert.equal(isFileWithinUploadLimit(0), true);
  assert.equal(isFileWithinUploadLimit(25 * 1024 * 1024), true);
  assert.equal(isFileWithinUploadLimit(MAX_UPLOAD_BYTES), true);
  assert.equal(isFileWithinUploadLimit(MAX_UPLOAD_BYTES + 1), false);
  assert.equal(isFileWithinUploadLimit(-1), false);
});

test('runWithConcurrency preserves order, caps parallelism, and isolates failures', async () => {
  let active = 0;
  let maxActive = 0;
  const settled = await runWithConcurrency([10, 20, 30, 40, 50], 2, async (item, idx) => {
    active += 1;
    maxActive = Math.max(maxActive, active);
    await new Promise((resolve) => setTimeout(resolve, item === 20 ? 15 : 5));
    active -= 1;
    if (idx === 2) throw new Error('boom');
    return item * 2;
  });

  assert.ok(maxActive <= 2);
  assert.equal(settled.length, 5);
  assert.deepEqual(settled[0], { status: 'fulfilled', value: 20 });
  assert.deepEqual(settled[1], { status: 'fulfilled', value: 40 });
  assert.equal(settled[2].status, 'rejected');
  assert.deepEqual(settled[3], { status: 'fulfilled', value: 80 });
  assert.deepEqual(settled[4], { status: 'fulfilled', value: 100 });
});

test('splitMergedFileTexts separates multi-file text cleanly without mixing data', () => {
  assert.deepEqual(splitMergedFileTexts(''), []);
  assert.deepEqual(splitMergedFileTexts('Q1: 2+3', 'solo.pdf'), [
    { fileName: 'solo.pdf', text: 'Q1: 2+3' },
  ]);

  const merged = mergeExtractedTexts([
    { fileName: 'first.pdf', text: 'Exercise 1.1\nQ1: 2x + 3 = 11' },
    { fileName: 'second.pdf', text: 'Exercise 1.1\nQ1: 5x = 25' },
  ]);
  assert.deepEqual(splitMergedFileTexts(merged), [
    { fileName: 'first.pdf', text: 'Exercise 1.1\nQ1: 2x + 3 = 11' },
    { fileName: 'second.pdf', text: 'Exercise 1.1\nQ1: 5x = 25' },
  ]);
});
