import test from 'node:test';
import assert from 'node:assert/strict';
import { solveBasicGeometryLocally } from './localBasicGeometrySolver.ts';
import { solveMathLocally } from './localMathSolver.ts';

test('solves all Chapter 9 clock angle & rotation problems with clock-angle figure', () => {
  const c9 = solveBasicGeometryLocally("Find the two angles between hour and minute hands of a clock at 9 o'clock.");
  assert.ok(c9);
  assert.equal(c9.diagram?.type, 'clock-angle');
  assert.ok(c9.answer.includes('90°') && c9.answer.includes('270°'));

  const c235 = solveBasicGeometryLocally('Find the angle between the hands of a clock at 2:35.');
  assert.ok(c235);
  assert.equal(c235.diagram?.type, 'clock-angle');
  assert.ok(c235.answer.includes('132.5°') && c235.answer.includes('Obtuse'));

  const c755 = solveBasicGeometryLocally('What type of angle is formed at 7:55 on a clock?');
  assert.ok(c755);
  assert.ok(c755.answer.includes('92.5°') && c755.answer.includes('Obtuse'));

  const cPast = solveBasicGeometryLocally('Find the angle between clock hands at 20 min past 5.');
  assert.ok(cPast);
  assert.ok(cPast.answer.includes('40°') && cPast.answer.includes('Acute'));

  const c12 = solveBasicGeometryLocally('What angle do the clock hands form at 12:00?');
  assert.ok(c12);
  assert.ok(c12.answer.includes('360°'));

  const overlap = solveBasicGeometryLocally('How many times during the day do the hands of a clock form a complete angle?');
  assert.ok(overlap);
  assert.ok(overlap.answer.includes('22'));

  const divs = solveBasicGeometryLocally('How many minute divisions are there on a clockface?');
  assert.ok(divs);
  assert.ok(divs.answer.includes('60'));

  const h20 = solveBasicGeometryLocally('Angle turned by the hour hand in 20 minutes?');
  assert.ok(h20);
  assert.equal(h20.answer, '10°');

  const m1 = solveBasicGeometryLocally('What is the measure of the angle the minute hand moved in 1 minute?');
  assert.ok(m1);
  assert.equal(m1.answer, '6°');
});

test('solves Chapter 9 compass turn problems with compass-rose figure', () => {
  const neNw = solveBasicGeometryLocally('A boat sailing North-East later sails North-West. Through what angle has it turned clockwise?');
  assert.ok(neNw);
  assert.equal(neNw.diagram?.type, 'compass-rose');
  assert.equal(neNw.answer, '270°');

  const nToE = solveBasicGeometryLocally('Number of degrees turned from N to E clockwise');
  assert.ok(nToE);
  assert.equal(nToE.answer, '90°');

  const nwToSw = solveBasicGeometryLocally('From NW to SW clockwise angle');
  assert.ok(nwToSw);
  assert.equal(nwToSw.answer, '270°');

  const nToNe = solveBasicGeometryLocally('From N to NE angle');
  assert.ok(nToNe);
  assert.equal(nToNe.answer, '45°');
});

test('solves counting line segments, rays angles, and spoked wheel problems', () => {
  const seg5 = solveBasicGeometryLocally('The number of line segments formed by 5 points A, B, C, D, E on a line is:');
  assert.ok(seg5);
  assert.equal(seg5.diagram?.type, 'points-on-line');
  assert.equal(seg5.answer, '10 line segments');

  const rays4 = solveBasicGeometryLocally('Find the number of angles formed by 4 rays AB, AC, AD, AE from vertex A.');
  assert.ok(rays4);
  assert.equal(rays4.diagram?.type, 'rays-vertex');
  assert.equal(rays4.answer, '6 angles');

  const wheel = solveBasicGeometryLocally('If a bicycle wheel has 48 spokes, then the angle between a pair of two consecutive spokes is:');
  assert.ok(wheel);
  assert.equal(wheel.diagram?.type, 'spoked-wheel');
  assert.ok(wheel.answer.includes('7½°') && wheel.answer.includes('7.5°'));

  const quad = solveBasicGeometryLocally('A circle is divided into 4 equal parts. What is the measure of each angle?');
  assert.ok(quad);
  assert.equal(quad.answer, '90°');
});

