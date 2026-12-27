import type { MathSolution } from '../types/math';
import { solveBasicGeometryLocally } from './localBasicGeometrySolver.ts';

function fmt(n: number): string {
  if (Math.abs(n) < 1e-9) return '0';
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toFixed(4)));
}

function areaUnit(unit: string): string {
  return unit === 'units' ? 'square units' : `${unit}²`;
}

function volumeUnit(unit: string): string {
  return unit === 'units' ? 'cubic units' : `${unit}³`;
}

/**
 * Solves common 2D, 3D, angle, and coordinate geometry problems offline (0ms)
 * and always attaches a crisp labeled GeometryFigureSpec matching the question.
 */
export function solveGeometryProblemLocally(q: string): MathSolution | null {
  // 1. Rectangle (area / perimeter / diagonal)
  const rectMatch = q.match(
    /rectangle.*?\b(?:length|l)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|km|ft|in)?.*?\b(?:width|breadth|w)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|km|ft|in)?/i,
  );
  if (rectMatch && /area|perimeter|diagonal/i.test(q)) {
    const l = Number(rectMatch[1]);
    const w = Number(rectMatch[3]);
    const unit = (rectMatch[2] || rectMatch[4] || 'units').toLowerCase();
    const diagram = {
      type: 'rectangle' as const,
      caption: 'Rectangle',
      labels: { l: `l = ${fmt(l)} ${unit === 'units' ? '' : unit}`.trim(), w: `w = ${fmt(w)} ${unit === 'units' ? '' : unit}`.trim() },
    };
    if (/diagonal/i.test(q) && !/area|perimeter/i.test(q)) {
      const d = Math.sqrt(l * l + w * w);
      const ans = `${fmt(d)} ${unit}`;
      return {
        topic: 'Geometry — Diagonal of Rectangle',
        question: q,
        diagram,
        steps: [
          { lhs: 'Given', op: '', rhs: `l = ${fmt(l)} ${unit}, w = ${fmt(w)} ${unit}`, note: 'Rectangle dimensions' },
          { lhs: 'd', op: '=', rhs: '√(l² + w²)', note: 'Diagonal formula (Pythagoras)' },
          { lhs: 'd', op: '=', rhs: `√(${fmt(l)}² + ${fmt(w)}²) = √${fmt(l * l + w * w)}`, note: 'Square and sum sides' },
          { lhs: 'd', op: '=', rhs: ans, note: 'Diagonal length' },
        ],
        answer: ans,
      };
    }
    if (/perimeter/i.test(q) && !/area/i.test(q)) {
      const perim = 2 * (l + w);
      const ans = `${fmt(perim)} ${unit}`;
      return {
        topic: 'Geometry — Perimeter of Rectangle',
        question: q,
        diagram,
        steps: [
          { lhs: 'Given', op: '', rhs: `Length l = ${fmt(l)} ${unit}, Width w = ${fmt(w)} ${unit}`, note: 'Identify rectangle dimensions' },
          { lhs: 'Perimeter', op: '=', rhs: '2 × (l + w)', note: 'Rectangle perimeter formula' },
          { lhs: 'Perimeter', op: '=', rhs: `2 × (${fmt(l)} + ${fmt(w)}) = 2 × ${fmt(l + w)}`, note: 'Add length and width, then double' },
          { lhs: 'Perimeter', op: '=', rhs: ans, note: 'Final perimeter with units' },
        ],
        answer: ans,
      };
    }
    const area = l * w;
    const ans = `${fmt(area)} ${areaUnit(unit)}`;
    return {
      topic: 'Geometry — Area of Rectangle',
      question: q,
      diagram,
      steps: [
        { lhs: 'Given', op: '', rhs: `Length l = ${fmt(l)} ${unit}, Width w = ${fmt(w)} ${unit}`, note: 'Identify rectangle dimensions' },
        { lhs: 'Area', op: '=', rhs: 'l × w', note: 'Rectangle area formula' },
        { lhs: 'Area', op: '=', rhs: `${fmt(l)} × ${fmt(w)}`, note: 'Multiply length and width' },
        { lhs: 'Area', op: '=', rhs: ans, note: 'Final area with square units' },
      ],
      answer: ans,
    };
  }

  // 2. Square (area / perimeter / diagonal)
  const sqMatch = q.match(/square(?!\s*root|\s*pyramid).*?\b(?:side|s|length)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|km|ft|in)?/i);
  if (sqMatch && /area|perimeter|diagonal/i.test(q)) {
    const s = Number(sqMatch[1]);
    const unit = (sqMatch[2] || 'units').toLowerCase();
    const label = unit === 'units' ? `s = ${fmt(s)}` : `s = ${fmt(s)} ${unit}`;
    const diagram = { type: 'square' as const, caption: 'Square', labels: { s: label } };
    if (/perimeter/i.test(q) && !/area/i.test(q)) {
      const p = 4 * s;
      const ans = `${fmt(p)} ${unit}`;
      return {
        topic: 'Geometry — Perimeter of Square',
        question: q,
        diagram,
        steps: [
          { lhs: 'Given', op: '', rhs: `Side s = ${fmt(s)} ${unit}`, note: 'All 4 sides are equal' },
          { lhs: 'Perimeter', op: '=', rhs: `4 × s = 4 × ${fmt(s)} = ${ans}`, note: 'Square perimeter formula' },
        ],
        answer: ans,
      };
    }
    if (/diagonal/i.test(q) && !/area|perimeter/i.test(q)) {
      const d = s * Math.SQRT2;
      const ans = `${fmt(d)} ${unit}`;
      return {
        topic: 'Geometry — Diagonal of Square',
        question: q,
        diagram,
        steps: [
          { lhs: 'Given', op: '', rhs: `Side s = ${fmt(s)} ${unit}`, note: 'Side length of square' },
          { lhs: 'Diagonal', op: '=', rhs: `s√2 = ${fmt(s)} × 1.4142 = ${ans}`, note: 'Apply square diagonal formula' },
        ],
        answer: ans,
      };
    }
    const area = s * s;
    const ans = `${fmt(area)} ${areaUnit(unit)}`;
    return {
      topic: 'Geometry — Area of Square',
      question: q,
      diagram,
      steps: [
        { lhs: 'Given', op: '', rhs: `Side s = ${fmt(s)} ${unit}`, note: 'All 4 sides are equal' },
        { lhs: 'Area', op: '=', rhs: `s² = ${fmt(s)} × ${fmt(s)} = ${ans}`, note: 'Square area formula' },
      ],
      answer: ans,
    };
  }

  // 3. Trapezoid / Trapezium area
  const trapMatch = q.match(
    /(?:trapezoid|trapezium).*?\b(?:bases?|parallel sides?)\s*(?:are|of|=)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?\s*(?:and|,)\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?.*?\b(?:height|h|distance)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i,
  );
  if (trapMatch && /area/i.test(q)) {
    const a = Number(trapMatch[1]);
    const b = Number(trapMatch[3]);
    const h = Number(trapMatch[5]);
    const unit = (trapMatch[2] || trapMatch[4] || trapMatch[6] || 'units').toLowerCase();
    const area = 0.5 * (a + b) * h;
    const ans = `${fmt(area)} ${areaUnit(unit)}`;
    const uSuffix = unit === 'units' ? '' : ` ${unit}`;
    return {
      topic: 'Geometry — Area of Trapezoid',
      question: q,
      diagram: {
        type: 'trapezoid',
        caption: 'Trapezoid (trapezium)',
        labels: { a: `a = ${fmt(a)}${uSuffix}`, b: `b = ${fmt(b)}${uSuffix}`, h: `h = ${fmt(h)}${uSuffix}` },
      },
      steps: [
        { lhs: 'Given', op: '', rhs: `a = ${fmt(a)} ${unit}, b = ${fmt(b)} ${unit}, h = ${fmt(h)} ${unit}`, note: 'Parallel sides and height' },
        { lhs: 'Area', op: '=', rhs: '½ × (a + b) × h', note: 'Trapezoid area formula' },
        { lhs: 'Area', op: '=', rhs: `0.5 × (${fmt(a)} + ${fmt(b)}) × ${fmt(h)} = 0.5 × ${fmt(a + b)} × ${fmt(h)}`, note: 'Sum parallel bases first' },
        { lhs: 'Area', op: '=', rhs: ans, note: 'Final area' },
      ],
      answer: ans,
    };
  }

  // 4. Parallelogram area
  const paraMatch = q.match(
    /parallelogram.*?\b(?:base|b)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?.*?\b(?:height|altitude|h)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i,
  );
  if (paraMatch && /area/i.test(q)) {
    const b = Number(paraMatch[1]);
    const h = Number(paraMatch[3]);
    const unit = (paraMatch[2] || paraMatch[4] || 'units').toLowerCase();
    const uSuffix = unit === 'units' ? '' : ` ${unit}`;
    const ans = `${fmt(b * h)} ${areaUnit(unit)}`;
    return {
      topic: 'Geometry — Area of Parallelogram',
      question: q,
      diagram: {
        type: 'parallelogram',
        caption: 'Parallelogram',
        labels: { b: `b = ${fmt(b)}${uSuffix}`, h: `h = ${fmt(h)}${uSuffix}` },
      },
      steps: [
        { lhs: 'Given', op: '', rhs: `Base b = ${fmt(b)} ${unit}, Height h = ${fmt(h)} ${unit}`, note: 'Base and perpendicular height' },
        { lhs: 'Area', op: '=', rhs: `b × h = ${fmt(b)} × ${fmt(h)} = ${ans}`, note: 'Parallelogram area formula' },
      ],
      answer: ans,
    };
  }

  // 5. Rhombus area from diagonals
  const rhombMatch = q.match(
    /rhombus.*?diagonals?\s*(?:are|of|=)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?\s*(?:and|,)\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i,
  );
  if (rhombMatch && /area/i.test(q)) {
    const d1 = Number(rhombMatch[1]);
    const d2 = Number(rhombMatch[3]);
    const unit = (rhombMatch[2] || rhombMatch[4] || 'units').toLowerCase();
    const area = 0.5 * d1 * d2;
    const ans = `${fmt(area)} ${areaUnit(unit)}`;
    return {
      topic: 'Geometry — Area of Rhombus',
      question: q,
      diagram: { type: 'rhombus', caption: 'Rhombus (equal sides, perpendicular diagonals)' },
      steps: [
        { lhs: 'Given', op: '', rhs: `d₁ = ${fmt(d1)} ${unit}, d₂ = ${fmt(d2)} ${unit}`, note: 'Two diagonals of rhombus' },
        { lhs: 'Area', op: '=', rhs: '½ × d₁ × d₂', note: 'Rhombus area formula' },
        { lhs: 'Area', op: '=', rhs: `0.5 × ${fmt(d1)} × ${fmt(d2)} = ${ans}`, note: 'Multiply diagonals and divide by 2' },
      ],
      answer: ans,
    };
  }

  // 6. Right triangle / Pythagoras (hypotenuse)
  const pythMatch = q.match(
    /(?:hypotenuse|right[- ]angled? triangle|right triangle).*?(?:a\s*=\s*|legs?\s*(?:are\s*|of\s*)?)(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?\s*(?:and|,)\s*(?:b\s*=\s*)?(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i,
  );
  if (pythMatch && /hypotenuse|find\s+c/i.test(q)) {
    const a = Number(pythMatch[1]);
    const b = Number(pythMatch[3]);
    const unit = (pythMatch[2] || pythMatch[4] || 'units').toLowerCase();
    const uSuffix = unit === 'units' ? '' : ` ${unit}`;
    const sumSq = a * a + b * b;
    const c = Math.sqrt(sumSq);
    const ans = `${fmt(c)} ${unit}`;
    return {
      topic: 'Pythagoras Theorem',
      question: q,
      diagram: {
        type: 'right-triangle',
        caption: 'Right-angled triangle',
        labels: { a: `a = ${fmt(a)}${uSuffix}`, b: `b = ${fmt(b)}${uSuffix}`, c: `c = ${fmt(c)}${uSuffix}` },
      },
      steps: [
        { lhs: 'a² + b²', op: '=', rhs: 'c²', note: 'Pythagorean theorem for a right triangle' },
        { lhs: 'c²', op: '=', rhs: `${fmt(a)}² + ${fmt(b)}² = ${fmt(a * a)} + ${fmt(b * b)}`, note: 'Put in both sides and square them' },
        { lhs: 'c²', op: '=', rhs: fmt(sumSq), note: 'Add the squares' },
        { lhs: 'c', op: '=', rhs: `√${fmt(sumSq)} = ${ans}`, note: 'Take the positive square root' },
      ],
      answer: ans,
    };
  }

  // 7. Triangle area (base & height)
  const triMatch = q.match(
    /triangle.*?\b(?:base|b)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?.*?\b(?:height|altitude|h)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i,
  );
  if (triMatch && /area/i.test(q)) {
    const b = Number(triMatch[1]);
    const h = Number(triMatch[3]);
    const unit = (triMatch[2] || triMatch[4] || 'units').toLowerCase();
    const uSuffix = unit === 'units' ? '' : ` ${unit}`;
    const area = 0.5 * b * h;
    const ans = `${fmt(area)} ${areaUnit(unit)}`;
    return {
      topic: 'Geometry — Area of Triangle',
      question: q,
      diagram: {
        type: 'triangle',
        caption: 'Triangle',
        labels: { b: `b = ${fmt(b)}${uSuffix}`, h: `h = ${fmt(h)}${uSuffix}` },
      },
      steps: [
        { lhs: 'Given', op: '', rhs: `Base b = ${fmt(b)} ${unit}, Height h = ${fmt(h)} ${unit}`, note: 'Identify base and height' },
        { lhs: 'Area', op: '=', rhs: '½ × b × h', note: 'Triangle area formula' },
        { lhs: 'Area', op: '=', rhs: `0.5 × ${fmt(b)} × ${fmt(h)}`, note: 'Put in the numbers' },
        { lhs: 'Area', op: '=', rhs: ans, note: 'Final area with square units' },
      ],
      answer: ans,
    };
  }

  // 8. Missing angle of a triangle
  const triAngleMatch = q.match(
    /triangle.*?(?:angles?\s*(?:are|of|=)?\s*)?(\d+(?:\.\d+)?)\s*°?\s*(?:and|,)\s*(\d+(?:\.\d+)?)\s*°/i,
  );
  if (triAngleMatch && /angle/i.test(q) && /third|missing|find/i.test(q)) {
    const a1 = Number(triAngleMatch[1]);
    const a2 = Number(triAngleMatch[2]);
    if (a1 > 0 && a2 > 0 && a1 + a2 < 180) {
      const a3 = 180 - (a1 + a2);
      const ans = `${fmt(a3)}°`;
      return {
        topic: 'Geometry — Angle Sum of Triangle',
        question: q,
        diagram: { type: 'triangle', caption: 'Triangle (angles sum to 180°)' },
        steps: [
          { lhs: 'Angle Sum', op: '=', rhs: '180°', note: 'Interior angles of every triangle add to 180°' },
          { lhs: 'Missing angle', op: '=', rhs: `180° - (${fmt(a1)}° + ${fmt(a2)}°) = 180° - ${fmt(a1 + a2)}°`, note: 'Subtract the two known angles' },
          { lhs: 'Answer', op: '=', rhs: ans, note: 'Third interior angle' },
        ],
        answer: ans,
      };
    }
  }

  // 9. Semicircle area
  const semiMatch = q.match(/(?:semicircle|semi-circle|semi circle).*?\b(?:radius|r)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i);
  if (semiMatch && /area/i.test(q)) {
    const r = Number(semiMatch[1]);
    const unit = (semiMatch[2] || 'units').toLowerCase();
    const uSuffix = unit === 'units' ? '' : ` ${unit}`;
    const area = 0.5 * Math.PI * r * r;
    const ans = `${fmt(area)} ${areaUnit(unit)}`;
    return {
      topic: 'Geometry — Area of Semicircle',
      question: q,
      diagram: { type: 'semicircle', caption: 'Semicircle', labels: { r: `r = ${fmt(r)}${uSuffix}` } },
      steps: [
        { lhs: 'Given', op: '', rhs: `Radius r = ${fmt(r)} ${unit}`, note: 'Half of a circle' },
        { lhs: 'Area', op: '=', rhs: '½πr²', note: 'Semicircle area formula (π ≈ 3.1416)' },
        { lhs: 'Area', op: '=', rhs: `0.5 × 3.1416 × ${fmt(r * r)} = ${ans}`, note: 'Put in the radius and solve' },
      ],
      answer: ans,
    };
  }

  // 10. Circle (area / circumference from radius or diameter)
  const circleRMatch = q.match(/circle.*?\b(?:radius|r)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i);
  const circleDMatch = !circleRMatch
    ? q.match(/circle.*?\bdiameter\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i)
    : null;
  if ((circleRMatch || circleDMatch) && /area|circumference|perimeter/i.test(q)) {
    const r = circleRMatch ? Number(circleRMatch[1]) : Number(circleDMatch![1]) / 2;
    const unit = ((circleRMatch ? circleRMatch[2] : circleDMatch![2]) || 'units').toLowerCase();
    const uSuffix = unit === 'units' ? '' : ` ${unit}`;
    const diagram = { type: 'circle' as const, caption: 'Circle', labels: { r: `r = ${fmt(r)}${uSuffix}` } };
    if (/circumference|perimeter/i.test(q) && !/area/i.test(q)) {
      const c = 2 * Math.PI * r;
      const ans = `${fmt(c)} ${unit}`;
      return {
        topic: 'Geometry — Circumference of Circle',
        question: q,
        diagram,
        steps: [
          { lhs: 'Given', op: '', rhs: circleDMatch ? `Diameter = ${fmt(r * 2)} ${unit} ⇒ Radius r = ${fmt(r)} ${unit}` : `Radius r = ${fmt(r)} ${unit}`, note: 'Identify circle radius' },
          { lhs: 'Circumference', op: '=', rhs: '2πr', note: 'Circumference formula (π ≈ 3.1416)' },
          { lhs: 'Circumference', op: '=', rhs: `2 × 3.1416 × ${fmt(r)}`, note: 'Put in the radius' },
          { lhs: 'Circumference', op: '=', rhs: ans, note: 'Final circumference' },
        ],
        answer: ans,
      };
    }
    const area = Math.PI * r * r;
    const ans = `${fmt(area)} ${areaUnit(unit)}`;
    return {
      topic: 'Geometry — Area of Circle',
      question: q,
      diagram,
      steps: [
        { lhs: 'Given', op: '', rhs: circleDMatch ? `Diameter = ${fmt(r * 2)} ${unit} ⇒ Radius r = ${fmt(r)} ${unit}` : `Radius r = ${fmt(r)} ${unit}`, note: 'Identify circle radius' },
        { lhs: 'Area', op: '=', rhs: 'πr²', note: 'Circle area formula (π ≈ 3.1416)' },
        { lhs: 'Area', op: '=', rhs: `3.1416 × ${fmt(r)}² = 3.1416 × ${fmt(r * r)}`, note: 'Square the radius first' },
        { lhs: 'Area', op: '=', rhs: ans, note: 'Final area with square units' },
      ],
      answer: ans,
    };
  }

  // 11. Sector arc length / area
  const sectorMatch = q.match(/sector.*?(\d+(?:\.\d+)?)\s*°.*?\b(?:radius|r)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i)
    || q.match(/sector.*?\b(?:radius|r)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?.*?(\d+(?:\.\d+)?)\s*°/i);
  if (sectorMatch && /arc|area/i.test(q)) {
    const isAngleFirst = /sector\D*\d+(?:\.\d+)?\s*°/i.test(q);
    const theta = isAngleFirst ? Number(sectorMatch[1]) : Number(sectorMatch[3]);
    const r = isAngleFirst ? Number(sectorMatch[2]) : Number(sectorMatch[1]);
    const unit = ((isAngleFirst ? sectorMatch[3] : sectorMatch[2]) || 'units').toLowerCase();
    const uSuffix = unit === 'units' ? '' : ` ${unit}`;
    const diagram = { type: 'sector' as const, caption: `Circle sector (${fmt(theta)}°)`, labels: { r: `r = ${fmt(r)}${uSuffix}` } };
    if (/arc/i.test(q) && !/area/i.test(q)) {
      const len = (theta / 360) * 2 * Math.PI * r;
      const ans = `${fmt(len)} ${unit}`;
      return {
        topic: 'Geometry — Arc Length of Sector',
        question: q,
        diagram,
        steps: [
          { lhs: 'Arc Length', op: '=', rhs: '(θ / 360°) × 2πr', note: 'Fraction of circumference' },
          { lhs: 'Arc Length', op: '=', rhs: `(${fmt(theta)} / 360) × 2 × 3.1416 × ${fmt(r)}`, note: 'Put in the angle and radius' },
          { lhs: 'Arc Length', op: '=', rhs: ans, note: 'Final arc length' },
        ],
        answer: ans,
      };
    }
    const area = (theta / 360) * Math.PI * r * r;
    const ans = `${fmt(area)} ${areaUnit(unit)}`;
    return {
      topic: 'Geometry — Area of Sector',
      question: q,
      diagram,
      steps: [
        { lhs: 'Sector Area', op: '=', rhs: '(θ / 360°) × πr²', note: 'Fraction of circle area' },
        { lhs: 'Sector Area', op: '=', rhs: `(${fmt(theta)} / 360) × 3.1416 × ${fmt(r * r)}`, note: 'Put in the angle and radius' },
        { lhs: 'Sector Area', op: '=', rhs: ans, note: 'Final sector area' },
      ],
      answer: ans,
    };
  }

  // 12. Cube (volume / surface area)
  const cubeMatch = q.match(/cube.*?\b(?:side|edge|a|s)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i);
  if (cubeMatch && /volume|surface area/i.test(q)) {
    const s = Number(cubeMatch[1]);
    const unit = (cubeMatch[2] || 'units').toLowerCase();
    const uSuffix = unit === 'units' ? '' : ` ${unit}`;
    const diagram = { type: 'cube' as const, caption: 'Cube', labels: { a: `a = ${fmt(s)}${uSuffix}` } };
    if (/surface area/i.test(q) && !/volume/i.test(q)) {
      const sa = 6 * s * s;
      const ans = `${fmt(sa)} ${areaUnit(unit)}`;
      return {
        topic: 'Geometry — Surface Area of Cube',
        question: q,
        diagram,
        steps: [
          { lhs: 'Given', op: '', rhs: `Edge a = ${fmt(s)} ${unit}`, note: 'Cube has 6 equal square faces' },
          { lhs: 'Surface Area', op: '=', rhs: `6a² = 6 × ${fmt(s)}² = ${ans}`, note: 'Total surface area' },
        ],
        answer: ans,
      };
    }
    const vol = s * s * s;
    const ans = `${fmt(vol)} ${volumeUnit(unit)}`;
    return {
      topic: 'Geometry — Volume of Cube',
      question: q,
      diagram,
      steps: [
        { lhs: 'Given', op: '', rhs: `Side s = ${fmt(s)} ${unit}`, note: 'Identify side length' },
        { lhs: 'Volume', op: '=', rhs: 's³', note: 'Cube volume formula' },
        { lhs: 'Volume', op: '=', rhs: `${fmt(s)} × ${fmt(s)} × ${fmt(s)}`, note: 'Multiply side length three times' },
        { lhs: 'Volume', op: '=', rhs: ans, note: 'Final volume with cubic units' },
      ],
      answer: ans,
    };
  }

  // 13. Cuboid / Rectangular Box (volume / surface area)
  const cuboidMatch = q.match(
    /(?:cuboid|rectangular prism|rectangular box|box).*?\b(?:length|l)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?.*?\b(?:width|breadth|w)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?.*?\b(?:height|h)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i,
  ) || q.match(
    /(?:cuboid|rectangular prism|rectangular box|box).*?(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?\s*[×x]\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?\s*[×x]\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i,
  );
  if (cuboidMatch && /volume|surface area/i.test(q)) {
    const l = Number(cuboidMatch[1]);
    const w = Number(cuboidMatch[3]);
    const h = Number(cuboidMatch[5]);
    const unit = (cuboidMatch[2] || cuboidMatch[4] || cuboidMatch[6] || 'units').toLowerCase();
    const uSuffix = unit === 'units' ? '' : ` ${unit}`;
    const diagram = {
      type: 'cuboid' as const,
      caption: 'Cuboid (rectangular prism)',
      labels: { l: `l = ${fmt(l)}${uSuffix}`, w: `w = ${fmt(w)}${uSuffix}`, h: `h = ${fmt(h)}${uSuffix}` },
    };
    if (/surface area/i.test(q) && !/volume/i.test(q)) {
      const sa = 2 * (l * w + w * h + h * l);
      const ans = `${fmt(sa)} ${areaUnit(unit)}`;
      return {
        topic: 'Geometry — Surface Area of Cuboid',
        question: q,
        diagram,
        steps: [
          { lhs: 'TSA', op: '=', rhs: '2(lw + wh + hl)', note: 'Total surface area of cuboid' },
          { lhs: 'TSA', op: '=', rhs: `2(${fmt(l * w)} + ${fmt(w * h)} + ${fmt(h * l)}) = ${ans}`, note: 'Sum face areas and double' },
        ],
        answer: ans,
      };
    }
    const vol = l * w * h;
    const ans = `${fmt(vol)} ${volumeUnit(unit)}`;
    return {
      topic: 'Geometry — Volume of Cuboid',
      question: q,
      diagram,
      steps: [
        { lhs: 'Given', op: '', rhs: `l = ${fmt(l)} ${unit}, w = ${fmt(w)} ${unit}, h = ${fmt(h)} ${unit}`, note: 'Cuboid dimensions' },
        { lhs: 'Volume', op: '=', rhs: `l × w × h = ${fmt(l)} × ${fmt(w)} × ${fmt(h)} = ${ans}`, note: 'Multiply length, width, and height' },
      ],
      answer: ans,
    };
  }

  // 14. Cylinder (volume / surface area)
  const cylMatch = q.match(
    /cylinder.*?\b(?:radius|r)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?.*?\b(?:height|h)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i,
  );
  if (cylMatch && /volume|surface area|curved/i.test(q)) {
    const r = Number(cylMatch[1]);
    const h = Number(cylMatch[3]);
    const unit = (cylMatch[2] || cylMatch[4] || 'units').toLowerCase();
    const uSuffix = unit === 'units' ? '' : ` ${unit}`;
    const diagram = {
      type: 'cylinder' as const,
      caption: 'Right circular cylinder',
      labels: { r: `r = ${fmt(r)}${uSuffix}`, h: `h = ${fmt(h)}${uSuffix}` },
    };
    if (/surface area/i.test(q) && !/volume/i.test(q)) {
      const sa = 2 * Math.PI * r * (r + h);
      const ans = `${fmt(sa)} ${areaUnit(unit)}`;
      return {
        topic: 'Geometry — Surface Area of Cylinder',
        question: q,
        diagram,
        steps: [
          { lhs: 'TSA', op: '=', rhs: '2πr(r + h)', note: 'Total surface area of cylinder' },
          { lhs: 'TSA', op: '=', rhs: `2 × 3.1416 × ${fmt(r)} × (${fmt(r)} + ${fmt(h)}) = ${ans}`, note: 'Put in the radius and height' },
        ],
        answer: ans,
      };
    }
    const vol = Math.PI * r * r * h;
    const ans = `${fmt(vol)} ${volumeUnit(unit)}`;
    return {
      topic: 'Geometry — Volume of Cylinder',
      question: q,
      diagram,
      steps: [
        { lhs: 'Given', op: '', rhs: `r = ${fmt(r)} ${unit}, h = ${fmt(h)} ${unit}`, note: 'Cylinder radius and height' },
        { lhs: 'Volume', op: '=', rhs: 'πr²h', note: 'Base area × height' },
        { lhs: 'Volume', op: '=', rhs: `3.1416 × ${fmt(r * r)} × ${fmt(h)} = ${ans}`, note: 'Put in the numbers' },
      ],
      answer: ans,
    };
  }

  // 15. Cone (volume)
  const coneMatch = q.match(
    /cone.*?\b(?:radius|r)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?.*?\b(?:height|h)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i,
  );
  if (coneMatch && /volume/i.test(q)) {
    const r = Number(coneMatch[1]);
    const h = Number(coneMatch[3]);
    const unit = (coneMatch[2] || coneMatch[4] || 'units').toLowerCase();
    const uSuffix = unit === 'units' ? '' : ` ${unit}`;
    const vol = (Math.PI * r * r * h) / 3;
    const ans = `${fmt(vol)} ${volumeUnit(unit)}`;
    return {
      topic: 'Geometry — Volume of Cone',
      question: q,
      diagram: {
        type: 'cone',
        caption: 'Right circular cone',
        labels: { r: `r = ${fmt(r)}${uSuffix}`, h: `h = ${fmt(h)}${uSuffix}` },
      },
      steps: [
        { lhs: 'Given', op: '', rhs: `r = ${fmt(r)} ${unit}, h = ${fmt(h)} ${unit}`, note: 'Cone radius and vertical height' },
        { lhs: 'Volume', op: '=', rhs: '(1/3)πr²h', note: 'One-third of matching cylinder' },
        { lhs: 'Volume', op: '=', rhs: `(1/3) × 3.1416 × ${fmt(r * r)} × ${fmt(h)} = ${ans}`, note: 'Put in the numbers and solve' },
      ],
      answer: ans,
    };
  }

  // 16. Sphere & Hemisphere (volume / surface area)
  const hemiMatch = q.match(/hemisphere.*?\b(?:radius|r)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i);
  if (hemiMatch && /volume|surface area/i.test(q)) {
    const r = Number(hemiMatch[1]);
    const unit = (hemiMatch[2] || 'units').toLowerCase();
    const uSuffix = unit === 'units' ? '' : ` ${unit}`;
    const diagram = { type: 'hemisphere' as const, caption: 'Hemisphere', labels: { r: `r = ${fmt(r)}${uSuffix}` } };
    if (/surface area/i.test(q) && !/volume/i.test(q)) {
      const sa = 3 * Math.PI * r * r;
      const ans = `${fmt(sa)} ${areaUnit(unit)}`;
      return {
        topic: 'Geometry — Surface Area of Hemisphere',
        question: q,
        diagram,
        steps: [
          { lhs: 'Total SA', op: '=', rhs: '3πr²', note: 'Curved surface (2πr²) + flat base (πr²)' },
          { lhs: 'Total SA', op: '=', rhs: `3 × 3.1416 × ${fmt(r * r)} = ${ans}`, note: 'Put in the radius' },
        ],
        answer: ans,
      };
    }
    const vol = (2 / 3) * Math.PI * r * r * r;
    const ans = `${fmt(vol)} ${volumeUnit(unit)}`;
    return {
      topic: 'Geometry — Volume of Hemisphere',
      question: q,
      diagram,
      steps: [
        { lhs: 'Volume', op: '=', rhs: '(2/3)πr³', note: 'Half of a sphere volume' },
        { lhs: 'Volume', op: '=', rhs: `(2/3) × 3.1416 × ${fmt(r * r * r)} = ${ans}`, note: 'Put in the radius' },
      ],
      answer: ans,
    };
  }

  const sphereMatch = q.match(/sphere.*?\b(?:radius|r)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|m|mm|ft|in)?/i);
  if (sphereMatch && /volume|surface area/i.test(q)) {
    const r = Number(sphereMatch[1]);
    const unit = (sphereMatch[2] || 'units').toLowerCase();
    const uSuffix = unit === 'units' ? '' : ` ${unit}`;
    const diagram = { type: 'sphere' as const, caption: 'Sphere', labels: { r: `r = ${fmt(r)}${uSuffix}` } };
    if (/surface area/i.test(q) && !/volume/i.test(q)) {
      const sa = 4 * Math.PI * r * r;
      const ans = `${fmt(sa)} ${areaUnit(unit)}`;
      return {
        topic: 'Geometry — Surface Area of Sphere',
        question: q,
        diagram,
        steps: [
          { lhs: 'SA', op: '=', rhs: '4πr²', note: 'Sphere surface area formula' },
          { lhs: 'SA', op: '=', rhs: `4 × 3.1416 × ${fmt(r * r)} = ${ans}`, note: 'Put in the radius' },
        ],
        answer: ans,
      };
    }
    const vol = (4 / 3) * Math.PI * r * r * r;
    const ans = `${fmt(vol)} ${volumeUnit(unit)}`;
    return {
      topic: 'Geometry — Volume of Sphere',
      question: q,
      diagram,
      steps: [
        { lhs: 'Volume', op: '=', rhs: '(4/3)πr³', note: 'Sphere volume formula' },
        { lhs: 'Volume', op: '=', rhs: `(4/3) × 3.1416 × ${fmt(r * r * r)} = ${ans}`, note: 'Put in the radius' },
      ],
      answer: ans,
    };
  }

  // 17. Complementary & Supplementary Angles
  const compMatch = q.match(/complement(?:ary)?\s+(?:angle\s+)?(?:of\s+|to\s+)?(?:a\s+)?(\d+(?:\.\d+)?)\s*°/i);
  if (compMatch) {
    const a = Number(compMatch[1]);
    if (a > 0 && a < 90) {
      const ans = `${fmt(90 - a)}°`;
      return {
        topic: 'Geometry — Complementary Angles',
        question: q,
        diagram: { type: 'complementary-angles', caption: 'Complementary angles (90°)' },
        steps: [
          { lhs: 'Rule', op: ':', rhs: 'a + b = 90°', note: 'Complementary angles add up to 90°' },
          { lhs: 'Complement', op: '=', rhs: `90° - ${fmt(a)}° = ${ans}`, note: 'Subtract given angle from 90°' },
        ],
        answer: ans,
      };
    }
  }
  const suppMatch = q.match(/supplement(?:ary)?\s+(?:angle\s+)?(?:of\s+|to\s+)?(?:a\s+)?(\d+(?:\.\d+)?)\s*°/i);
  if (suppMatch) {
    const a = Number(suppMatch[1]);
    if (a > 0 && a < 180) {
      const ans = `${fmt(180 - a)}°`;
      return {
        topic: 'Geometry — Supplementary Angles',
        question: q,
        diagram: { type: 'supplementary-angles', caption: 'Supplementary angles (180°)' },
        steps: [
          { lhs: 'Rule', op: ':', rhs: 'a + b = 180°', note: 'Supplementary angles add up to 180°' },
          { lhs: 'Supplement', op: '=', rhs: `180° - ${fmt(a)}° = ${ans}`, note: 'Subtract given angle from 180°' },
        ],
        answer: ans,
      };
    }
  }

  // 18. Coordinate Geometry: slope, distance, midpoint between two points
  const pts = [...q.matchAll(/\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g)];
  if (pts.length >= 2 && /slope|gradient|distance|midpoint/i.test(q)) {
    const x1 = Number(pts[0][1]), y1 = Number(pts[0][2]);
    const x2 = Number(pts[1][1]), y2 = Number(pts[1][2]);
    const dx = x2 - x1, dy = y2 - y1;
    const diagram = {
      type: 'coordinate-plane' as const,
      caption: 'Coordinate plane',
      labels: {
        p1: `(${fmt(x1)}, ${fmt(y1)})`,
        p2: `(${fmt(x2)}, ${fmt(y2)})`,
        rise: `Δy = ${fmt(dy)}`,
        run: `Δx = ${fmt(dx)}`,
      },
    };
    if (/midpoint/i.test(q)) {
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      const ans = `(${fmt(mx)}, ${fmt(my)})`;
      return {
        topic: 'Coordinate Geometry — Midpoint',
        question: q,
        diagram,
        steps: [
          { lhs: 'Formula', op: '=', rhs: '((x₁ + x₂) / 2, (y₁ + y₂) / 2)', note: 'Average x and y coordinates' },
          { lhs: 'Midpoint', op: '=', rhs: `((${fmt(x1)} + ${fmt(x2)}) / 2, (${fmt(y1)} + ${fmt(y2)}) / 2) = ${ans}`, note: 'Final midpoint' },
        ],
        answer: ans,
      };
    }
    if (/distance/i.test(q)) {
      const d = Math.sqrt(dx * dx + dy * dy);
      const ans = `${fmt(d)} units`;
      return {
        topic: 'Coordinate Geometry — Distance',
        question: q,
        diagram,
        steps: [
          { lhs: 'd', op: '=', rhs: '√((x₂ - x₁)² + (y₂ - y₁)²)', note: 'Distance formula' },
          { lhs: 'd', op: '=', rhs: `√(${fmt(dx)}² + ${fmt(dy)}²) = √${fmt(dx * dx + dy * dy)}`, note: 'Put in the x and y changes' },
          { lhs: 'd', op: '=', rhs: ans, note: 'Final distance' },
        ],
        answer: ans,
      };
    }
    if (dx !== 0) {
      const m = dy / dx;
      const ans = fmt(m);
      return {
        topic: 'Coordinate Geometry — Slope',
        question: q,
        diagram,
        steps: [
          { lhs: 'm', op: '=', rhs: '(y₂ - y₁) / (x₂ - x₁)', note: 'Rise over run formula' },
          { lhs: 'm', op: '=', rhs: `(${fmt(y2)} - ${fmt(y1)}) / (${fmt(x2)} - ${fmt(x1)}) = ${fmt(dy)} / ${fmt(dx)}`, note: 'Put in both points' },
          { lhs: 'm', op: '=', rhs: ans, note: 'Final slope' },
        ],
        answer: ans,
      };
    }
  }

  return solveBasicGeometryLocally(q);
}
