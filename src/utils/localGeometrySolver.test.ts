import test from 'node:test';
import assert from 'node:assert/strict';
import { solveGeometryProblemLocally } from './localGeometrySolver.ts';
import { solveWordProblemLocally } from './localWordProblemSolver.ts';

test('solveGeometryProblemLocally solves 2D shapes with labeled figures', () => {
  const rect = solveGeometryProblemLocally('Find the area of a rectangle with length 12 cm and width 5 cm.');
  assert.ok(rect);
  assert.equal(rect.answer, '60 cm²');
  assert.equal(rect.diagram?.type, 'rectangle');
  assert.equal(rect.diagram?.labels?.l, 'l = 12 cm');
  assert.equal(rect.diagram?.labels?.w, 'w = 5 cm');

  const sq = solveGeometryProblemLocally('Find the perimeter of a square of side 7 m.');
  assert.ok(sq);
  assert.equal(sq.answer, '28 m');
  assert.equal(sq.diagram?.type, 'square');
  assert.equal(sq.diagram?.labels?.s, 's = 7 m');

  const trap = solveGeometryProblemLocally('Find the area of a trapezoid with bases 8 cm and 12 cm and height 5 cm.');
  assert.ok(trap);
  assert.equal(trap.answer, '50 cm²');
  assert.equal(trap.diagram?.type, 'trapezoid');
  assert.equal(trap.diagram?.labels?.a, 'a = 8 cm');
  assert.equal(trap.diagram?.labels?.b, 'b = 12 cm');
  assert.equal(trap.diagram?.labels?.h, 'h = 5 cm');

  const para = solveGeometryProblemLocally('Find the area of a parallelogram with base 9 cm and height 4 cm.');
  assert.ok(para);
  assert.equal(para.answer, '36 cm²');
  assert.equal(para.diagram?.type, 'parallelogram');

  const rhomb = solveGeometryProblemLocally('Find the area of a rhombus with diagonals 6 cm and 10 cm.');
  assert.ok(rhomb);
  assert.equal(rhomb.answer, '30 cm²');
  assert.equal(rhomb.diagram?.type, 'rhombus');

  const tri = solveGeometryProblemLocally('Find the area of a triangle with base 10 cm and height 6 cm.');
  assert.ok(tri);
  assert.equal(tri.answer, '30 cm²');
  assert.equal(tri.diagram?.type, 'triangle');

  const pyth = solveGeometryProblemLocally('Find the hypotenuse of a right triangle with legs 6 cm and 8 cm.');
  assert.ok(pyth);
  assert.equal(pyth.answer, '10 cm');
  assert.equal(pyth.diagram?.type, 'right-triangle');
  assert.equal(pyth.diagram?.labels?.c, 'c = 10 cm');

  const triAngle = solveGeometryProblemLocally('Two angles of a triangle are 50° and 60°. Find the third angle.');
  assert.ok(triAngle);
  assert.equal(triAngle.answer, '70°');
  assert.equal(triAngle.diagram?.type, 'triangle');
});

test('solveGeometryProblemLocally solves circles, 3D solids, angles, and coordinate problems with figures', () => {
  const cir = solveGeometryProblemLocally('Find the area of a circle with diameter 14 cm.');
  assert.ok(cir);
  assert.equal(cir.diagram?.type, 'circle');
  assert.equal(cir.diagram?.labels?.r, 'r = 7 cm');

  const semi = solveGeometryProblemLocally('Find the area of a semicircle with radius 7 cm.');
  assert.ok(semi);
  assert.equal(semi.diagram?.type, 'semicircle');

  const sec = solveGeometryProblemLocally('Find the arc length of a sector of 90° and radius 7 cm.');
  assert.ok(sec);
  assert.equal(sec.diagram?.type, 'sector');

  const cyl = solveGeometryProblemLocally('Find the volume of a cylinder with radius 7 cm and height 10 cm.');
  assert.ok(cyl);
  assert.equal(cyl.diagram?.type, 'cylinder');
  assert.equal(cyl.diagram?.labels?.r, 'r = 7 cm');
  assert.equal(cyl.diagram?.labels?.h, 'h = 10 cm');

  const cone = solveGeometryProblemLocally('Find the volume of a cone with radius 3 cm and height 12 cm.');
  assert.ok(cone);
  assert.equal(cone.diagram?.type, 'cone');

  const cuboid = solveGeometryProblemLocally('Find the volume of a cuboid 5 cm × 4 cm × 3 cm.');
  assert.ok(cuboid);
  assert.equal(cuboid.answer, '60 cm³');
  assert.equal(cuboid.diagram?.type, 'cuboid');

  const sphere = solveGeometryProblemLocally('Find the surface area of a sphere with radius 5 cm.');
  assert.ok(sphere);
  assert.equal(sphere.diagram?.type, 'sphere');

  const hemi = solveGeometryProblemLocally('Find the volume of a hemisphere with radius 3 cm.');
  assert.ok(hemi);
  assert.equal(hemi.diagram?.type, 'hemisphere');

  const comp = solveGeometryProblemLocally('Find the complementary angle of 35°.');
  assert.ok(comp);
  assert.equal(comp.answer, '55°');
  assert.equal(comp.diagram?.type, 'complementary-angles');

  const supp = solveGeometryProblemLocally('Find the supplementary angle of 110°.');
  assert.ok(supp);
  assert.equal(supp.answer, '70°');
  assert.equal(supp.diagram?.type, 'supplementary-angles');

  const dist = solveWordProblemLocally('Find the distance between (1, 2) and (4, 6).');
  assert.ok(dist);
  assert.equal(dist.answer, '5 units');
  assert.equal(dist.diagram?.type, 'coordinate-plane');
  assert.equal(dist.diagram?.labels?.p1, '(1, 2)');
  assert.equal(dist.diagram?.labels?.p2, '(4, 6)');
});
