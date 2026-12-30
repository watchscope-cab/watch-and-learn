import test from 'node:test';
import assert from 'node:assert/strict';
import { MATH_TOPICS } from './curriculum.ts';
import { getTopicTheory, TOPIC_THEORY } from './topicTheory.ts';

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