test('solves ruler segment constructions, cut-off, midpoint, and equal divisions', () => {
  const cut = solveBasicGeometryLocally('Construct a line segment AB = 8.2 cm and cut off AC = 3.7 cm. Measure the remaining CB.');
  assert.ok(cut);
  assert.equal(cut.diagram?.type, 'ruler-segment');
  assert.equal(cut.answer, 'CB = 4.5 cm');

  const mid = solveBasicGeometryLocally('Draw a line segment PQ = 7.2 cm. Mark its middle point. Label it O.');
  assert.ok(mid);
  assert.equal(mid.diagram?.type, 'ruler-segment');
  assert.ok(mid.answer.includes('3.6 cm'));

  const div3 = solveBasicGeometryLocally('Construct a line segment EF of length 7.2 cm and divide it into 3 equal parts.');
  assert.ok(div3);
  assert.equal(div3.diagram?.type, 'ruler-segment');
  assert.ok(div3.answer.includes('2.4 cm') && div3.answer.includes('4.8 cm'));

  const cmmm = solveBasicGeometryLocally('Construct a line segment CD of length 6 cm 7 mm.');
  assert.ok(cmmm);
  assert.equal(cmmm.diagram?.type, 'ruler-segment');
  assert.equal(cmmm.answer, 'CD = 6.7 cm');
});

test('solves angle classification, protractor drawing, and angle-sum possibility', () => {
  for (const [deg, expected] of [
    ['0°', 'Zero Angle'],
    ['55°', 'Acute Angle'],
    ['90°', 'Right Angle'],
    ['110°', 'Obtuse Angle'],
    ['180°', 'Straight Angle'],
    ['230°', 'Reflex Angle'],
    ['360°', 'Complete Angle'],
  ] as const) {
    const res = solveBasicGeometryLocally(deg);
    assert.ok(res, `failed for ${deg}`);
    assert.equal(res.diagram?.type, 'angle-measure');
    assert.equal(res.answer, expected);
  }

  const draw135 = solveBasicGeometryLocally('Using a protractor draw an angle of 135°.');
  assert.ok(draw135);
  assert.ok(draw135.answer.includes('135°') && draw135.answer.includes('Obtuse'));

  const twoAcuteStraight = solveBasicGeometryLocally('Can the sum of two acute angles be a straight angle?');
  assert.ok(twoAcuteStraight);
  assert.ok(twoAcuteStraight.answer.startsWith('No'));

  const twoAcuteObtuse = solveBasicGeometryLocally('Can the sum of two acute angles be an obtuse angle?');
  assert.ok(twoAcuteObtuse);
  assert.ok(twoAcuteObtuse.answer.startsWith('Yes'));

  const twoObtuseComplete = solveBasicGeometryLocally('Can the sum of two obtuse angles be a complete angle?');
  assert.ok(twoObtuseComplete);
  assert.ok(twoObtuseComplete.answer.startsWith('No'));
});

test('solves basic geometry building blocks & MCQ/Challenge parsing via solveMathLocally', () => {
  const batch = solveMathLocally([
    'Q1(a): How many endpoints does a line segment have?',
    'Q1(b): How many endpoints does a ray have?',
    'Q1(c): How many endpoints does a line have?',
    'MCQ 6: Find the number of line segments formed by 5 points A, B, C, D, E on a line.',
    'Challenge! How many times during the day do the hands of a clock form a complete angle?',
  ].join('\n'));
  assert.ok(batch);
  assert.equal(batch.length, 5);
  assert.equal(batch[0].answer, '2 endpoints');
  assert.equal(batch[1].answer, '1 endpoint');
  assert.equal(batch[2].answer, '0 endpoints');
  assert.equal(batch[3].questionNumber, 'MCQ 6');
  assert.equal(batch[3].answer, '10 line segments');
  assert.equal(batch[4].questionNumber, 'Challenge');
  assert.ok(batch[4].answer.includes('22'));

  assert.equal(solveBasicGeometryLocally('Which of the following can be measured: line, ray, point, line segment?')?.answer, 'Line segment');
  assert.ok(solveBasicGeometryLocally('Why is ray AB different from ray BA?')?.answer.startsWith('No'));
  assert.ok(solveBasicGeometryLocally('Can two endpoints be shared by two different line segments?')?.answer.startsWith('No'));
  assert.ok(solveBasicGeometryLocally('If the arms of an angle are extended, the magnitude will increase')?.answer.startsWith('False'));
  assert.ok(solveBasicGeometryLocally('Two parallel lines meet at some point')?.answer.startsWith('False'));
  assert.equal(solveBasicGeometryLocally('Classify the handrail of a staircase as vertical, horizontal or oblique')?.answer, 'Oblique line');
  assert.equal(solveBasicGeometryLocally('A laser beam is best modelled by a point, ray, line segment, or plane?')?.answer, 'Ray');
  assert.equal(solveBasicGeometryLocally('Name the vertices, sides, and angles of a pentagon ABCDE')?.answer, '5 vertices, 5 sides, and 5 angles');
  assert.equal(solveBasicGeometryLocally('How many vertices, edges, and faces does a cuboid have?')?.answer, '8 vertices, 12 edges, 6 faces');
});
