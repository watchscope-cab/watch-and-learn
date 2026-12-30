import type { GeometryFigureSpec, GeometryFigureType } from '../types/math';

const VALID_FIGURE_TYPES = new Set<GeometryFigureType>([
  'triangle',
  'right-triangle',
  'equilateral-triangle',
  'isosceles-triangle',
  'rectangle',
  'square',
  'parallelogram',
  'trapezoid',
  'rhombus',
  'pentagon',
  'hexagon',
  'circle',
  'semicircle',
  'sector',
  'cube',
  'cuboid',
  'cylinder',
  'cone',
  'sphere',
  'hemisphere',
  'triangular-prism',
  'square-pyramid',
  'angles-types',
  'complementary-angles',
  'supplementary-angles',
  'parallel-transversal',
  'coordinate-plane',
  'angle-measure',
  'clock-angle',
  'compass-rose',
  'ruler-segment',
  'point-line-ray',
  'points-on-line',
  'rays-vertex',
  'spoked-wheel',
]);

export function isValidGeometryFigureType(value: unknown): value is GeometryFigureType {
  return typeof value === 'string' && VALID_FIGURE_TYPES.has(value as GeometryFigureType);
}

function extractLabels(
  type: GeometryFigureType,
  text: string,
): Record<string, string> | undefined {
  const labels: Record<string, string> = {};

  if (type === 'right-triangle') {
    const aM = text.match(/\ba\s*=\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
    const bM = text.match(/\bb\s*=\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
    const cM = text.match(/\bc\s*=\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
    const legsM = text.match(/\blegs\s+(?:are\s+)?(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)\s+and\s+(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
    const oppM = text.match(/\bopp\s*=\s*(\d+(?:\.\d+)?)/i);
    const hypM = text.match(/\bhyp\s*=\s*(\d+(?:\.\d+)?)/i);
    if (aM) labels.a = `a = ${aM[1].trim()}`;
    else if (oppM) labels.a = `Opp = ${oppM[1]}`;
    else if (legsM) labels.a = `a = ${legsM[1].trim()}`;
    if (bM) labels.b = `b = ${bM[1].trim()}`;
    else if (legsM) labels.b = `b = ${legsM[2].trim()}`;
    if (cM) labels.c = `c = ${cM[1].trim()}`;
    else if (hypM) labels.c = `Hyp = ${hypM[1]}`;
  } else if (type === 'rectangle') {
    const lM = text.match(/\b(?:length|l)\s*(?:=|is|of)?\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
    const wM = text.match(/\b(?:width|breadth|w)\s*(?:=|is|of)?\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
    if (lM) labels.l = `l = ${lM[1].trim()}`;
    if (wM) labels.w = `w = ${wM[1].trim()}`;
  } else if (type === 'square') {
    const sM = text.match(/\b(?:side|s)\s*(?:=|is|of)?\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
    if (sM) labels.s = `s = ${sM[1].trim()}`;
  } else if (
    type === 'circle' ||
    type === 'semicircle' ||
    type === 'sphere' ||
    type === 'hemisphere'
  ) {
    const rM = text.match(/\b(?:radius|r)\s*(?:=|is|of)?\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
    if (rM) labels.r = `r = ${rM[1].trim()}`;
  } else if (type === 'cylinder' || type === 'cone') {
    const rM = text.match(/\b(?:radius|r)\s*(?:=|is|of)?\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
    const hM = text.match(/\b(?:height|h)\s*(?:=|is|of)?\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
    if (rM) labels.r = `r = ${rM[1].trim()}`;
    if (hM) labels.h = `h = ${hM[1].trim()}`;
  } else if (type === 'cuboid') {
    const dimM = text.match(/(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)\s*[×x]\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)\s*[×x]\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
    if (dimM) {
      labels.l = `l = ${dimM[1].trim()}`;
      labels.w = `w = ${dimM[2].trim()}`;
      labels.h = `h = ${dimM[3].trim()}`;
    } else {
      const lM = text.match(/\b(?:length|l)\s*(?:=|is|of)?\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
      const wM = text.match(/\b(?:width|breadth|w)\s*(?:=|is|of)?\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
      const hM = text.match(/\b(?:height|h)\s*(?:=|is|of)?\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
      if (lM) labels.l = `l = ${lM[1].trim()}`;
      if (wM) labels.w = `w = ${wM[1].trim()}`;
      if (hM) labels.h = `h = ${hM[1].trim()}`;
    }
  } else if (type === 'cube') {
    const aM = text.match(/\b(?:edge|side|a|s)\s*(?:=|is|of)?\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
    if (aM) labels.a = `a = ${aM[1].trim()}`;
  } else if (type === 'triangle' || type === 'parallelogram') {
    const bM = text.match(/\b(?:base|b)\s*(?:=|is|of)?\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
    const hM = text.match(/\b(?:height|altitude|h)\s*(?:=|is|of)?\s*(\d+(?:\.\d+)?(?:\s*(?:cm|m|mm|in|ft))?)/i);
    if (bM) labels.b = `b = ${bM[1].trim()}`;
    if (hM) labels.h = `h = ${hM[1].trim()}`;
  } else if (type === 'coordinate-plane') {
    const pts = [...text.matchAll(/\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g)];
    if (pts.length >= 2) {
      labels.p1 = `(${pts[0][1]}, ${pts[0][2]})`;
      labels.p2 = `(${pts[1][1]}, ${pts[1][2]})`;
      const dy = Number(pts[1][2]) - Number(pts[0][2]);
      const dx = Number(pts[1][1]) - Number(pts[0][1]);
      if (Number.isFinite(dy) && Number.isFinite(dx)) {
        labels.rise = `Δy = ${dy}`;
        labels.run = `Δx = ${dx}`;
      }
    }
  }

  return Object.keys(labels).length > 0 ? labels : undefined;
}

export function getTopicGeometryFigures(topicId: string): GeometryFigureType[] {
  switch (topicId) {
    case 'mensuration':
      return ['rectangle', 'triangle', 'circle', 'cylinder', 'cuboid', 'trapezoid'];
    case 'trigonometry':
      return ['right-triangle', 'angles-types', 'complementary-angles', 'supplementary-angles'];
    case 'coordinate':
      return ['coordinate-plane', 'right-triangle'];
    case 'basic-shapes-patterns':
      return ['square', 'rectangle', 'triangle', 'equilateral-triangle', 'pentagon', 'hexagon'];
    case 'lines-angles-polygons':
      return ['point-line-ray', 'angle-measure', 'complementary-angles', 'supplementary-angles', 'parallel-transversal', 'clock-angle', 'compass-rose', 'isosceles-triangle'];
    case 'circles-theorems':
      return ['circle', 'semicircle', 'sector', 'right-triangle'];
    case 'surface-area-volume-3d':
      return ['cube', 'cuboid', 'cylinder', 'cone', 'sphere', 'hemisphere'];
    case 'heights-distances-trig':
      return ['right-triangle', 'angles-types'];
    case 'constructions-similarity':
      return ['triangle', 'equilateral-triangle', 'isosceles-triangle', 'right-triangle'];
    case 'conic-sections':
      return ['coordinate-plane', 'circle', 'cone'];
    case 'vectors-3d-geometry':
      return ['coordinate-plane', 'cuboid', 'right-triangle'];
    default:
      return [];
  }
}

/**
 * Automatically infers a textbook geometry figure for any math solution or topic.
 * Never attaches diagrams to non-geometry word problems (ages, interest, speed, etc.).
 */
export function inferGeometryDiagram(solution: {
  topic?: string;
  question?: string;
  diagram?: GeometryFigureSpec;
}): GeometryFigureSpec | null {
  if (solution.diagram && isValidGeometryFigureType(solution.diagram.type)) {
    return solution.diagram;
  }

  const combined = `${solution.topic || ''} ${solution.question || ''}`.toLowerCase();
  if (!combined.trim()) return null;

  // Exclude unrelated arithmetic, algebra, and commercial topics
  if (
    /\b(?:age word|simple interest|compound interest|profit|loss|discount|work & time|pipes|cisterns|bodmas|quadratic|fraction|percentage|probability|time,\s*clock,\s*calendar|calendar\s*&\s*money|leap year|squares,\s*cubes\s*&\s*roots|square root|cube root|perfect square|perfect cube|square matrix|matrices|determinants|arithmetic\s*&\s*geometric\s*progressions|logarithm|polynomial|factoring|linear equation|inequalit|complex number|permutation|combination|binomial|calculus|derivative|integral|differential equation|data handling|bar graph|pie chart)\b/i.test(
      `${solution.topic || ''} ${solution.question || ''}`,
    )
  ) {
    return null;
  }

  const rules: Array<{ type: GeometryFigureType; pattern: RegExp; caption: string }> = [
    { type: 'square-pyramid', pattern: /\b(?:square pyramid|pyramid)\b/i, caption: 'Square pyramid' },
    { type: 'triangular-prism', pattern: /\b(?:triangular prism)\b/i, caption: 'Triangular prism' },
    { type: 'hemisphere', pattern: /\bhemisphere\b/i, caption: 'Hemisphere' },
    { type: 'sphere', pattern: /\bsphere\b/i, caption: 'Sphere' },
    { type: 'cylinder', pattern: /\bcylinder\b/i, caption: 'Cylinder' },
    { type: 'cone', pattern: /\bcone\b/i, caption: 'Right circular cone' },
    { type: 'cuboid', pattern: /\b(?:cuboid|rectangular prism|rectangular box|\bbox\b)\b/i, caption: 'Cuboid (rectangular prism)' },
    { type: 'cube', pattern: /\bcube\b(?!\s*(?:root|number|of))/i, caption: 'Cube' },
    { type: 'semicircle', pattern: /\b(?:semicircle|semi-circle|semi circle)\b/i, caption: 'Semicircle' },
    { type: 'sector', pattern: /\b(?:sector|arc length)\b/i, caption: 'Circle sector & arc' },
    { type: 'parallel-transversal', pattern: /\b(?:transversal|parallel lines)\b/i, caption: 'Parallel lines & transversal' },
    { type: 'complementary-angles', pattern: /\bcomplementary\b/i, caption: 'Complementary angles (90°)' },
    { type: 'supplementary-angles', pattern: /\bsupplementary\b/i, caption: 'Supplementary angles (180°)' },
    { type: 'angles-types', pattern: /\b(?:types of angles|acute angle|obtuse angle|reflex angle|straight angle)\b/i, caption: 'Types of angles' },
    {
      type: 'coordinate-plane',
      pattern: /\b(?:coordinate|slope|gradient|midpoint|distance formula|distance practice|between\s*\([^)]+\)|points?\s*\([^)]+\))\b|\(\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*\)\s*and\s*\(\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*\)/i,
      caption: 'Coordinate plane & slope',
    },
    { type: 'right-triangle', pattern: /\b(?:pythagor\w*|hypotenuse|trigonometr\w*|soh-?cah-?toa|sin[²\s(]|cos[²\s(]|tan[²\s(]|right[- ]angled? triangle|right triangle|adjacent side|opposite side)/i, caption: 'Right-angled triangle' },
    { type: 'equilateral-triangle', pattern: /\bequilateral\b/i, caption: 'Equilateral triangle' },
    { type: 'isosceles-triangle', pattern: /\bisosceles\b/i, caption: 'Isosceles triangle' },
    { type: 'trapezoid', pattern: /\b(?:trapezoid|trapezium)\b/i, caption: 'Trapezoid (trapezium)' },
    { type: 'parallelogram', pattern: /\bparallelogram\b/i, caption: 'Parallelogram' },
    { type: 'rhombus', pattern: /\brhombus\b/i, caption: 'Rhombus' },
    { type: 'pentagon', pattern: /\bpentagon\b/i, caption: 'Regular pentagon' },
    { type: 'hexagon', pattern: /\bhexagon\b/i, caption: 'Regular hexagon' },
    { type: 'circle', pattern: /\b(?:circle|circumference)\b/i, caption: 'Circle' },
    { type: 'rectangle', pattern: /\brectangle\b/i, caption: 'Rectangle' },
    { type: 'square', pattern: /\bsquare\b(?!\s*(?:root|pyramid|number|matrix|of|units?))/i, caption: 'Square' },
    { type: 'clock-angle', pattern: /\b(?:angle.*clock|clock.*angle|o['’]?clock|minute hand|hour hand)\b/i, caption: 'Clock hands & angle' },
    { type: 'compass-rose', pattern: /\b(?:compass|north[- ]?east|north[- ]?west|south[- ]?east|south[- ]?west|clockwise|anticlockwise)\b/i, caption: '8-direction compass turn' },
    { type: 'spoked-wheel', pattern: /\b(?:spokes?|bicycle wheel)\b/i, caption: 'Wheel spokes & equal sectors' },
    { type: 'ruler-segment', pattern: /\b(?:ruler|midpoint|cut off|equal parts.*segment|construct.*line segment|draw.*line segment)\b/i, caption: 'Line segment on ruler scale' },
    { type: 'points-on-line', pattern: /\b(?:collinear|points on a line|segments.*points)\b/i, caption: 'Points on a straight line' },
    { type: 'rays-vertex', pattern: /\b(?:rays.*vertex|angles formed by.*rays)\b/i, caption: 'Rays sharing a common vertex' },
    { type: 'point-line-ray', pattern: /\b(?:endpoint|line segment|ray\s+[a-z]{2}|oblique line|vertical line|horizontal line|point,\s*line)\b/i, caption: 'Point, line, ray & segment' },
    { type: 'angle-measure', pattern: /\b(?:reflex angle|complete angle|zero angle|straight angle|protractor)\b/i, caption: 'Angle measure & classification' },
    { type: 'triangle', pattern: /\btriangle\b/i, caption: 'Triangle' },
  ];

  for (const rule of rules) {
    if (rule.pattern.test(combined)) {
      return {
        type: rule.type,
        caption: rule.caption,
        labels: extractLabels(rule.type, `${solution.topic || ''} ${solution.question || ''}`),
      };
    }
  }

  return null;
}
