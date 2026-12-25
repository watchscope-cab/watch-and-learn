import test from 'node:test';
import assert from 'node:assert/strict';
import { MATH_TOPICS } from '../data/curriculum.ts';
import { checkPracticeAnswer } from './mathEngine.ts';
import { generateLocalPracticeSet } from './localPracticeGenerator.ts';

test('generateLocalPracticeSet generates 3 valid practice problems for every topic in curriculum', () => {
  for (const topic of MATH_TOPICS) {
    const generated = generateLocalPracticeSet(topic.id, topic.title);
    assert.equal(generated.length, 3, `Expected 3 problems for topic ${topic.id}`);
    for (const p of generated) {
      assert.ok(p.prompt.length > 0, `Prompt missing on ${p.id}`);
      assert.ok(p.acceptedAnswers.length > 0, `Accepted answers missing on ${p.id}`);
      assert.ok(p.solution.steps.length > 0, `Solution steps missing on ${p.id}`);
      assert.equal(
        checkPracticeAnswer(p.acceptedAnswers[0], p.acceptedAnswers),
        true,
        `Primary accepted answer should validate for ${p.id}`,
      );
    }
  }
});
