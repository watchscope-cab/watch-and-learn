import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bookQuestionPartToBoardSolution,
  bookQuestionWithPartsToBoardSolutions,
  buildLessonBoardSolutions,
  detectChapterHeading,
  formatExerciseNumberLabel,
  groupBookIntoChapters,
  normalizeBookHierarchy,
  parseChapterTitle,
  parseQuestionParts,
  parseTextbookExercisesFromText,
} from './bookExtractor.ts';

test('detectChapterHeading recognizes Chapter and Unit titles', () => {
  assert.equal(detectChapterHeading('Chapter 2: Fractions and Decimals'), 'Chapter 2: Fractions and Decimals');
  assert.equal(detectChapterHeading('Unit 4 - Triangles'), 'Chapter 4: Triangles');
  assert.equal(detectChapterHeading('Chapter 1'), 'Chapter 1');
  assert.equal(detectChapterHeading('2x + 3 = 7'), null);
});

test('parseChapterTitle and formatExerciseNumberLabel return clean labels', () => {
  const ch = parseChapterTitle('Chapter 3: Algebraic Expressions');
  assert.equal(ch.chapterLabel, 'Chapter 3');
  assert.equal(ch.chapterName, 'Algebraic Expressions');
  assert.equal(ch.fullTitle, 'Chapter 3: Algebraic Expressions');

  assert.equal(formatExerciseNumberLabel('Ex. 2.4'), 'Exercise 2.4');
  assert.equal(formatExerciseNumberLabel('Exercise 1.2'), 'Exercise 1.2');
  assert.equal(formatExerciseNumberLabel('Review Exercise 1'), 'Review Exercise 1');
});

test('parseQuestionParts splits inline lettered and roman parts without breaking math', () => {
  const parsed = parseQuestionParts(
    'Solve the following: (a) 2x + 4 = 10 (b) 3x - 1 = 8 (c) 5x = 25',
    'q1',
  );
  assert.equal(parsed.stem, 'Solve the following:');
  assert.equal(parsed.parts.length, 3);
  assert.equal(parsed.parts[0].partLabel, '(a)');
  assert.equal(parsed.parts[0].text, '2x + 4 = 10');
  assert.equal(parsed.parts[1].partLabel, '(b)');
  assert.equal(parsed.parts[2].partLabel, '(c)');

  const roman = parseQuestionParts('Evaluate: (i) 2/3 + 1/3 (ii) 5 - 2', 'q2');
  assert.equal(roman.parts.length, 2);
  assert.equal(roman.parts[0].partLabel, '(i)');
  assert.equal(roman.parts[1].partLabel, '(ii)');

  const plainMath = parseQuestionParts('Solve 2(x + 1) = 10', 'q3');
  assert.equal(plainMath.parts.length, 0);
});

test('parseTextbookExercisesFromText extracts chapters, exercises, parts, and groups cleanly', () => {
  const sampleBook = [
    '[[PAGE:1]]',
    'Chapter 1: Linear Equations',
    'Example 1: Solve 2x + 4 = 10',
    'Solution: Subtract 4 from both sides',
    '2x = 6, so x = 3',
    'Answer: x = 3',
    'Example 2: Solve x - 5 = 7',
    'Solution: Add 5 to both sides',
    'Answer: x = 12',
    '[[PAGE:2]]',
    'Exercise 1.1',
    '1. Solve the following: (a) 3x + 3 = 12 (b) x + 8 = 15',
    '2. Solve 4x = 20',
    '[[PAGE:3]]',
    'Example 3: Solve 4x = 20',
    'Solution: Divide by 4',
    'Answer: x = 5',
    'Exercise 1.2',
    '1. Solve 5x = 25',
    '2. Solve 6x = 18',
    '[[PAGE:4]]',
    'Chapter 2: Percentages',
    'Exercise 2.1',
    '1. Find 20% of 150',
  ].join('\n');

  const book = parseTextbookExercisesFromText(sampleBook, {
    fileName: 'Class_8_Math.pdf',
    classLevel: 8,
    pageCount: 4,
  });

  assert.equal(book.classLevel, 8);
  assert.equal(book.chapters.length, 2);

  const grouped = groupBookIntoChapters(book);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].chapterLabel, 'Chapter 1');
  assert.equal(grouped[0].chapterName, 'Linear Equations');
  assert.equal(grouped[0].exercises.length, 2);
  assert.equal(grouped[1].chapterLabel, 'Chapter 2');
  assert.equal(grouped[1].chapterName, 'Percentages');
  assert.equal(grouped[1].exercises.length, 1);

  const ex1 = book.exercises[0];
  assert.equal(ex1.exercise, 'Exercise 1.1');
  assert.equal(ex1.relatedExamples.length, 2);
  assert.equal(ex1.questions[0].parts?.length, 2);

  // Clicking a single part loads that exact part ready for the board
  const partSol = bookQuestionPartToBoardSolution(
    ex1.questions[0],
    ex1.questions[0].parts![0],
    ex1.exercise,
    ex1.chapter,
    8,
  );
  assert.equal(partSol.questionNumber, 'Q1 (a)');
  assert.ok(partSol.answer.includes('3'));

  // Clicking a multi-part question loads all its parts
  const allParts = bookQuestionWithPartsToBoardSolutions(
    ex1.questions[0],
    ex1.exercise,
    ex1.chapter,
    8,
  );
  assert.equal(allParts.length, 2);
  assert.equal(allParts[0].questionNumber, 'Q1 (a)');
  assert.equal(allParts[1].questionNumber, 'Q1 (b)');

  // Board lesson order: Related Examples FIRST, then Exercise questions/parts
  const lesson = buildLessonBoardSolutions(ex1, 8);
  assert.equal(lesson.length, 5); // 2 examples + 2 parts of Q1 + Q2
  assert.equal(lesson[0].questionNumber, 'Example 1');
  assert.equal(lesson[1].questionNumber, 'Example 2');
  assert.equal(lesson[2].questionNumber, 'Q1 (a)');
  assert.equal(lesson[3].questionNumber, 'Q1 (b)');
  assert.equal(lesson[4].questionNumber, 'Q2');

  // Legacy book auto-upgrade adds missing parts & normalizes exercise number
  const legacyBook = {
    ...book,
    exercises: [
      {
        ...ex1,
        exercise: 'Ex. 1.1',
        questions: [{ id: 'legacy_q1', questionNumber: 'Q1', text: 'Solve: (i) x + 2 = 5 (ii) 2x = 8' }],
      },
    ],
  };
  const { book: upgradedBook, upgraded } = normalizeBookHierarchy(legacyBook);
  assert.equal(upgraded, true);
  assert.equal(upgradedBook.exercises[0].exercise, 'Exercise 1.1');
  assert.equal(upgradedBook.exercises[0].questions[0].parts?.length, 2);
});
