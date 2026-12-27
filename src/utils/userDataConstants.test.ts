import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HINT_MAX_LENGTH,
  ID_MAX_LENGTH,
  ID_PATTERN,
  LABEL_MAX_LENGTH,
  MAX_BOARD_PROBLEMS,
  MAX_COMPLETED_IDS,
  MAX_CUSTOM_ANSWERS,
  PROMPT_MAX_LENGTH,
  sanitizeCustomProblemPayload,
  sanitizeDocId,
  sanitizeSolverHistoryPayload,
  sanitizeWorkspacePayload,
} from './userDataConstants.ts';

test('sanitizeDocId enforces safe Firestore ID pattern and max length', () => {
  assert.match(sanitizeDocId('bad$id/with spaces!'), ID_PATTERN);
  assert.ok(sanitizeDocId('a'.repeat(300)).length <= ID_MAX_LENGTH);
  assert.match(sanitizeDocId(''), ID_PATTERN);
});

test('sanitizeWorkspacePayload enforces exact schema keys, bounds, and enums', () => {
  const payload = sanitizeWorkspacePayload('user_123', {
    theme: 'invalid' as 'whiteboard',
    pattern: 'dots' as 'plain',
    fontSize: 'xl' as 'md',
    activeTab: 'secret' as 'home',
    selectedTopicId: '',
    completedProblemIds: Array.from({ length: 600 }, (_, i) => `p-${i}`),
    boardSourceLabel: 'x'.repeat(350),
    activeProblemIndex: 99,
    visibleStepCount: -5,
    boardDefaultShowList: true,
    boardStartUnsolved: false,
    boardProblems: Array.from({ length: 40 }, (_, i) => ({
      topic: 'Algebra',
      question: `x + ${i} = 10`,
      steps: [{ lhs: 'x', op: '=', rhs: String(10 - i), note: 'Subtract' }],
      answer: String(10 - i),
    })),
  });

  assert.equal(payload.uid, 'user_123');
  assert.equal(payload.theme, 'whiteboard');
  assert.equal(payload.pattern, 'lined');
  assert.equal(payload.fontSize, 'md');
  assert.equal(payload.activeTab, 'home');
  assert.equal(payload.selectedTopicId, 'linear');
  assert.equal(payload.completedProblemIds.length, MAX_COMPLETED_IDS);
  assert.equal(payload.boardSourceLabel.length, LABEL_MAX_LENGTH);
  assert.equal(payload.boardProblems.length, MAX_BOARD_PROBLEMS);
  assert.equal(payload.activeProblemIndex, MAX_BOARD_PROBLEMS - 1);
  assert.equal(payload.visibleStepCount, 0);
});

test('sanitizeSolverHistoryPayload trims labels and caps problems list', () => {
  const entry = sanitizeSolverHistoryPayload('uid-1', {
    id: 'hist/123!@#',
    label: 'L'.repeat(400),
    savedAt: '10:30 AM',
    problems: [
      {
        topic: 'Math',
        question: '2 + 2',
        steps: [{ lhs: '', op: '=', rhs: '4', note: 'Add' }],
        answer: '4',
        definition: undefined,
      },
    ],
  });

  assert.match(entry.entryId, ID_PATTERN);
  assert.equal(entry.label.length, LABEL_MAX_LENGTH);
  assert.equal(entry.problems.length, 1);
  assert.equal('definition' in entry.problems[0], false);
});

test('sanitizeCustomProblemPayload enforces bounds and removes undefined fields', () => {
  const custom = sanitizeCustomProblemPayload('uid-1', 'algebra', {
    id: 'prob 1!',
    difficulty: 'Impossible' as 'Challenge',
    prompt: 'Q'.repeat(1500),
    placeholder: 'Type answer',
    acceptedAnswers: Array.from({ length: 30 }, (_, i) => String(i)),
    hint: 'H'.repeat(800),
    solution: {
      topic: 'Algebra',
      question: '2x = 6',
      steps: [{ lhs: 'x', op: '=', rhs: '3', note: 'Divide by 2' }],
      answer: '3',
    },
  });

  assert.match(custom.problemId, ID_PATTERN);
  assert.equal(custom.difficulty, 'Intermediate');
  assert.equal(custom.prompt.length, PROMPT_MAX_LENGTH);
  assert.equal(custom.acceptedAnswers.length, MAX_CUSTOM_ANSWERS);
  assert.equal(custom.hint.length, HINT_MAX_LENGTH);
});
