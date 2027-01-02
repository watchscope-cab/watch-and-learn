import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReaderWordHtml,
  containsUrduText,
  detectBookMetadataFromText,
  detectDocumentFileType,
  expandReaderQuestionToBoardSolutions,
  formatReaderBookAsText,
  getReaderBookStats,
  mergeReaderChapters,
  parseReaderBookFromText,
  splitQuestionIntoParts,
  UNCLEAR_TEXT_MARKER,
} from './bookReaderHelpers.ts';

test('detectDocumentFileType identifies PDF, Word, image, and camera photos', () => {
  assert.equal(detectDocumentFileType({ name: 'Class9_Math.pdf', type: 'application/pdf' }), 'pdf');
  assert.equal(detectDocumentFileType({ name: 'notes.docx', type: '' }), 'word');
  assert.equal(detectDocumentFileType({ name: 'legacy.doc', type: 'application/msword' }), 'word');
  assert.equal(detectDocumentFileType({ name: 'IMG_20261229.jpg', type: 'image/jpeg' }), 'photo');
  assert.equal(detectDocumentFileType({ name: 'page1.png', type: 'image/png' }), 'image');
});

test('detectBookMetadataFromText extracts Class, Subject, and Book Name for Pakistan curriculum', () => {
  const meta = detectBookMetadataFromText(
    'Class 9 Mathematics\nChapter 1: Matrices and Determinants\nExercise 1.1',
    'PTB_Class_9_Mathematics.pdf',
  );
  assert.equal(meta.classLevel, 9);
  assert.equal(meta.subject, 'Mathematics');
  assert.equal(meta.bookName, 'PTB Class 9 Mathematics');
});

test('parseReaderBookFromText extracts chapters, solved examples, exercises, sub-parts, MCQs, page refs, and unclear markers', () => {
  const text = [
    '[[PAGE:1]]',
    'Class 9 Mathematics',
    'Chapter 1: Matrices and Determinants',
    'Introductory paragraph about matrices that should not become a question.',
    'Example 1: Solve 2x + 4 = 10',
    'Solution: 2x = 6 so x = 3',
    'Answer: x = 3',
    '[[PAGE:2]]',
    'Exercise 1.1',
    'Question 1: Solve the following:',
    '(a) 2x + 5 = 15',
    '(b) 3x - 7 = 8',
    '(c) 5x + 10 = 30',
    'Question 2: Find the value of ???',
    '[[PAGE:3]]',
    'MCQs',
    '1. Which is equal to 2 + 3? (a) 4 (b) 5 (c) 6 (d) 7',
    'Chapter 2: Real and Complex Numbers',
    'Exercise 2.1',
    '1. Identify rational numbers.',
  ].join('\n');

  const book = parseReaderBookFromText(text, { fileName: 'Class9_Math.pdf', pageCount: 3 });
  assert.equal(book.classLevel, 9);
  assert.equal(book.subject, 'Mathematics');
  assert.equal(book.chapters.length, 2);

  const ch1 = book.chapters[0];
  assert.equal(ch1.chapterNumber, '1');
  assert.equal(ch1.title, 'Matrices and Determinants');
  assert.equal(ch1.examples.length, 1);
  assert.equal(ch1.examples[0].label, 'Example 1');
  assert.equal(ch1.examples[0].pageRef, 1);

  const ex1 = ch1.exercises[0];
  assert.equal(ex1.title, 'Exercise 1.1');
  assert.equal(ex1.questions.length, 2);
  assert.equal(ex1.questions[0].parts.length, 3);
  assert.equal(ex1.questions[0].parts[0].label, '(a)');
  assert.equal(ex1.questions[0].parts[2].label, '(c)');
  assert.equal(ex1.questions[0].pageRef, 2);
  assert.equal(ex1.questions[1].unclear, true);
  assert.ok(ex1.questions[1].statement.includes(UNCLEAR_TEXT_MARKER));

  const formatted = formatReaderBookAsText(book);
  assert.match(formatted, /BOOK INFORMATION/);
  assert.match(formatted, /CHAPTER 1: Matrices and Determinants/);
  assert.match(formatted, /Solved Examples:/);
  assert.match(formatted, /Exercises:/);

  const wordHtml = buildReaderWordHtml(book);
  assert.match(wordHtml, /Matrices and Determinants/);
  assert.match(wordHtml, /\(a\)/);

  const stats = getReaderBookStats(book);
  assert.equal(stats.totalChapters, 2);
  assert.equal(stats.totalExamples, 1);
  assert.equal(stats.totalParts, 3);
  assert.equal(stats.unclearCount, 1);
});

