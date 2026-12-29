import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildNarrationSegments,
  detectSpeechLang,
  formatAnswerForSpeech,
  formatExplanationForSpeech,
  formatStepForSpeech,
  mathTextToSpeech,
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

test('formatStepForSpeech, formatExplanationForSpeech, and buildNarrationSegments order narration clearly', () => {
  const sample: MathSolution = {
    kind: 'topic',
    topic: 'Linear Equations',
    definition: 'An equation where the highest power of x is 1.',
    explanation: 'Move numbers to one side to find x.',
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
});

test('detectSpeechLang and pickPreferredVoice handle English and Urdu cleanly', () => {
  assert.equal(detectSpeechLang('Solve 2x = 6'), 'en-US');
  assert.equal(detectSpeechLang('حل کریں 2x = 6'), 'ur-PK');

  const voices = [
    { voiceURI: 'v1', name: 'English Basic', lang: 'en-US', localService: true },
    { voiceURI: 'v2', name: 'Google US English', lang: 'en-US', localService: false },
    { voiceURI: 'v3', name: 'Urdu PK', lang: 'ur-PK', localService: true },
  ];

  assert.equal(pickPreferredVoice(voices, 'en-US')?.voiceURI, 'v1');
  assert.equal(pickPreferredVoice(voices, 'en-US', 'v2')?.voiceURI, 'v2');
  // User's English voice preference should not override Urdu text
  assert.equal(pickPreferredVoice(voices, 'ur-PK', 'v2')?.voiceURI, 'v3');
});
