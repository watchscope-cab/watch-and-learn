import type { MathSolution } from '../types/math';

function fmt(n: number): string {
  if (Math.abs(n) < 1e-9) return '0';
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toFixed(4)));
}

function formatMixedAngle(deg: number): string {
  if (Math.abs(deg - Math.round(deg)) < 1e-9) return `${Math.round(deg)}°`;
  const whole = Math.floor(deg);
  const frac = deg - whole;
  if (Math.abs(frac - 0.5) < 1e-6) return whole > 0 ? `${whole}½° (${fmt(deg)}°)` : `½° (0.5°)`;
  if (Math.abs(frac - 0.25) < 1e-6) return whole > 0 ? `${whole}¼° (${fmt(deg)}°)` : `¼° (0.25°)`;
  if (Math.abs(frac - 0.75) < 1e-6) return whole > 0 ? `${whole}¾° (${fmt(deg)}°)` : `¾° (0.75°)`;
  return `${fmt(deg)}°`;
}

export function classifyAngleDegree(deg: number): {
  name: string;
  rangeNote: string;
} {
  if (deg === 0) return { name: 'Zero Angle', rangeNote: 'Measures exactly 0° (both rays coincide)' };
  if (deg > 0 && deg < 90) return { name: 'Acute Angle', rangeNote: '0° < angle < 90° (smaller than a right angle)' };
  if (deg === 90) return { name: 'Right Angle', rangeNote: 'Measures exactly 90° (quarter turn / L-corner)' };
  if (deg > 90 && deg < 180) return { name: 'Obtuse Angle', rangeNote: '90° < angle < 180° (between right and straight)' };
  if (deg === 180) return { name: 'Straight Angle', rangeNote: 'Measures exactly 180° (forms a straight line)' };
  if (deg > 180 && deg < 360) return { name: 'Reflex Angle', rangeNote: '180° < angle < 360° (more than a straight line)' };
  if (deg === 360) return { name: 'Complete Angle', rangeNote: 'Measures exactly 360° (one full revolution)' };
  return { name: 'Angle (> 360°)', rangeNote: 'Exceeds one full 360° turn' };
}

const COMPASS_MAP: Array<{ key: string; deg: number; pattern: RegExp }> = [
  { key: 'NE', deg: 45, pattern: /^(?:north[- ]?east|ne)$/i },
  { key: 'SE', deg: 135, pattern: /^(?:south[- ]?east|se)$/i },
  { key: 'SW', deg: 225, pattern: /^(?:south[- ]?west|sw)$/i },
  { key: 'NW', deg: 315, pattern: /^(?:north[- ]?west|nw)$/i },
  { key: 'N', deg: 0, pattern: /^(?:north|n)$/i },
  { key: 'E', deg: 90, pattern: /^(?:east|e)$/i },
  { key: 'S', deg: 180, pattern: /^(?:south|s)$/i },
  { key: 'W', deg: 270, pattern: /^(?:west|w)$/i },
];

function parseCompassDir(raw: string): { key: string; deg: number } | null {
  const clean = raw.trim().replace(/\.$/, '');
  for (const item of COMPASS_MAP) {
    if (item.pattern.test(clean)) return { key: item.key, deg: item.deg };
  }
  return null;
}