test('supports Urdu headings and merges duplicate chapters cleanly', () => {
  const urduText = [
    '[[PAGE:1]]',
    'باب 1: بنیادی الجبرا',
    'مثال 1: حل کریں 2x = 6',
    'حل: x = 3',
    'مشق 1.1',
    'سوال 1: درج ذیل کو حل کریں',
  ].join('\n');

  const book = parseReaderBookFromText(urduText, { fileName: 'Urdu_Math.pdf', classLevel: 9 });
  assert.equal(book.chapters.length, 1);
  assert.equal(containsUrduText(book.chapters[0].title), true);
  assert.equal(book.chapters[0].examples.length, 1);
  assert.equal(book.chapters[0].exercises[0].questions.length, 1);

  const merged = mergeReaderChapters([book.chapters, book.chapters]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].examples.length, 1);
  assert.equal(merged[0].exercises[0].questions.length, 1);

  const split = splitQuestionIntoParts('Solve: (a) x = 1 (b) x = 2', 'q9');
  assert.equal(split.parts.length, 2);
});

test('expandReaderQuestionToBoardSolutions splits multi-part questions into separate board questions', () => {
  const chapter = {
    id: 'ch1',
    chapterNumber: '1',
    title: 'Linear Equations',
    examples: [],
    exercises: [],
  };
  const multiPartQ = {
    id: 'q1',
    number: 'Q1',
    type: 'exercise' as const,
    statement: 'Solve the following:',
    parts: [
      { id: 'p1', label: '(a)', text: '2x + 5 = 15' },
      { id: 'p2', label: '(b)', text: '3x - 7 = 8' },
      { id: 'p3', label: '(c)', text: '5x + 10 = 30' },
    ],
    pageRef: 2,
  };
  const expanded = expandReaderQuestionToBoardSolutions(multiPartQ, chapter, 'Exercise 1.1', 9);
  assert.equal(expanded.length, 3);
  assert.equal(expanded[0].questionNumber, 'Q1 (a)');
  assert.equal(expanded[1].questionNumber, 'Q1 (b)');
  assert.equal(expanded[2].questionNumber, 'Q1 (c)');
  assert.match(expanded[0].question, /2x \+ 5 = 15/);
  assert.match(expanded[1].question, /3x - 7 = 8/);

  const singleMcq = {
    id: 'q2',
    number: 'Q2',
    type: 'mcq' as const,
    statement: '2 + 3 = ?',
    parts: [],
    options: ['(a) 4', '(b) 5', '(c) 6', '(d) 7'],
    pageRef: 3,
  };
  const mcqExpanded = expandReaderQuestionToBoardSolutions(singleMcq, chapter, 'MCQs', 9);
  assert.equal(mcqExpanded.length, 1);
  assert.equal(mcqExpanded[0].questionNumber, 'Q2');
});

test('normalizeReaderChapters assigns unique IDs to raw AI payloads lacking ids and deduplicates Q1 vs Question 1', async () => {
  const { normalizeReaderChapters } = await import('./bookReaderHelpers.ts');

  const rawAiBatch1 = [
    {
      chapterNumber: '1',
      title: 'Matrices',
      examples: [{ label: 'Example 1', statement: 'Find det(A)' }],
      exercises: [
        {
          title: 'Exercise 1.1',
          number: '1.1',
          questions: [
            {
              number: 'Q1',
              type: 'exercise',
              statement: 'Solve: (a) 2x = 6 (b) 3x = 9',
            },
            {
              number: 'Question 2',
              type: 'short',
              statement: 'Define a unit matrix.',
              parts: [],
            },
          ],
        },
      ],
    },
  ];
  const rawAiBatch2 = [
    {
      chapterNumber: '1',
      title: 'Matrices',
      examples: [],
      exercises: [
        {
          title: 'Exercise 1.1',
          number: '1.1',
          questions: [
            {
              number: 'Question 1',
              type: 'exercise',
              statement: 'Solve:',
              parts: [
                { label: 'a', text: '2x = 6' },
                { label: '(b)', text: '3x = 9' },
              ],
            },
          ],
        },
      ],
    },
  ];

  const normalized = normalizeReaderChapters(rawAiBatch1);
  assert.equal(normalized.length, 1);
  assert.ok(normalized[0].id.length > 0);
  assert.ok(normalized[0].examples[0].id.length > 0);
  assert.ok(normalized[0].exercises[0].id.length > 0);
  assert.equal(normalized[0].exercises[0].questions[0].parts.length, 2);
  assert.ok(normalized[0].exercises[0].questions[0].parts[0].id !== normalized[0].exercises[0].questions[0].parts[1].id);

  const merged = mergeReaderChapters([rawAiBatch1 as never, rawAiBatch2 as never]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].exercises[0].questions.length, 2);
  assert.equal(merged[0].exercises[0].questions[0].parts[0].label, '(a)');
  assert.ok(merged[0].exercises[0].questions[0].parts[0].id !== merged[0].exercises[0].questions[0].parts[1].id);
});

