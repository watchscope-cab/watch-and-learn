import test from 'node:test';
import assert from 'node:assert/strict';
import { getTopicGeometryFigures, inferGeometryDiagram } from './geometryMatcher.ts';
import { GEOMETRY_FIGURES } from '../data/geometryFigures.ts';
import { MATH_TOPICS } from '../data/curriculum.ts';

test('inferGeometryDiagram detects 2D, 3D, circle, angle, and coordinate geometry problems', () => {
  const pyth = inferGeometryDiagram({
    topic: 'Pythagoras Theorem',
    question: 'Find hypotenuse c when legs are a = 6 cm and b = 8 cm',
  });
  assert.ok(pyth);
  assert.equal(pyth.type, 'right-triangle');
  assert.equal(pyth.labels?.a, 'a = 6 cm');
  assert.equal(pyth.labels?.b, 'b = 8 cm');

  const cyl = inferGeometryDiagram({
    topic: 'Volume',
    question: 'Find the volume of a cylinder with radius r = 7 cm and height h = 10 cm.',
  });
  assert.ok(cyl);
  assert.equal(cyl.type, 'cylinder');
  assert.equal(cyl.labels?.r, 'r = 7 cm');
  assert.equal(cyl.labels?.h, 'h = 10 cm');

  const rect = inferGeometryDiagram({
    topic: 'Area',
    question: 'A rectangle has length 12 cm and width 5 cm. Find its area.',
  });
  assert.ok(rect);
  assert.equal(rect.type, 'rectangle');
  assert.equal(rect.labels?.l, 'l = 12 cm');
  assert.equal(rect.labels?.w, 'w = 5 cm');

  const box = inferGeometryDiagram({
    topic: 'Cuboid Volume Practice 3',
    question: 'Volume of 5 cm × 4 cm × 3 cm box',
  });
  assert.ok(box);
  assert.equal(box.type, 'cuboid');
  assert.equal(box.labels?.l, 'l = 5 cm');
  assert.equal(box.labels?.w, 'w = 4 cm');
  assert.equal(box.labels?.h, 'h = 3 cm');

  const coord = inferGeometryDiagram({
    topic: 'Coordinate Geometry',
    question: 'Find slope between (1, 2) and (5, 5).',
  });
  assert.ok(coord);
  assert.equal(coord.type, 'coordinate-plane');
  assert.equal(coord.labels?.p1, '(1, 2)');
  assert.equal(coord.labels?.p2, '(5, 5)');
  assert.equal(coord.labels?.rise, 'Δy = 3');
  assert.equal(coord.labels?.run, 'Δx = 4');
});

test('every Geometry & Trig curriculum topic, worked example, and practice problem yields a figure', () => {
  const geoTopics = MATH_TOPICS.filter((t) => t.category === 'Geometry & Trig');
  assert.ok(geoTopics.length >= 3);
  for (const topic of geoTopics) {
    assert.ok(getTopicGeometryFigures(topic.id).length > 0, `${topic.title} must have topic figures`);
    for (const ex of topic.workedExamples) {
      assert.ok(inferGeometryDiagram(ex), `Worked example "${ex.topic}" must have a figure`);
    }
    for (const prob of topic.practiceProblems) {
      assert.ok(inferGeometryDiagram(prob.solution), `Practice "${prob.id}" (${prob.solution.topic}) must have a figure`);
    }
  }
});

test('inferGeometryDiagram skips non-geometry topics cleanly', () => {
  assert.equal(
    inferGeometryDiagram({ topic: 'Simple Interest', question: 'P = $1000, R = 5%, T = 3 years' }),
    null,
  );
  assert.equal(
    inferGeometryDiagram({ topic: 'Fractions', question: '2/3 + 3/4' }),
    null,
  );
  assert.equal(
    inferGeometryDiagram({ topic: 'Age Word Problem', question: 'Maria is twice as old as Sam.' }),
    null,
  );
});

test('GEOMETRY_FIGURES catalog covers all 5 categories with valid solutions and diagrams', () => {
  const categories = new Set(GEOMETRY_FIGURES.map((f) => f.category));
  assert.deepEqual(
    [...categories].sort(),
    ['2D Shapes', '3D Solids', 'Angles & Lines', 'Circles & Arcs', 'Coordinate'],
  );
  assert.ok(GEOMETRY_FIGURES.length >= 25);
  for (const fig of GEOMETRY_FIGURES) {
    assert.ok(fig.solution.diagram, `${fig.title} must include diagram`);
    assert.equal(fig.solution.diagram?.type, fig.id);
    assert.ok(fig.solution.definition && fig.solution.definition.length > 10);
    assert.ok(fig.solution.steps.length >= 2);
  }
});
