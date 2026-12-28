import test from 'node:test';
import assert from 'node:assert/strict';
import { MATH_TOPICS } from '../data/curriculum.ts';
import { checkPracticeAnswer } from './mathEngine.ts';
import {
  ALL_CLASS_LEVELS,
  buildClassUnsolvedQuestions,
  formatSelectedClassLabel,
  parseGradeBand,
  resolveDisplayedTopicLabel,
  sortTopics,
  topicMatchesClass,
} from './curriculumFilters.ts';

test('parseGradeBand parses ranges and single class strings cleanly', () => {
  assert.deepEqual(parseGradeBand('Class 1–3'), [1, 2, 3]);
  assert.deepEqual(parseGradeBand('Class 5-7'), [5, 6, 7]);
  assert.deepEqual(parseGradeBand('Class 12'), [12]);
  assert.deepEqual(parseGradeBand('Class 11–12'), [11, 12]);
});

test('MATH_TOPICS covers every class from Class 1 through Class 12 with unique IDs and valid answers', () => {
  assert.equal(MATH_TOPICS.length, 48, 'Expected 48 comprehensive Class 1–12 topics');

  const topicIds = new Set<string>();
  const problemIds = new Set<string>();

  for (const topic of MATH_TOPICS) {
    assert.ok(!topicIds.has(topic.id), `Duplicate topic id: ${topic.id}`);
    topicIds.add(topic.id);
    assert.ok(topic.formulas.length >= 1, `${topic.id} needs formulas`);
    assert.ok(topic.workedExamples.length >= 1, `${topic.id} needs at least 1 worked example`);
    assert.equal(topic.practiceProblems.length, 3, `${topic.id} needs 3 practice problems`);

    for (const prob of topic.practiceProblems) {
      assert.ok(!problemIds.has(prob.id), `Duplicate practice problem id: ${prob.id}`);
      problemIds.add(prob.id);
      assert.equal(
        checkPracticeAnswer(prob.acceptedAnswers[0], prob.acceptedAnswers),
        true,
        `Primary accepted answer must validate for ${prob.id}`,
      );
    }
  }

  for (const cls of ALL_CLASS_LEVELS) {
    const count = MATH_TOPICS.filter((t) => topicMatchesClass(t, cls)).length;
    assert.ok(count >= 3, `Class ${cls} should have at least 3 topics, found ${count}`);
  }
});

test('sortTopics sorts accurately by class level and alphabetically A–Z', () => {
  const byAz = sortTopics(MATH_TOPICS, 'az');
  for (let i = 1; i < byAz.length; i++) {
    assert.ok(
      byAz[i - 1].title.localeCompare(byAz[i].title) <= 0,
      `A–Z sort mismatch: "${byAz[i - 1].title}" vs "${byAz[i].title}"`,
    );
  }

  const byClass = sortTopics(MATH_TOPICS, 'class');
  assert.ok(topicMatchesClass(byClass[0], 1), 'First topic sorted by class should cover Class 1');
  assert.ok(
    topicMatchesClass(byClass[byClass.length - 1], 12),
    'Last topic sorted by class should cover Class 12',
  );
});

test('buildClassUnsolvedQuestions produces numbered curriculum questions for every Class 1–12', () => {
  for (const cls of ALL_CLASS_LEVELS) {
    const questions = buildClassUnsolvedQuestions(MATH_TOPICS, cls);
    assert.ok(questions.length >= 9, `Class ${cls} should yield at least 9 questions`);
    assert.equal(questions[0].questionNumber, 'Q1');
    assert.equal(questions[questions.length - 1].questionNumber, `Q${questions.length}`);
    assert.ok(questions[0].topic.includes(`Class ${cls}`));
    assert.ok(questions[0].steps.length > 0 && questions[0].answer.trim().length > 0);
  }
});

test('formatSelectedClassLabel and resolveDisplayedTopicLabel show selected class and strip legacy Class 6 Practice', () => {
  assert.equal(formatSelectedClassLabel(0), '');
  assert.equal(formatSelectedClassLabel(undefined), '');
  assert.equal(formatSelectedClassLabel(15), '');
  assert.equal(formatSelectedClassLabel(1), 'Class 1');
  assert.equal(formatSelectedClassLabel(9), 'Class 9');
  assert.equal(formatSelectedClassLabel(12), 'Class 12');

  assert.equal(resolveDisplayedTopicLabel('Class 6 Practice', 8), 'Class 8');
  assert.equal(resolveDisplayedTopicLabel('Class 6 Practice', 6), 'Class 6');
  assert.equal(resolveDisplayedTopicLabel('Class 6 Practice', 0), 'Question');
  assert.equal(resolveDisplayedTopicLabel('Linear Equations', 8), 'Linear Equations');
  assert.equal(resolveDisplayedTopicLabel('', 4), 'Class 4');
});
