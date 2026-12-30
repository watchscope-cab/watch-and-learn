import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMyDocumentPayloads,
  formatExtractedBookAsBookish,
  sanitizeFirestoreDocId,
} from './myDocumentsConstants.ts';
import type { ExtractedReaderBook } from '../types/bookReader.ts';

const rawBook: ExtractedReaderBook = {
  id: 'my book/2026 #1!',
  bookName: 'ﬁnd Algebra x^2 Guide',
  subject: 'Mathematics',
  classLevel: 9,
  curriculum: 'PTB',
  pageCount: 12,
  sourceFiles: ['chapter1.pdf'],
  usedAi: true,
  usedOcr: false,
  extractedAt: '2026-12-30T06:00:00.000Z',
  warnings: ['Check equa-\ntion signs'],
  chapters: [
    {
      id: 'ch 1!',
      chapterNumber: '1',
      title: 'Quadratic Equa-\ntions x^2 <= 9',
      pageRange: '1-12',
      examples: [
        {
          id: 'eg 1',
          label: 'Example 1',
          statement: 'Solve x^2 - 4 = 0 where a_1 = 1',
          solution: 'x^2 = 4 => x = +- sqrt(4)',
          answer: 'x = +-2',
        },
      ],
      exercises: [
        {
          id: 'ex 1.1',
          title: 'Exercise 1.1',
          number: '1.1',
          questions: [
            {
              id: 'q1',
              number: 'Q1',
              type: 'short',
              statement: 'Evaluate 10^-2 * 50',
              parts: [
                {
                  id: 'q1a',
                  label: '(a)',
                  text: 'Simplify \\frac{x^2 + 1}{2} >= 3',
                  answer: 'x^2 >= 5',
                  steps: [
                    { lhs: 'x^2 + 1', op: '>=', rhs: '6', note: 'Multiply by 2' },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

test('sanitizeFirestoreDocId produces rule-safe Firestore document IDs', () => {
  assert.equal(sanitizeFirestoreDocId('my book/2026 #1!'), 'my_book_2026_1');
  assert.ok(sanitizeFirestoreDocId('').startsWith('doc_'));
});

test('formatExtractedBookAsBookish converts all extracted fields to authentic bookish style', () => {
  const formatted = formatExtractedBookAsBookish(rawBook);
  assert.equal(formatted.bookName, 'find Algebra x² Guide');
  assert.equal(formatted.chapters[0].title, 'Quadratic Equations x² ≤ 9');
  assert.equal(formatted.chapters[0].examples[0].statement, 'Solve x² - 4 = 0 where a₁ = 1');
  assert.equal(formatted.chapters[0].examples[0].solution, 'x² = 4 => x = ± √(4)');
  assert.equal(formatted.chapters[0].examples[0].answer, 'x = ±2');
  assert.equal(formatted.chapters[0].exercises[0].questions[0].statement, 'Evaluate 10⁻² × 50');
  assert.equal(formatted.chapters[0].exercises[0].questions[0].parts[0].text, 'Simplify (x² + 1)/2 ≥ 3');
  assert.equal(formatted.chapters[0].exercises[0].questions[0].parts[0].answer, 'x² ≥ 5');
  assert.equal(formatted.chapters[0].exercises[0].questions[0].parts[0].steps?.[0].lhs, 'x² + 1');
  assert.equal(formatted.warnings[0], 'Check equation signs');
});

test('buildMyDocumentPayloads binds uid and computes accurate counts', () => {
  const { meta, chapters } = buildMyDocumentPayloads('user_abc_123', rawBook);
  assert.equal(meta.uid, 'user_abc_123');
  assert.equal(meta.docId, 'my_book_2026_1');
  assert.equal(meta.chapterCount, 1);
  assert.equal(meta.exampleCount, 1);
  assert.equal(meta.exerciseCount, 1);
  assert.equal(meta.questionCount, 1);
  assert.equal(chapters.length, 1);
  assert.equal(chapters[0].uid, 'user_abc_123');
  assert.equal(chapters[0].docId, 'my_book_2026_1');
  assert.equal(chapters[0].order, 0);
});