function solveClockProblems(q: string): MathSolution | null {
  // Complete-angle / overlap count in a day
  if (/clock|hands/i.test(q) && /how many times/i.test(q) && /complete|coincide|overlap|360/i.test(q)) {
    const is12h = /12\s*hours?|twelve\s*hours?/i.test(q) && !/day|24/i.test(q);
    const ans = is12h ? '11 times in 12 hours' : '22 times in a day (24 hours)';
    return {
      topic: 'Clock Angles — Complete Angle Overlap',
      question: q,
      diagram: {
        type: 'clock-angle',
        caption: 'Hands coincide at 12:00 (0° / 360°)',
        labels: { hour: '12', minute: '0', angle: '360°', time: '12:00' },
      },
      steps: [
        { lhs: '12-hour cycle', op: ':', rhs: 'Hands coincide 11 times', note: 'Overlap near 12 o’clock is shared between cycles' },
        { lhs: '24-hour day', op: '=', rhs: '2 × 11 = 22 times', note: 'Two 12-hour cycles in one full day' },
        { lhs: 'Answer', op: '=', rhs: ans, note: 'Final overlap count' },
      ],
      answer: ans,
    };
  }

  // Minute divisions on clockface
  if (/clock/i.test(q) && /minute divisions/i.test(q)) {
    return {
      topic: 'Clock Geometry — Minute Divisions',
      question: q,
      diagram: {
        type: 'clock-angle',
        caption: '12 hours × 5 subdivisions = 60 minute divisions',
        labels: { hour: '12', minute: '15', angle: '90°', time: '60 divisions' },
      },
      steps: [
        { lhs: 'Hour intervals', op: '=', rhs: '12', note: 'Numerals 1 to 12 around the dial' },
        { lhs: 'Small divisions', op: '=', rhs: '5 per hour interval', note: '5 minutes between consecutive numerals' },
        { lhs: 'Total', op: '=', rhs: '12 × 5 = 60 divisions', note: 'Each division equals 6° (360° ÷ 60)' },
      ],
      answer: '60 minute divisions',
    };
  }

  // Divisions / minutes from 12 to 1
  if (/clock|division/i.test(q) && /12\s+to\s+1/i.test(q) && /how many minutes|divisions/i.test(q)) {
    return {
      topic: 'Clock Geometry — Divisions 12 to 1',
      question: q,
      diagram: {
        type: 'clock-angle',
        caption: '12 to 1 is 1/12 of a full clock = 5 min = 30°',
        labels: { hour: '1', minute: '0', angle: '30°', time: '5 minutes' },
      },
      steps: [
        { lhs: 'Full circle', op: '=', rhs: '60 minutes (360°)', note: 'One complete rotation' },
        { lhs: '12 to 1', op: '=', rhs: '60 ÷ 12 = 5 minutes', note: '5 small divisions = 30°' },
      ],
      answer: '5 minutes (5 divisions)',
    };
  }

  // Minute hand turn in N minutes (or 12 to 1)
  if (/minute hand/i.test(q) && /angle|measure|turn|moved/i.test(q)) {
    if (/12\s+to\s+1/i.test(q)) {
      return {
        topic: 'Clock Angles — Minute Hand Rotation',
        question: q,
        diagram: {
          type: 'clock-angle',
          caption: '12 to 1 = 1/12 of 360° = 30°',
          labels: { hour: '1', minute: '0', angle: '30°', time: '12 → 1' },
        },
        steps: [
          { lhs: 'Full rotation', op: '=', rhs: '360°', note: 'Complete circle around the clock' },
          { lhs: 'Fraction', op: '=', rhs: '1/12 of full turn', note: '12 equal hour spaces' },
          { lhs: 'Angle', op: '=', rhs: '360° ÷ 12 = 30°', note: 'Angle turned from 12 to 1' },
        ],
        answer: '30°',
      };
    }
    const minMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:minute|min)s?/i);
    if (minMatch) {
      const m = Number(minMatch[1]);
      const angle = m * 6;
      const ans = `${fmt(angle)}°`;
      return {
        topic: 'Clock Angles — Minute Hand Rotation',
        question: q,
        diagram: {
          type: 'clock-angle',
          caption: `Minute hand turns 6° per minute`,
          labels: { hour: '12', minute: String(Math.round(m) % 60), angle: ans, time: `${fmt(m)} min` },
        },
        steps: [
          { lhs: 'Speed', op: '=', rhs: '360° ÷ 60 = 6°/min', note: 'Minute hand moves 6° every minute' },
          { lhs: 'Angle', op: '=', rhs: `${fmt(m)} × 6° = ${ans}`, note: 'Multiply minutes by 6°' },
        ],
        answer: ans,
      };
    }
  }

  // Hour hand turn in H hours or M minutes
  if (/hour hand/i.test(q) && /angle|turn|measure|moved/i.test(q)) {
    const hrM = q.match(/(\d+(?:\.\d+)?)\s*(?:hour|hr)s?/i);
    const minM = q.match(/(\d+(?:\.\d+)?)\s*(?:minute|min)s?/i);
    if (hrM || minM) {
      const hrs = hrM ? Number(hrM[1]) : 0;
      const mins = minM ? Number(minM[1]) : 0;
      const angle = hrs * 30 + mins * 0.5;
      const ans = `${fmt(angle)}°`;
      const steps = [
        { lhs: 'Rate', op: '=', rhs: '360° ÷ 12 = 30° per hour (0.5°/min)', note: 'Hour hand speed on a 12-hour clock' },
      ];
      if (hrs > 0 && mins === 0) {
        steps.push({ lhs: 'Angle', op: '=', rhs: `${fmt(hrs)} × 30° = ${ans}`, note: 'Multiply hours by 30°' });
      } else if (hrs === 0 && mins > 0) {
        steps.push({ lhs: 'Fraction', op: '=', rhs: `${fmt(mins)} / 60 hour × 30° = ${ans}`, note: 'Convert minutes to fraction of an hour' });
      } else {
        steps.push({ lhs: 'Angle', op: '=', rhs: `${fmt(hrs)} × 30° + ${fmt(mins)} × 0.5° = ${ans}`, note: 'Sum hour and minute contributions' });
      }
      return {
        topic: 'Clock Angles — Hour Hand Rotation',
        question: q,
        diagram: {
          type: 'clock-angle',
          caption: 'Hour hand rotates 30° per hour (0.5° per minute)',
          labels: { hour: String(hrs || Math.floor(mins / 60)), minute: String(mins % 60), angle: ans, time: `${hrs ? `${hrs}h ` : ''}${mins ? `${mins}m` : ''}`.trim() },
        },
        steps,
        answer: ans,
      };
    }
  }

  // Angle between hour and minute hands at a specific time (e.g., 9 o'clock, 2:35, 20 min past 5, 4:30)
  const pastM = q.match(/(\d+)\s*(?:minutes?|mins?)\s+past\s+(\d{1,2})/i);
  const hhmmM = !pastM ? q.match(/\b(\d{1,2}):(\d{2})\b/) : null;
  const oclockM = !pastM && !hhmmM ? q.match(/\b(\d{1,2})\s*o['’]?clock\b/i) : null;
  if ((pastM || hhmmM || oclockM) && /clock|angle|hand|o['’]?clock|past/i.test(q)) {
    const H = pastM ? Number(pastM[2]) : hhmmM ? Number(hhmmM[1]) : Number(oclockM![1]);
    const M = pastM ? Number(pastM[1]) : hhmmM ? Number(hhmmM[2]) : 0;
    if (H >= 0 && H <= 24 && M >= 0 && M < 60) {
      const h12 = H % 12;
      const hourAngle = h12 * 30 + M * 0.5;
      const minAngle = M * 6;
      const rawDiff = Math.abs(hourAngle - minAngle);
      const minor = Math.min(rawDiff, 360 - rawDiff);
      const major = 360 - minor;
      const timeStr = `${H}:${String(M).padStart(2, '0')}`;
      const displayMinor = minor === 0 ? 360 : minor;
      const cls = classifyAngleDegree(displayMinor);
      const askBoth = /two angles|both angles|major|reflex/i.test(q);
      const ans =
        minor === 0
          ? '360° (Complete Angle)'
          : askBoth
            ? `${fmt(minor)}° (${cls.name}) & ${fmt(major)}° (Reflex)`
            : `${fmt(minor)}° (${cls.name})`;
      return {
        topic: 'Clock Angles — Hands of a Clock',
        question: q,
        diagram: {
          type: 'clock-angle',
          caption: `Clock hands at ${timeStr} → ${fmt(displayMinor)}° (${cls.name})`,
          labels: {
            hour: String(h12),
            minute: String(M),
            angle: `${fmt(displayMinor)}°`,
            time: timeStr,
          },
        },
        steps: [
          { lhs: 'Hour hand', op: '=', rhs: `(${h12} × 30°) + (${M} × 0.5°) = ${fmt(hourAngle)}°`, note: 'Hour hand moves 30°/hr + 0.5°/min' },
          { lhs: 'Minute hand', op: '=', rhs: `${M} × 6° = ${fmt(minAngle)}°`, note: 'Minute hand moves 6°/min' },
          { lhs: 'Minor angle', op: '=', rhs: `|${fmt(hourAngle)}° - ${fmt(minAngle)}°| = ${fmt(minor)}°`, note: minor === 0 ? 'Hands overlap after a full 360° turn' : `Smaller angle ≤ 180° (${cls.name})` },
          ...(minor > 0
            ? [{ lhs: 'Major (reflex)', op: '=', rhs: `360° - ${fmt(minor)}° = ${fmt(major)}°`, note: 'Larger angle going the other way around' }]
            : []),
          { lhs: 'Answer', op: '=', rhs: ans, note: cls.rangeNote },
        ],
        answer: ans,
      };
    }
  }

  return null;
}

function solveCompassTurn(q: string): MathSolution | null {
  if (!/north|south|east|west|\b(?:NE|NW|SE|SW|N|E|S|W)\b/i.test(q)) return null;
  if (!/turn|angle|degree|clockwise|anticlockwise|counter|from\s+/i.test(q)) return null;

  const dirMatch = q.match(
    /\bfrom\s+(north[- ]?east|north[- ]?west|south[- ]?east|south[- ]?west|north|south|east|west|NE|NW|SE|SW|N|E|S|W)\s+(?:to|towards|sails|faces|turns?\s+to)\s+(north[- ]?east|north[- ]?west|south[- ]?east|south[- ]?west|north|south|east|west|NE|NW|SE|SW|N|E|S|W)\b/i,
  ) || q.match(
    /\b(north[- ]?east|north[- ]?west|south[- ]?east|south[- ]?west|north|south|east|west|NE|NW|SE|SW)\b.*?(?:to|sails|later|faces|turns?)\s+(?:to\s+)?\b(north[- ]?east|north[- ]?west|south[- ]?east|south[- ]?west|north|south|east|west|NE|NW|SE|SW)\b/i,
  );
  if (!dirMatch) return null;

  const from = parseCompassDir(dirMatch[1]);
  const to = parseCompassDir(dirMatch[2]);
  if (!from || !to) return null;

  const isCCW = /anticlockwise|anti-clockwise|counter[- ]?clockwise/i.test(q);
  const delta = isCCW
    ? ((from.deg - to.deg) % 360 + 360) % 360 || 360
    : ((to.deg - from.deg) % 360 + 360) % 360 || 360;
  const steps45 = delta / 45;
  const cls = classifyAngleDegree(delta);
  const ans = `${fmt(delta)}°`;

  return {
    topic: 'Compass Directions & Turn Angle',
    question: q,
    diagram: {
      type: 'compass-rose',
      caption: `Turn from ${from.key} to ${to.key} (${isCCW ? 'Anticlockwise' : 'Clockwise'})`,
      labels: { from: from.key, to: to.key, dir: isCCW ? 'CCW' : 'CW', angle: ans },
    },
    steps: [
      { lhs: 'Compass step', op: '=', rhs: '360° ÷ 8 = 45° per step', note: '8 equal directions around a compass' },
      { lhs: 'Steps turned', op: '=', rhs: `${fmt(steps45)} steps (${isCCW ? 'anticlockwise' : 'clockwise'})`, note: `From ${from.key} (${from.deg}°) to ${to.key} (${to.deg}°)` },
      { lhs: 'Turn angle', op: '=', rhs: `${fmt(steps45)} × 45° = ${ans}`, note: cls.name },
    ],
    answer: ans,
  };
}

function solveCountingSegmentsOrAngles(q: string): MathSolution | null {
  // Line segments from n collinear points
  if (/line segments?/i.test(q) && /points?/i.test(q) && /number of|how many|count|formed/i.test(q)) {
    const numM = q.match(/(\d+)\s+points?/i);
    const listM = q.match(/points?\s*[:(]?\s*([A-Z](?:\s*,\s*(?:and\s+)?[A-Z])+)/i);
    const names = listM ? listM[1].match(/[A-Z]/g) || [] : [];
    const n = numM ? Number(numM[1]) : names.length;
    if (n >= 2 && n <= 30) {
      const total = (n * (n - 1)) / 2;
      const useNames = names.length === n ? names : Array.from({ length: Math.min(n, 8) }, (_, i) => String.fromCharCode(65 + i));
      const pairs: string[] = [];
      if (n <= 6) {
        for (let i = 0; i < useNames.length; i++) {
          for (let j = i + 1; j < useNames.length; j++) pairs.push(`${useNames[i]}${useNames[j]}`);
        }
      }
      const ans = `${total} line segments`;
      return {
        topic: 'Geometry — Counting Line Segments',
        question: q,
        diagram: {
          type: 'points-on-line',
          caption: `${n} points on a line form ${total} line segments`,
          labels: {
            count: String(Math.min(n, 8)),
            names: useNames.join(','),
            total: ans,
          },
        },
        steps: [
          { lhs: 'Given', op: ':', rhs: `n = ${n} collinear points`, note: 'Every pair of points determines 1 unique segment' },
          { lhs: 'Formula', op: '=', rhs: 'n(n - 1) / 2', note: 'Combination formula C(n, 2)' },
          { lhs: 'Substitute', op: '=', rhs: `(${n} × ${n - 1}) / 2 = ${n * (n - 1)} / 2 = ${total}`, note: 'Compute total distinct segments' },
          ...(pairs.length > 0 ? [{ lhs: 'Segments', op: ':', rhs: pairs.join(', '), note: 'All unique line segments' }] : []),
        ],
        answer: ans,
      };
    }
  }

  // Angles formed by k rays meeting at one vertex
  if (/angles?/i.test(q) && /rays?/i.test(q) && /number of|how many|formed|name/i.test(q)) {
    const numM = q.match(/(\d+)\s+rays?/i);
    const raysListM = q.match(/rays?\s+([A-Z]{2}(?:\s*,\s*(?:and\s+)?[A-Z]{2})+)/i);
    const rayTokens = raysListM ? raysListM[1].match(/[A-Z]{2}/g) || [] : [];
    const k = numM ? Number(numM[1]) : rayTokens.length;
    if (k >= 2 && k <= 20) {
      const total = (k * (k - 1)) / 2;
      const vertexM = q.match(/vertex\s+([A-Z])\b/i);
      const vertex = vertexM ? vertexM[1].toUpperCase() : rayTokens[0]?.[0] || 'O';
      const tips =
        rayTokens.length === k
          ? rayTokens.map((t) => (t[0] === vertex ? t[1] : t[0]))
          : Array.from({ length: Math.min(k, 7) }, (_, i) => String.fromCharCode(66 + i));
      const ans = `${total} angles`;
      return {
        topic: 'Geometry — Counting Angles from Rays',
        question: q,
        diagram: {
          type: 'rays-vertex',
          caption: `${k} rays from vertex ${vertex} form ${total} angles`,
          labels: {
            count: String(Math.min(k, 7)),
            vertex,
            names: tips.join(','),
            total: ans,
          },
        },
        steps: [
          { lhs: 'Given', op: ':', rhs: `k = ${k} rays meeting at vertex ${vertex}`, note: 'Any 2 rays form 1 angle at the vertex' },
          { lhs: 'Formula', op: '=', rhs: 'k(k - 1) / 2', note: 'Combination formula C(k, 2)' },
          { lhs: 'Substitute', op: '=', rhs: `(${k} × ${k - 1}) / 2 = ${k * (k - 1)} / 2 = ${total}`, note: 'Total distinct angles formed' },
        ],
        answer: ans,
      };
    }
  }

  return null;
}

function solveSpokedWheelOrEqualCircle(q: string): MathSolution | null {
  const spokeM = q.match(/(\d+)\s+(?:spokes?|equal parts?|equal sectors?|divisions?)/i);
  if (spokeM && /wheel|circle|angle|spoke|consecutive/i.test(q)) {
    const n = Number(spokeM[1]);
    if (n >= 2 && n <= 360) {
      const deg = 360 / n;
      const ans = formatMixedAngle(deg);
      return {
        topic: 'Circle Geometry — Equal Divisions & Spokes',
        question: q,
        diagram: {
          type: 'spoked-wheel',
          caption: `Circle divided into ${n} equal parts (${ans} each)`,
          labels: { spokes: String(n), angle: deg % 1 === 0 ? `${deg}°` : `${fmt(deg)}°` },
        },
        steps: [
          { lhs: 'Full circle', op: '=', rhs: '360°', note: 'Complete angle around the center' },
          { lhs: 'Angle each', op: '=', rhs: `360° / ${n} = ${ans}`, note: 'Divide 360° equally by number of parts' },
        ],
        answer: ans,
      };
    }
  }
  return null;
}

function parseLengthCm(numStr: string, unitStr?: string, mmExtraStr?: string): number {
  const val = Number(numStr);
  if (!Number.isFinite(val)) return NaN;
  const u = (unitStr || 'cm').toLowerCase();
  if (u === 'mm') return val / 10;
  if (mmExtraStr) return val + Number(mmExtraStr) / 10;
  return val;
}

function solveRulerSegment(q: string): MathSolution | null {
  if (!/line segment|segment|mid(?:dle)?[- ]?point|cut off|equal parts|ruler/i.test(q)) return null;

  // 1. Cut off AC from AB
  const cutM = q.match(
    /\bsegment\s+([A-Z]{2})\s*(?:=|of\s+length|length\s+of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|mm).*?cut\s*off.*?\b([A-Z]{2})\s*(?:=|of\s+length|length\s+of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|mm)/i,
  ) || q.match(
    /\b([A-Z]{2})\s*=\s*(\d+(?:\.\d+)?)\s*(cm|mm).*?cut\s*off.*?\b([A-Z]{2})\s*(?:=|of\s+length|length\s+of)?\s*(\d+(?:\.\d+)?)\s*(cm|mm)/i,
  );
  if (cutM) {
    const segName = cutM[1].toUpperCase();
    const total = parseLengthCm(cutM[2], cutM[3]);
    const cutName = cutM[4].toUpperCase();
    const cutLen = parseLengthCm(cutM[5], cutM[6]);
    if (total > cutLen && cutLen > 0) {
      const rem = Number((total - cutLen).toFixed(4));
      const cutChar = cutName[1] || 'C';
      const remName = `${cutChar}${segName[1] || 'B'}`;
      const ans = `${remName} = ${fmt(rem)} cm`;
      return {
        topic: 'Geometry — Line Segment Cut-off',
        question: q,
        diagram: {
          type: 'ruler-segment',
          caption: `${segName} = ${fmt(total)} cm, cut off ${cutName} = ${fmt(cutLen)} cm → ${ans}`,
          labels: { total: fmt(total), name: segName, mark: fmt(cutLen), markLabel: cutChar, title: `${segName} = ${fmt(total)} cm` },
        },
        steps: [
          { lhs: 'Given', op: ':', rhs: `${segName} = ${fmt(total)} cm, ${cutName} = ${fmt(cutLen)} cm`, note: 'Start by drawing total segment with ruler' },
          { lhs: remName, op: '=', rhs: `${segName} - ${cutName} = ${fmt(total)} - ${fmt(cutLen)}`, note: 'Subtract the cut-off length' },
          { lhs: remName, op: '=', rhs: `${fmt(rem)} cm`, note: 'Verify remaining length on ruler' },
        ],
        answer: ans,
      };
    }
  }

  // 2. Midpoint of segment
  const midM = q.match(
    /\bsegment\s+([A-Z]{2})\s*(?:=|of\s+length|length\s+of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|mm).*?mid(?:dle)?[- ]?point/i,
  ) || q.match(
    /\b([A-Z]{2})\s*=\s*(\d+(?:\.\d+)?)\s*(cm|mm).*?mid(?:dle)?[- ]?point/i,
  );
  if (midM) {
    const segName = midM[1].toUpperCase();
    const total = parseLengthCm(midM[2], midM[3]);
    const labelM = q.match(/label\s+(?:it\s+)?([A-Z])\b/i);
    const midChar = labelM ? labelM[1].toUpperCase() : 'O';
    if (total > 0) {
      const half = Number((total / 2).toFixed(4));
      const ans = `${fmt(half)} cm (${segName[0]}${midChar} = ${midChar}${segName[1]} = ${fmt(half)} cm)`;
      return {
        topic: 'Geometry — Midpoint of Line Segment',
        question: q,
        diagram: {
          type: 'ruler-segment',
          caption: `Midpoint ${midChar} divides ${segName} = ${fmt(total)} cm into two equal ${fmt(half)} cm halves`,
          labels: { total: fmt(total), name: segName, mark: fmt(half), markLabel: midChar, title: `${segName} = ${fmt(total)} cm` },
        },
        steps: [
          { lhs: 'Total length', op: '=', rhs: `${segName} = ${fmt(total)} cm`, note: 'Draw segment using ruler from 0 cm mark' },
          { lhs: 'Midpoint', op: '=', rhs: `${fmt(total)} / 2 = ${fmt(half)} cm`, note: `Half of total length gives position of ${midChar}` },
          { lhs: 'Check', op: ':', rhs: `${segName[0]}${midChar} = ${midChar}${segName[1]} = ${fmt(half)} cm`, note: 'Both halves are equal' },
        ],
        answer: ans,
      };
    }
  }

  // 3. Divide segment into equal parts
  const divM = q.match(
    /\bsegment\s+([A-Z]{2})\s*(?:=|of\s+length|length\s+of|is)?\s*(\d+(?:\.\d+)?)\s*(cm|mm).*?(\d+|three|four|two|five|six)\s+equal\s+parts/i,
  ) || q.match(
    /\b([A-Z]{2})\s*=\s*(\d+(?:\.\d+)?)\s*(cm|mm).*?(\d+|three|four|two|five|six)\s+equal\s+parts/i,
  );
  if (divM) {
    const wordNum: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6 };
    const segName = divM[1].toUpperCase();
    const total = parseLengthCm(divM[2], divM[3]);
    const parts = wordNum[divM[4].toLowerCase()] || Number(divM[4]);
    if (total > 0 && parts >= 2 && parts <= 10) {
      const partLen = Number((total / parts).toFixed(4));
      const positions = Array.from({ length: parts - 1 }, (_, i) => `${fmt(partLen * (i + 1))} cm`);
      const ans = `${fmt(partLen)} cm each (marks at ${positions.join(', ')})`;
      return {
        topic: 'Geometry — Equal Division of Segment',
        question: q,
        diagram: {
          type: 'ruler-segment',
          caption: `${segName} = ${fmt(total)} cm divided into ${parts} equal parts of ${fmt(partLen)} cm`,
          labels: { total: fmt(total), name: segName, parts: String(parts), title: `${segName} = ${fmt(total)} cm` },
        },
        steps: [
          { lhs: 'Given', op: ':', rhs: `${segName} = ${fmt(total)} cm, ${parts} equal parts`, note: 'Draw line segment accurately from 0 cm' },
          { lhs: 'Length of 1 part', op: '=', rhs: `${fmt(total)} / ${parts} = ${fmt(partLen)} cm`, note: 'Divide total length by number of parts' },
          { lhs: 'Division marks', op: ':', rhs: positions.join(', '), note: `Measure cumulative multiples from ${segName[0]}` },
        ],
        answer: ans,
      };
    }
  }

  // 4. Construct / measure a line segment (supports "6 cm 7 mm" too)
  const segCmMm = q.match(
    /(?:segment\s+)?([A-Z]{2})?\s*(?:=|of\s+length|length\s+of|length)?\s*(\d+(?:\.\d+)?)\s*cm(?:\s*(\d+)\s*mm)?/i,
  );
  if (segCmMm && /construct|draw|measure|length/i.test(q)) {
    const segName = (segCmMm[1] || 'AB').toUpperCase();
    const total = parseLengthCm(segCmMm[2], 'cm', segCmMm[3]);
    if (total > 0 && total <= 30) {
      const ans = `${segName} = ${fmt(total)} cm`;
      return {
        topic: 'Geometry — Constructing a Line Segment',
        question: q,
        diagram: {
          type: 'ruler-segment',
          caption: `Constructed segment ${segName} = ${fmt(total)} cm on a ruler`,
          labels: { total: fmt(total), name: segName, title: `${segName} = ${fmt(total)} cm` },
        },
        steps: [
          { lhs: 'Convert', op: ':', rhs: segCmMm[3] ? `${segCmMm[2]} cm + ${segCmMm[3]} mm = ${fmt(total)} cm` : `${fmt(total)} cm (1 cm = 10 mm)`, note: 'Express full length in cm' },
          { lhs: 'Mark start', op: ':', rhs: `Place point ${segName[0]} exactly at the 0 cm mark`, note: 'Do not start from the plastic edge' },
          { lhs: 'Mark end', op: ':', rhs: `Locate ${fmt(total)} cm mark as point ${segName[1]} and join ${segName}`, note: 'Connect with a crisp straight edge' },
        ],
        answer: ans,
      };
    }
  }

  return null;
}

function solveAngleSumPossibility(q: string): MathSolution | null {
  if (!/two\s+(acute|obtuse)\s+angles/i.test(q)) return null;
  if (!/sum|add/i.test(q)) return null;
  const isAcute = /two\s+acute/i.test(q);

  if (isAcute) {
    if (/straight/i.test(q)) {
      return {
        topic: 'Angles — Sum of Two Acute Angles',
        question: q,
        diagram: { type: 'angle-measure', caption: 'Straight angle = 180° (unreachable by two angles < 90°)', labels: { deg: '180', kind: 'Two acute < 180°' } },
        steps: [
          { lhs: 'Rule', op: ':', rhs: 'Each acute angle < 90°', note: 'Strict upper bound for acute angles' },
          { lhs: 'Maximum sum', op: '<', rhs: '90° + 90° = 180°', note: 'Sum is always strictly less than 180°' },
        ],
        answer: 'No — not possible (sum is always < 180°)',
      };
    }
    if (/reflex/i.test(q)) {
      return {
        topic: 'Angles — Sum of Two Acute Angles',
        question: q,
        diagram: { type: 'angle-measure', caption: 'Reflex angle > 180° (unreachable by two acute angles)', labels: { deg: '230', kind: 'Reflex > 180°' } },
        steps: [
          { lhs: 'Rule', op: ':', rhs: 'Each acute angle < 90°', note: 'Both angles stay below 90°' },
          { lhs: 'Sum', op: '<', rhs: '180°', note: 'Cannot exceed 180° to become reflex' },
        ],
        answer: 'No — not possible (sum is always < 180°)',
      };
    }
    if (/obtuse/i.test(q)) {
      return {
        topic: 'Angles — Sum of Two Acute Angles',
        question: q,
        diagram: { type: 'angle-measure', caption: 'Example: 60° + 70° = 130° (Obtuse)', labels: { deg: '130', kind: '60° + 70° = 130° (Obtuse)' } },
        steps: [
          { lhs: 'Example', op: ':', rhs: '60° + 70° = 130°', note: 'Both 60° and 70° are acute (< 90°)' },
          { lhs: 'Check', op: ':', rhs: '90° < 130° < 180°', note: 'Sum lies in obtuse range' },
        ],
        answer: 'Yes — possible (e.g., 60° + 70° = 130°)',
      };
    }
    if (/right/i.test(q)) {
      return {
        topic: 'Angles — Sum of Two Acute Angles',
        question: q,
        diagram: { type: 'angle-measure', caption: 'Example: 35° + 55° = 90° (Right)', labels: { deg: '90', kind: '35° + 55° = 90° (Right)' } },
        steps: [
          { lhs: 'Example', op: ':', rhs: '35° + 55° = 90°', note: 'Two complementary acute angles' },
        ],
        answer: 'Yes — possible (e.g., 35° + 55° = 90°)',
      };
    }
    return {
      topic: 'Angles — Sum of Two Acute Angles',
      question: q,
      diagram: { type: 'angle-measure', caption: 'Example: 30° + 40° = 70° (Acute)', labels: { deg: '70', kind: '30° + 40° = 70° (Acute)' } },
      steps: [
        { lhs: 'Acute example', op: ':', rhs: '30° + 40° = 70° (< 90°)', note: 'Can be acute' },
        { lhs: 'Right example', op: ':', rhs: '35° + 55° = 90°', note: 'Can be right' },
        { lhs: 'Obtuse example', op: ':', rhs: '60° + 70° = 130°', note: 'Can be obtuse, but NEVER straight or reflex' },
      ],
      answer: 'Yes for acute, right, or obtuse; No for straight or reflex',
    };
  }

  // Two obtuse angles
  if (/complete|360/i.test(q)) {
    return {
      topic: 'Angles — Sum of Two Obtuse Angles',
      question: q,
      diagram: { type: 'angle-measure', caption: 'Complete angle = 360° (unreachable by two obtuse angles)', labels: { deg: '360', kind: 'Two obtuse < 360°' } },
      steps: [
        { lhs: 'Rule', op: ':', rhs: 'Each obtuse angle < 180°', note: 'Strict upper bound for obtuse angles' },
        { lhs: 'Maximum sum', op: '<', rhs: '180° + 180° = 360°', note: 'Cannot reach a full 360° revolution' },
      ],
      answer: 'No — not possible (sum is always < 360°)',
    };
  }
  return {
    topic: 'Angles — Sum of Two Obtuse Angles',
    question: q,
    diagram: { type: 'angle-measure', caption: 'Example: 120° + 130° = 250° (Reflex)', labels: { deg: '250', kind: '120° + 130° = 250° (Reflex)' } },
    steps: [
      { lhs: 'Example', op: ':', rhs: '120° + 130° = 250°', note: 'Both 120° and 130° are obtuse' },
      { lhs: 'Check', op: ':', rhs: '180° < 250° < 360°', note: 'Always forms a reflex angle, never a complete 360° angle' },
    ],
    answer: 'Yes for reflex (e.g., 120° + 130° = 250°); No for complete (360°)',
  };
}

function solveAngleClassificationOrDraw(q: string): MathSolution | null {
  if (/complement|supplement|triangle|sector|arc/i.test(q)) return null;
  const degM = q.match(/\b(\d+(?:\.\d+)?)\s*°/);
  if (!degM) return null;
  const isBareDeg = /^\d+(?:\.\d+)?\s*°\.?$/.test(q.trim());
  if (
    !isBareDeg &&
    !/angle|type|kind|classif|state|draw|construct|protractor|measure|acute|obtuse|right|straight|reflex|complete|zero/i.test(q)
  ) {
    return null;
  }

  const deg = Number(degM[1]);
  if (deg < 0 || deg > 360) return null;
  const cls = classifyAngleDegree(deg);
  const isDraw = /draw|construct|protractor/i.test(q);
  return {
    topic: isDraw ? `Angle Construction — ${fmt(deg)}°` : `Angle Classification — ${fmt(deg)}°`,
    question: q,
    diagram: {
      type: 'angle-measure',
      caption: `${fmt(deg)}° — ${cls.name}`,
      labels: { deg: fmt(deg), degLabel: `${fmt(deg)}°`, kind: cls.name },
    },
    steps: isDraw
      ? [
          { lhs: 'Base ray', op: ':', rhs: 'Draw a horizontal ray OB using a ruler', note: 'Start with a clean baseline' },
          { lhs: 'Protractor', op: ':', rhs: `Align centre on vertex O and baseline on 0°; mark ${fmt(deg)}°`, note: 'Read the scale starting from 0°' },
          { lhs: 'Join ray', op: ':', rhs: `Draw ray OA through the ${fmt(deg)}° mark`, note: `${cls.name}: ${cls.rangeNote}` },
        ]
      : [
          { lhs: 'Given angle', op: '=', rhs: `${fmt(deg)}°`, note: 'Compare degree measure to 0°, 90°, 180°, and 360°' },
          { lhs: 'Range rule', op: ':', rhs: cls.rangeNote, note: 'Standard angle classification' },
          { lhs: 'Type', op: '=', rhs: cls.name, note: 'Final classification' },
        ],
    answer: isDraw ? `${fmt(deg)}° constructed (${cls.name})` : cls.name,
  };
}

function solveBasicGeometryConcepts(q: string): MathSolution | null {
  // Endpoints count
  if (/how many\s+end\s*points?/i.test(q)) {
    if (/line segment/i.test(q)) {
      return {
        topic: 'Basic Geometry — Endpoints of Line Segment',
        question: q,
        diagram: { type: 'point-line-ray', caption: 'Line segment has 2 fixed endpoints' },
        steps: [
          { lhs: 'Line segment', op: ':', rhs: 'Bounded on both ends by fixed points A and B', note: 'Finite, measurable length' },
          { lhs: 'Endpoints', op: '=', rhs: '2', note: 'Point A and Point B' },
        ],
        answer: '2 endpoints',
      };
    }
    if (/\bray\b/i.test(q)) {
      return {
        topic: 'Basic Geometry — Endpoints of a Ray',
        question: q,
        diagram: { type: 'point-line-ray', caption: 'Ray has 1 fixed endpoint and extends endlessly one way' },
        steps: [
          { lhs: 'Ray', op: ':', rhs: 'Starts at 1 fixed endpoint and goes infinitely in one direction', note: 'Always name endpoint first (→AB)' },
          { lhs: 'Endpoints', op: '=', rhs: '1', note: 'Only the starting point' },
        ],
        answer: '1 endpoint',
      };
    }
    if (/\bline\b/i.test(q)) {
      return {
        topic: 'Basic Geometry — Endpoints of a Line',
        question: q,
        diagram: { type: 'point-line-ray', caption: 'Line extends endlessly both ways — 0 endpoints' },
        steps: [
          { lhs: 'Line', op: ':', rhs: 'Extends infinitely in both opposite directions (↔)', note: 'Infinite length' },
          { lhs: 'Endpoints', op: '=', rhs: '0', note: 'No starting or ending point' },
        ],
        answer: '0 endpoints',
      };
    }
  }

  // Which can be measured?
  if (/which.*(?:can be|is).*measur/i.test(q) && /line|ray|point|segment/i.test(q)) {
    return {
      topic: 'Basic Geometry — Measuring Geometric Figures',
      question: q,
      diagram: { type: 'point-line-ray', caption: 'Only a line segment has a fixed, measurable length' },
      steps: [
        { lhs: 'Point', op: ':', rhs: 'Zero size / zero length', note: 'Cannot be measured' },
        { lhs: 'Line & Ray', op: ':', rhs: 'Infinite length', note: 'Cannot be measured with a ruler' },
        { lhs: 'Line segment', op: ':', rhs: 'Two fixed endpoints → finite length', note: 'Can be measured accurately with a ruler' },
      ],
      answer: 'Line segment',
    };
  }

  // Why is ray AB different from ray BA?
  if (/ray\s+([A-Z]{2}).*(?:different|same).*ray\s+([A-Z]{2})/i.test(q)) {
    const m = q.match(/ray\s+([A-Z]{2}).*ray\s+([A-Z]{2})/i)!;
    const r1 = m[1].toUpperCase();
    const r2 = m[2].toUpperCase();
    return {
      topic: 'Basic Geometry — Ray Notation',
      question: q,
      diagram: { type: 'point-line-ray', caption: `Ray →${r1} ≠ Ray →${r2} (different endpoints)` },
      steps: [
        { lhs: `Ray →${r1}`, op: ':', rhs: `Starts at endpoint ${r1[0]} and extends through ${r1[1]}`, note: 'Always list the fixed endpoint FIRST' },
        { lhs: `Ray →${r2}`, op: ':', rhs: `Starts at endpoint ${r2[0]} and extends through ${r2[1]}`, note: 'Opposite starting point and direction' },
        { lhs: 'Conclusion', op: ':', rhs: `Ray →${r1} ≠ Ray →${r2}`, note: 'Whereas Line Segment AB = Line Segment BA' },
      ],
      answer: `No — Ray ${r1} and Ray ${r2} are different (different endpoints & directions)`,
    };
  }

  // Two endpoints shared by two different line segments
  if (/two\s+end\s*points?.*shared.*two.*segments?/i.test(q) || /how many.*(?:lines?|segments?).*(?:through|pass).*(?:two|2)\s+(?:given\s+)?points?/i.test(q)) {
    return {
      topic: 'Basic Geometry — Unique Line Through Two Points',
      question: q,
      diagram: { type: 'points-on-line', caption: 'Exactly ONE line or segment passes through two points A and B', labels: { count: '2', names: 'A,B', total: '1 unique segment AB' } },
      steps: [
        { lhs: 'Incidence fact', op: ':', rhs: 'Through any two distinct points, only ONE straight line can pass', note: 'Fundamental axiom of geometry' },
        { lhs: 'Conclusion', op: ':', rhs: 'Two different line segments cannot share the same two endpoints', note: 'They form the exact same segment' },
      ],
      answer: 'No — only ONE unique line segment joins two given endpoints',
    };
  }

  // Extending arms of an angle
  if (/extend.*arms?.*angle|arms?.*angle.*extend/i.test(q)) {
    return {
      topic: 'Angles — Arm Length vs Measure',
      question: q,
      diagram: { type: 'angle-measure', caption: 'Angle size depends on opening, NOT arm length', labels: { deg: '55', kind: 'Arm length does not change angle' } },
      steps: [
        { lhs: 'Rule', op: ':', rhs: 'An angle measures the amount of turn/opening between its two rays', note: 'Independent of how long the rays are drawn' },
        { lhs: 'Conclusion', op: ':', rhs: 'False — extending the arms does not increase the angle', note: 'Degree measure stays identical' },
      ],
      answer: 'False — angle measure does not change',
    };
  }

  // Parallel lines meet?
  if (/parallel lines?.*meet/i.test(q)) {
    return {
      topic: 'Basic Geometry — Parallel Lines',
      question: q,
      diagram: { type: 'parallel-transversal', caption: 'Parallel lines stay equal distance apart and never meet' },
      steps: [
        { lhs: 'Definition', op: ':', rhs: 'Lines in the same plane with constant perpendicular distance', note: 'Example: railway tracks, opposite table edges' },
        { lhs: 'Conclusion', op: ':', rhs: 'False — parallel lines never meet or intersect', note: 'Even when extended infinitely' },
      ],
      answer: 'False — parallel lines never intersect',
    };
  }

  // Pentagon properties
  if (/pentagon/i.test(q) && /vertic|sides?|angles?/i.test(q)) {
    return {
      topic: 'Polygons — Pentagon Properties',
      question: q,
      diagram: { type: 'pentagon', caption: 'Pentagon ABCDE: 5 vertices, 5 sides, 5 angles' },
      steps: [
        { lhs: 'Vertices (5)', op: ':', rhs: 'A, B, C, D, E', note: 'Corner points where two sides meet' },
        { lhs: 'Sides (5)', op: ':', rhs: 'AB, BC, CD, DE, EA', note: 'Five connecting line segments' },
        { lhs: 'Angles (5)', op: ':', rhs: '∠A, ∠B, ∠C, ∠D, ∠E', note: 'Five interior angles' },
      ],
      answer: '5 vertices, 5 sides, and 5 angles',
    };
  }

  // Cuboid vertices / edges / faces
  if (/cuboid/i.test(q) && /vertic|edges?|faces?|points?|segments?/i.test(q)) {
    return {
      topic: '3D Geometry — Cuboid Structure',
      question: q,
      diagram: { type: 'cuboid', caption: 'Cuboid: 8 vertices, 12 edges, 6 flat faces' },
      steps: [
        { lhs: 'Vertices (points)', op: '=', rhs: '8', note: '4 corners on bottom + 4 on top' },
        { lhs: 'Edges (segments)', op: '=', rhs: '12', note: '4 length + 4 width + 4 height edges' },
        { lhs: 'Faces (planes)', op: '=', rhs: '6', note: 'Front, back, left, right, top, bottom' },
      ],
      answer: '8 vertices, 12 edges, 6 faces',
    };
  }

  // Vertical, Horizontal, Oblique classification
  if (/vertical|horizontal|oblique/i.test(q)) {
    const isVert = /soldier|flagpole|hinged edge|upright|door.*frame|pole|wall|post/i.test(q);
    const isHoriz = /horizon|bottom edge|floor|table top|flat|level|water surface/i.test(q);
    const isOblique = /hand\s*rail|staircase|ladder|sloping|slant|roof|ramp|tilt/i.test(q);
    if (isVert || isHoriz || isOblique) {
      const kind = isOblique ? 'Oblique line' : isVert ? 'Vertical line' : 'Horizontal line';
      const note = isOblique
        ? 'Slanted at an angle — neither vertical nor horizontal'
        : isVert
          ? 'Runs straight up and down (perpendicular to the ground)'
          : 'Runs flat left to right (level with the ground/horizon)';
      return {
        topic: 'Basic Geometry — Line Orientation',
        question: q,
        diagram: { type: 'point-line-ray', caption: `${kind}: ${note}` },
        steps: [
          { lhs: 'Rule', op: ':', rhs: 'Vertical (↕), Horizontal (↔), Oblique (slanted ↗)', note: 'Compare to level ground' },
          { lhs: 'Classification', op: '=', rhs: kind, note },
        ],
        answer: kind,
      };
    }
  }

  // Real-world models of geometric terms
  if (/model(?:led)?|example of/i.test(q) && /point|ray|line segment|plane|parallel/i.test(q)) {
    if (/ruler|pencil|edge of a book/i.test(q)) {
      return {
        topic: 'Basic Geometry — Real-World Models',
        question: q,
        diagram: { type: 'point-line-ray', caption: 'A ruler has two fixed ends → Line segment' },
        steps: [{ lhs: 'Reason', op: ':', rhs: 'Fixed start and fixed end with measurable length', note: 'Best modelled by a line segment' }],
        answer: 'Line segment',
      };
    }
    if (/speck|dust|dot|tip of/i.test(q)) {
      return {
        topic: 'Basic Geometry — Real-World Models',
        question: q,
        diagram: { type: 'point-line-ray', caption: 'A speck of dust represents a Point (exact location)' },
        steps: [{ lhs: 'Reason', op: ':', rhs: 'Shows an exact location with negligible size', note: 'Best modelled by a point' }],
        answer: 'Point',
      };
    }
    if (/laser|torch|sun\s*ray|beam/i.test(q)) {
      return {
        topic: 'Basic Geometry — Real-World Models',
        question: q,
        diagram: { type: 'point-line-ray', caption: 'A laser beam starts at one point and goes one way → Ray' },
        steps: [{ lhs: 'Reason', op: ':', rhs: 'Starts at the source (endpoint) and travels endlessly in one direction', note: 'Best modelled by a ray' }],
        answer: 'Ray',
      };
    }
    if (/floor|wall|ceiling|table surface|blackboard|whiteboard/i.test(q)) {
      return {
        topic: 'Basic Geometry — Real-World Models',
        question: q,
        diagram: { type: 'parallelogram', caption: 'A flat room floor represents a Plane (2D surface)' },
        steps: [{ lhs: 'Reason', op: ':', rhs: 'Flat two-dimensional surface extending smoothly', note: 'Best modelled by a plane' }],
        answer: 'Plane',
      };
    }
    if (/opposite edges|railway|track/i.test(q)) {
      return {
        topic: 'Basic Geometry — Real-World Models',
        question: q,
        diagram: { type: 'parallel-transversal', caption: 'Opposite edges stay equal distance apart → Parallel lines' },
        steps: [{ lhs: 'Reason', op: ':', rhs: 'Straight edges on the same surface that never meet', note: 'Best modelled by a pair of parallel lines' }],
        answer: 'Pair of parallel lines',
      };
    }
  }

  return null;
}

/**
 * Solves Chapter 9 Basic Geometric Figures problems offline (0ms)
 * and attaches crisp labeled SVG diagrams for every single type.
 */
export function solveBasicGeometryLocally(q: string): MathSolution | null {
  return (
    solveClockProblems(q) ||
    solveCompassTurn(q) ||
    solveCountingSegmentsOrAngles(q) ||
    solveSpokedWheelOrEqualCircle(q) ||
    solveRulerSegment(q) ||
    solveAngleSumPossibility(q) ||
    solveAngleClassificationOrDraw(q) ||
    solveBasicGeometryConcepts(q)
  );
}
