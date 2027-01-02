import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ensureBilingualSolution,
  getStepNoteUrdu,
  hasUrduScript,
  translateStepNoteToUrdu,
} from './bilingualStepNote.ts';
import { solveMathLocally } from './localMathSolver.ts';
import { buildWordDocumentHtml, formatSolutionPlainText } from './mathEngine.ts';
import { formatStepForSpeech } from './mathSpeech.ts';

test('translateStepNoteToUrdu translates common exact and dynamic step notes into Urdu script', () => {
  assert.equal(translateStepNoteToUrdu('Given equation'), 'دی گئی مساوات');
  assert.equal(
    translateStepNoteToUrdu('Write % as a fraction over 100'),
    '٪ کو 100 کے بٹے میں کسر کی صورت میں لکھیں',
  );
  assert.equal(translateStepNoteToUrdu('Divide both sides by 2'), 'دونوں طرف کو 2 پر تقسیم کریں');
  assert.equal(
    translateStepNoteToUrdu('Collect x terms on the left and numbers on the right'),
    'x والی رقوم بائیں طرف اور نمبر دائیں طرف اکٹھے کریں',
  );
  assert.equal(translateStepNoteToUrdu('Final answer'), 'حتمی جواب');
  // Existing Urdu text passes through unchanged
  assert.equal(translateStepNoteToUrdu('دونوں طرف جمع کریں'), 'دونوں طرف جمع کریں');
});

test('solveMathLocally attaches BOTH English and Urdu explanations on every step', () => {
  const solved = solveMathLocally('2x + 4 = 10');
  assert.ok(solved && solved.length === 1);
  assert.ok(solved[0].steps.length >= 3);
  for (const step of solved[0].steps) {
    assert.ok(step.note.trim().length > 0, `Expected English note on step ${step.rhs}`);
    assert.ok(
      step.noteUr && hasUrduScript(step.noteUr),
      `Expected Urdu noteUr for "${step.note}", got "${step.noteUr}"`,
    );
  }
});

test('getStepNoteUrdu prefers explicit noteUr over fallback translation', () => {
  const note = getStepNoteUrdu({
    note: 'Add both sides',
    noteUr: 'دونوں طرف 5 جمع کریں تاکہ x اکیلا ہو جائے',
  });
  assert.equal(note, 'دونوں طرف 5 جمع کریں تاکہ x اکیلا ہو جائے');
});

test('ensureBilingualSolution, text copy, Word HTML, and Urdu speech include both languages', () => {
  const sol = ensureBilingualSolution({
    topic: 'Linear Equation',
    question: 'x + 3 = 7',
    steps: [{ lhs: 'x', op: '=', rhs: '7 - 3', note: 'Subtract 3 from both sides' }],
    answer: 'x = 4',
  });
  assert.ok(sol.steps[0].noteUr && hasUrduScript(sol.steps[0].noteUr));

  const plain = formatSolutionPlainText([sol]);
  assert.ok(plain.includes('Subtract 3 from both sides'));
  assert.ok(plain.includes(sol.steps[0].noteUr!));

  const wordHtml = buildWordDocumentHtml([sol]);
  assert.ok(wordHtml.includes('Subtract 3 from both sides'));
  assert.ok(wordHtml.includes(sol.steps[0].noteUr!));
  assert.ok(wordHtml.includes('dir="rtl"'));

  const spokenUr = formatStepForSpeech(sol.steps[0], 0, 'ur');
  assert.ok(spokenUr.includes('مرحلہ 1'));
  assert.ok(spokenUr.includes(sol.steps[0].noteUr!));
});