test('countReaderQuestionItems, applySolvedStepsToBook, and exports preserve step-by-step solutions', async () => {
  const {
    applySolvedStepsToBook,
    countReaderQuestionItems,
    readerQuestionToBoardSolution,
  } = await import('./bookReaderHelpers.ts');

  const rawWorksheet = [
    '1. Solve 2x + 4 = 10',
    '2. Find:',
    '(a) 3x = 12',
    '(b) 5x - 5 = 20',
  ].join('\n');

  const book = parseReaderBookFromText(rawWorksheet, { fileName: 'Worksheet.txt', pageCount: 1 });
  assert.equal(book.chapters.length, 1);
  assert.equal(book.chapters[0].exercises[0].questions.length, 2);
  assert.equal(countReaderQuestionItems(book.chapters), 3);

  const ch = book.chapters[0];
  const ex = ch.exercises[0];
  const q1 = ex.questions[0];
  const q2 = ex.questions[1];

  const updated = applySolvedStepsToBook(book, [
    {
      chapterId: ch.id,
      exerciseId: ex.id,
      questionId: q1.id,
      steps: [
        { lhs: '2x', op: '=', rhs: '6', note: 'Subtract 4 from both sides' },
        { lhs: 'x', op: '=', rhs: '3', note: 'Divide by 2' },
      ],
      answer: 'x = 3',
    },
    {
      chapterId: ch.id,
      exerciseId: ex.id,
      questionId: q2.id,
      partId: q2.parts[0].id,
      steps: [{ lhs: 'x', op: '=', rhs: '4', note: 'Divide both sides by 3' }],
      answer: 'x = 4',
    },
  ]);

  const uq1 = updated.chapters[0].exercises[0].questions[0];
  const uq2 = updated.chapters[0].exercises[0].questions[1];
  assert.equal(uq1.steps?.length, 2);
  assert.equal(uq1.answer, 'x = 3');
  assert.equal(uq2.parts[0].steps?.length, 1);
  assert.equal(uq2.parts[0].answer, 'x = 4');

  const boardSol = readerQuestionToBoardSolution(uq2, ch, ex.title, updated.classLevel, uq2.parts[0]);
  assert.equal(boardSol.steps.length, 1);
  assert.equal(boardSol.answer, 'x = 4');

  const txt = formatReaderBookAsText(updated);
  assert.match(txt, /Subtract 4 from both sides/);
  assert.match(txt, /Divide both sides by 3/);
  assert.match(txt, /Answer: x = 4/);

  const html = buildReaderWordHtml(updated);
  assert.match(html, /Subtract 4 from both sides/);
  assert.match(html, /Answer:<\/strong> x = 4/);
});

test('parseReaderBookFromText keeps distinct questions that share the same stem and preserves long statements', () => {
  const longPart = 'x + 1 = 2, '.repeat(250) + 'end';
  const text = [
    'Chapter 1: Equations',
    'Exercise 1.1',
    'Question 1: Solve the following:',
    '(a) 2x = 8',
    '(b) 3x = 9',
    'Question 2: Solve the following:',
    '(a) 4x = 12',
    '(b) 5x = 25',
    `Question 3: ${longPart}`,
  ].join('\n');

  const book = parseReaderBookFromText(text, { fileName: 'Long.txt' });
  const qs = book.chapters[0].exercises[0].questions;
  assert.equal(qs.length, 3);
  assert.ok(qs[2].statement.length > 2000);
});

test('expandExtractedBookToBoardSolutions expands saved documents onto board with bilingual steps', async () => {
  const { expandExtractedBookToBoardSolutions, applySolvedStepsToBook } = await import(
    './bookReaderHelpers.ts'
  );
  const { hasUrduScript } = await import('./bilingualStepNote.ts');

  const book = parseReaderBookFromText(
    [
      'Chapter 2: Linear Equations',
      'Exercise 2.1',
      'Q1. Solve:',
      '(a) 2x + 4 = 10',
      '(b) 3x = 12',
    ].join('\n'),
    { fileName: 'Ch2.txt' },
  );
  const ch = book.chapters[0];
  const ex = ch.exercises[0];
  const q1 = ex.questions[0];

  const solvedBook = applySolvedStepsToBook(book, [
    {
      chapterId: ch.id,
      exerciseId: ex.id,
      questionId: q1.id,
      partId: q1.parts[0].id,
      steps: [{ lhs: 'x', op: '=', rhs: '3', note: 'Divide both sides by 2' }],
      answer: 'x = 3',
    },
  ]);

  const boardItems = expandExtractedBookToBoardSolutions(solvedBook);
  assert.deepEqual(
    boardItems.map((b) => b.questionNumber),
    ['Question 1 (a)', 'Question 1 (b)'],
  );
  assert.equal(boardItems[0].answer, 'x = 3');
  assert.ok(boardItems[0].steps[0].noteUr && hasUrduScript(boardItems[0].steps[0].noteUr));
});
