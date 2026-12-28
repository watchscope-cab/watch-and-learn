import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChapterSectionBoardSolutions,
  detectDefinitionLine,
  extractChapterDefinitionsAndMcqsFromText,
  extractMcqOptions,
  filterBookToDefinitionsAndMcqs,
} from './bookChapterContent.ts';
import { parseTextbookExercisesFromText } from './bookExtractor.ts';

test('detectDefinitionLine extracts explicit definitions and rejects notes or questions', () => {
  const d1 = detectDefinitionLine('Definition: A fraction whose numerator is smaller than its denominator is called a proper fraction.');
  assert.ok(d1);
  assert.match(d1.body, /proper fraction/i);

  const d2 = detectDefinitionLine('Theorem 1: The sum of angles in a triangle is 180 degrees.');
  assert.ok(d2);
  assert.equal(d2.term, 'Theorem 1');

  assert.equal(detectDefinitionLine('Note: Always simplify your answer.'), null);
  assert.equal(detectDefinitionLine('Example 1: Solve 2x + 3 = 7'), null);
});

test('extractMcqOptions parses statement, options (a)-(d), and optional answer', () => {
  const parsed = extractMcqOptions(
    'Which of the following is a prime number? (a) 4 (b) 7 (c) 9 (d) 12 Answer: (b)',
    'mcq1',
    true,
  );
  assert.ok(parsed);
  assert.equal(parsed.stem, 'Which of the following is a prime number?');
  assert.equal(parsed.options.length, 4);
  assert.equal(parsed.options[0].partLabel, '(a)');
  assert.equal(parsed.options[1].text, '7');
  assert.equal(parsed.answer, '(b)');
});

test('extractChapterDefinitionsAndMcqsFromText removes all extra text and keeps ONLY Definitions and MCQs per chapter', () => {
  const rawBook = [
    '[[PAGE:1]]',
    'CHAPTER 1',
    'NUMBER SYSTEMS',
    'In this chapter we will learn about numbers and their history.',
    'Learning Objectives: Students will understand number lines.',
    'Important Definitions',
    'Natural Number: Counting numbers starting from 1, 2, 3, ...',
    'Definition: Whole numbers include zero and all natural numbers.',
    'Activity: Draw a number line in your notebook.',
    'Note: Zero is neither positive nor negative.',
    'Worked Example 1: Add 4 + 5',
    'Solution: 4 + 5 = 9',
    'Exercise 1.1',
    '1. Solve 2x + 4 = 10',
    '2. Find 15 + 25',
    'Multiple Choice Questions',
    '1. The smallest whole number is:',
    '(a) 1 (b) 0 (c) -1 (d) 2',
    'Answer: (b)',
    '2. Which number is even? (a) 3 (b) 5 (c) 8 (d) 9',
    'Summary: This chapter covered natural and whole numbers.',
    '[[PAGE:2]]',
    'Chapter 2: Fractions',
    'Definition: Proper Fraction: A fraction with numerator less than denominator.',
    '1. Which is a proper fraction? (a) 3/4 (b) 5/4 (c) 7/2 (d) 9/3',
  ].join('\n');

  const book = extractChapterDefinitionsAndMcqsFromText(rawBook, {
    fileName: 'Math_Book.pdf',
    classLevel: 6,
    pageCount: 2,
  });

  assert.equal(book.totalExamples, 0);
  assert.equal(book.chapters.length, 2);
  assert.equal(book.chapters[0], 'Chapter 1: Number Systems');
  assert.equal(book.chapters[1], 'Chapter 2: Fractions');

  // Chapter 1: ONLY Definitions (2) and MCQs (2) — zero activities, notes, examples, or regular exercises!
  const ch1Sections = book.exercises.filter((ex) => ex.chapter === book.chapters[0]);
  assert.equal(ch1Sections.length, 2);
  assert.equal(ch1Sections[0].exercise, 'Definitions');
  assert.equal(ch1Sections[0].questions.length, 2);
  assert.equal(ch1Sections[1].exercise, 'MCQs');
  assert.equal(ch1Sections[1].questions.length, 2);

  // Board conversion shows Definitions as topic cards and MCQs with full statement + stacked options
  const defBoard = buildChapterSectionBoardSolutions(ch1Sections[0], 6);
  assert.equal(defBoard[0].kind, 'topic');
  assert.equal(defBoard[0].questionNumber, 'D1');
  assert.ok(defBoard[0].definition);

  const mcqBoard = buildChapterSectionBoardSolutions(ch1Sections[1], 6);
  assert.equal(mcqBoard[0].questionNumber, 'MCQ 1');
  assert.match(mcqBoard[0].question, /smallest whole number/);
  assert.match(mcqBoard[0].question, /\(a\) 1/);
  assert.match(mcqBoard[0].question, /\(b\) 0/);
  assert.equal(mcqBoard[0].answer, '(b)');

  // Chapter 2: 1 Definition + 1 MCQ
  const ch2Sections = book.exercises.filter((ex) => ex.chapter === book.chapters[1]);
  assert.equal(ch2Sections.length, 2);
  assert.equal(ch2Sections[0].exercise, 'Definitions');
  assert.equal(ch2Sections[0].questions.length, 1);
  assert.equal(ch2Sections[1].exercise, 'MCQs');
  assert.equal(ch2Sections[1].questions.length, 1);
});

test('filterBookToDefinitionsAndMcqs strips extra exercises/examples from previously saved legacy books', () => {
  const legacyText = [
    '[[PAGE:1]]',
    'Chapter 1: Integers',
    'Example 1: Add -2 + 5',
    'Answer: 3',
    'Exercise 1.1',
    '1. Solve 2x + 3 = 7',
    '2. Definition: Integers are whole numbers and their negatives.',
    '3. Which is negative? (a) 2 (b) -5 (c) 0 (d) 4',
  ].join('\n');

  const legacyBook = parseTextbookExercisesFromText(legacyText, {
    fileName: 'Legacy.pdf',
    classLevel: 7,
    pageCount: 1,
  });

  const filtered = filterBookToDefinitionsAndMcqs(legacyBook);
  assert.equal(filtered.totalExamples, 0);
  assert.equal(filtered.exercises.length, 2);
  assert.equal(filtered.exercises[0].exercise, 'Definitions');
  assert.equal(filtered.exercises[0].questions.length, 1);
  assert.equal(filtered.exercises[1].exercise, 'MCQs');
  assert.equal(filtered.exercises[1].questions.length, 1);
});
