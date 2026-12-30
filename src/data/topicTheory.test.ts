import test from 'node:test';
import assert from 'node:assert/strict';
import { MATH_TOPICS } from './curriculum.ts';
import { getTopicTheory, TOPIC_THEORY } from './topicTheory.ts';
import { getTopicGeometryFigures, inferGeometryDiagram } from '../utils/geometryMatcher.ts';

test('every topic in MATH_TOPICS has theoretical questions and formulas', () => {
  assert.ok(MATH_TOPICS.length >= 48, `Expected at least 48 topics, got ${MATH_TOPICS.length}`);
  const missingTheory: string[] = [];
  const missingFormulas: string[] = [];

  for (const topic of MATH_TOPICS) {
    const merged = getTopicTheory(topic);
    if (merged.questions.length < 3) {
      missingTheory.push(`${topic.id} (${merged.questions.length})`);
    }
    if (merged.formulas.length < 1) {
      missingFormulas.push(topic.id);
    }
    for (const q of merged.questions) {
      assert.ok(q.question.trim().length > 5, `Empty question in ${topic.id}`);
      assert.ok(q.answer.trim().length > 5, `Empty answer in ${topic.id}`);
    }
  }

  assert.deepEqual(missingTheory, [], `Topics missing >=3 theory questions: ${missingTheory.join(', ')}`);
  assert.deepEqual(missingFormulas, [], `Topics missing formulas: ${missingFormulas.join(', ')}`);
});

test('TOPIC_THEORY has no orphaned unknown topic IDs', () => {
  const validIds = new Set(MATH_TOPICS.map((t) => t.id));
  const orphans = Object.keys(TOPIC_THEORY).filter((id) => !validIds.has(id));
  assert.deepEqual(orphans, [], `Orphaned topic IDs: ${orphans.join(', ')}`);
});

test('topics never mix theory questions, formulas, or worked examples across topics', () => {
  const seenQuestions = new Map<string, string>();
  const seenFormulas = new Map<string, string>();
  const seenExamples = new Map<string, string>();

  for (const topic of MATH_TOPICS) {
    const merged = getTopicTheory(topic);
    for (const q of merged.questions) {
      const key = q.question.trim().toLowerCase();
      assert.equal(seenQuestions.has(key), false, `Duplicate theory question across ${seenQuestions.get(key)} and ${topic.id}`);
      seenQuestions.set(key, topic.id);
    }
    for (const f of merged.formulas) {
      const key = f.expression.trim().toLowerCase();
      assert.equal(seenFormulas.has(key), false, `Duplicate formula across ${seenFormulas.get(key)} and ${topic.id}`);
      seenFormulas.set(key, topic.id);
    }
    for (const ex of topic.workedExamples) {
      const key = ex.question.trim().toLowerCase();
      assert.equal(seenExamples.has(key), false, `Duplicate worked example across ${seenExamples.get(key)} and ${topic.id}`);
      seenExamples.set(key, topic.id);
    }
  }
});

test('non-geometry topics never leak geometry figures into examples or theory Q&A', () => {
  const leaks: string[] = [];
  for (const topic of MATH_TOPICS) {
    if (getTopicGeometryFigures(topic.id).length > 0) continue;
    for (const ex of topic.workedExamples) {
      const fig = inferGeometryDiagram(ex);
      if (fig) leaks.push(`example:${topic.id}->${fig.type}`);
    }
    const merged = getTopicTheory(topic);
    for (const tq of merged.questions) {
      const fig = inferGeometryDiagram({ topic: topic.title, question: tq.question });
      if (fig) leaks.push(`theory:${topic.id}->${fig.type}`);
    }
  }
  assert.deepEqual(leaks, [], `Geometry diagram leaks found: ${leaks.join(', ')}`);
});
