import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildNarrationSegments,
  detectSpeechLang,
  formatAnswerForSpeech,
  formatExplanationForSpeech,
  formatQuestionForSpeech,
  formatStepForSpeech,
  hasUrduVoice,
  mathTextToSpeech,
  mathTextToSpeechUr,
  pickPreferredVoice,
} from './mathSpeech.ts';
import type { MathSolution } from '../types/math.ts';

test('mathTextToSpeech converts equations, powers, roots, fractions, symbols, and units into natural English', () => {
  assert.match(mathTextToSpeech('2x² + 3x - 5 = 0'), /squared/);
  assert.match(mathTextToSpeech('2x² + 3x - 5 = 0'), /equals 0/);
  assert.match(mathTextToSpeech('x³ + 1'), /cubed/);
  assert.match(mathTextToSpeech('√16 = 4'), /square root of 16 equals 4/);
  assert.match(mathTextToSpeech('3/4 × 2/5'), /3 over 4 times 2 over 5/);
  assert.match(mathTextToSpeech('60 km/h'), /kilometers per hour/);
  assert.match(mathTextToSpeech('24 cm²'), /square centimeters/);
  assert.match(mathTextToSpeech('x = -5'), /negative 5/);
  assert.match(mathTextToSpeech('a ≤ b ≠ c'), /is less than or equal to/);
  assert.match(mathTextToSpeech('a ≤ b ≠ c'), /is not equal to/);
});

test('mathTextToSpeechUr converts math symbols into natural Urdu words while preserving Urdu prose', () => {
  const spoken = mathTextToSpeechUr('2x² + 3 = 11 اور √16 × 2');
  assert.match(spoken, /مربع/);
  assert.match(spoken, /جمع/);
  assert.match(spoken, /برابر ہے/);
  assert.match(spoken, /جذر/);
  assert.match(spoken, /ضرب/);
  assert.match(spoken, /اور/);
});

test('formatStepForSpeech, formatExplanationForSpeech, and buildNarrationSegments order narration clearly', () => {
  const sample: MathSolution = {
    kind: 'topic',
    topic: 'Linear Equations',
    definition: 'An equation where the highest power of x is 1.',
    definitionUr: 'ایسی مساوات جس میں x کی سب سے بڑی قوت 1 ہو۔',
    explanation: 'Move numbers to one side to find x.',
    explanationUr: 'x معلوم کرنے کے لیے اعداد کو ایک طرف لے جائیں۔',
    keyFormula: 'ax + b = c',
    question: 'For example: Solve 2x + 4 = 10',
    steps: [
      { lhs: '2x', op: '=', rhs: '10 - 4', note: 'Subtract 4 from both sides' },
      { lhs: '2x', op: '=', rhs: '6', note: 'Simplify' },
      { lhs: 'x', op: '=', rhs: '3', note: 'Divide by 2' },
    ],
    answer: 'x = 3',
  };

  assert.equal(
    formatStepForSpeech(sample.steps[0], 0),
    'Step 1. 2x equals 10 minus 4. Subtract 4 from both sides.',
  );
  assert.match(formatExplanationForSpeech(sample), /Definition\./);
  assert.match(formatExplanationForSpeech(sample), /Easy way to understand\./);
  assert.match(formatExplanationForSpeech(sample), /Key formula\./);
  assert.equal(formatAnswerForSpeech(sample), 'Final answer. x equals 3.');

  const partial = buildNarrationSegments(sample, { visibleStepCount: 1 });
  assert.deepEqual(
    partial.map((s) => s.id),
    ['explanation', 'question', 'step-0'],
  );

  const full = buildNarrationSegments(sample, { visibleStepCount: 3 });
  assert.deepEqual(
    full.map((s) => s.id),
    ['explanation', 'question', 'step-0', 'step-1', 'step-2', 'answer'],
  );

  // Urdu narration uses definitionUr/explanationUr and marks segments as 'ur'
  const urExplanation = formatExplanationForSpeech(sample, 'ur');
  assert.match(urExplanation, /تعریف۔/);
  assert.match(urExplanation, /آسان وضاحت۔/);
  assert.match(urExplanation, /ایسی مساوات/);
  assert.match(urExplanation, /اعداد کو ایک طرف/);

  const urSegs = buildNarrationSegments(sample, { visibleStepCount: 1, voiceLang: 'ur' });
  assert.equal(urSegs[0].lang, 'ur');
  assert.match(urSegs[0].text, /تعریف۔/);
  assert.match(urSegs[2].text, /مرحلہ 1۔/);

  // Fallback when Urdu fields are not present
  const enOnly: MathSolution = {
    kind: 'topic',
    topic: 'Fractions',
    definition: 'A part of a whole.',
    question: 'What is 1/2?',
    steps: [],
    answer: '0.5',
  };
  assert.match(formatExplanationForSpeech(enOnly, 'ur'), /تعریف۔/);
});

test('detectSpeechLang, hasUrduVoice, and pickPreferredVoice handle English and Urdu cleanly', () => {
  assert.equal(detectSpeechLang('Solve 2x = 6'), 'en-US');
  assert.equal(detectSpeechLang('حل کریں 2x = 6'), 'ur-PK');

  const voices = [
    { voiceURI: 'v1', name: 'English Basic', lang: 'en-US', localService: true },
    { voiceURI: 'v2', name: 'Google US English', lang: 'en-US', localService: false },
    { voiceURI: 'v3', name: 'Urdu PK', lang: 'ur-PK', localService: true },
  ];

  assert.equal(hasUrduVoice(voices), true);
  assert.equal(hasUrduVoice(voices.slice(0, 2)), false);

  assert.equal(pickPreferredVoice(voices, 'en-US')?.voiceURI, 'v1');
  assert.equal(pickPreferredVoice(voices, 'en-US', 'v2')?.voiceURI, 'v2');
  // User's English voice preference should not override Urdu text
  assert.equal(pickPreferredVoice(voices, 'ur-PK', 'v2')?.voiceURI, 'v3');

  // Named Urdu voices like Uzma / Asad are also recognized
  const namedVoices = [
    { voiceURI: 'en1', name: 'Microsoft David', lang: 'en-US', localService: true },
    { voiceURI: 'ur1', name: 'Microsoft Uzma Online', lang: 'en-GB', localService: false },
  ];
  assert.equal(hasUrduVoice(namedVoices), true);
  assert.equal(pickPreferredVoice(namedVoices, 'ur-PK')?.voiceURI, 'ur1');
});

test('formatQuestionForSpeech reads full question number and sub-part label in English and Urdu', () => {
  const partProblem: MathSolution = {
    kind: 'problem',
    questionNumber: 'Q1 (a)',
    topic: 'Addition',
    question: '(a) 2+3',
    steps: [],
    answer: '5',
  };
  assert.equal(formatQuestionForSpeech(partProblem, 'en'), 'Q1 part a. 2 plus 3.');
  assert.equal(formatQuestionForSpeech(partProblem, 'ur'), 'سوال 1 حصہ a۔ 2 جمع 3۔');

  const normalizedProblem: MathSolution = {
    kind: 'problem',
    questionNumber: 'Question 2 (i)',
    topic: 'Addition',
    question: 'Q2 (i) 4+5',
    steps: [],
    answer: '9',
  };
  assert.equal(formatQuestionForSpeech(normalizedProblem, 'en'), 'Q2 part i. 4 plus 5.');
  assert.equal(formatQuestionForSpeech(normalizedProblem, 'ur'), 'سوال 2 حصہ i۔ 4 جمع 5۔');

  const singleProblem: MathSolution = {
    kind: 'problem',
    questionNumber: 'Question 3',
    topic: 'Subtraction',
    question: '3. 9-4',
    steps: [],
    answer: '5',
  };
  assert.equal(formatQuestionForSpeech(singleProblem, 'en'), 'Q3. 9 minus 4.');
  assert.equal(formatQuestionForSpeech(singleProblem, 'ur'), 'سوال 3۔ 9 منفی 4۔');
});

