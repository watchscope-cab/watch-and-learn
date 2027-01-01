import type { MathSolution, SolutionStep } from '../types/math';
import { solveGeometryProblemLocally } from './localGeometrySolver.ts';

function fmt(n: number): string {
  if (Math.abs(n) < 1e-9) return '0';
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toFixed(4)));
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function simplifyRatio(num: number, den: number): string {
  if (!Number.isInteger(num) || !Number.isInteger(den) || den === 0) {
    return fmt(num / den);
  }
  const g = gcd(num, den);
  const sn = num / g;
  const sd = den / g;
  return sd === 1 ? String(sn) : `${sn}/${sd}`;
}

function normalizeCurrency(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function extractMoneyPrefix(text: string): string {
  if (/\$/.test(text)) return '$';
  if (/€/.test(text)) return '€';
  if (/£/.test(text)) return '£';
  if (/₹|\brs\.?\b|\binr\b/i.test(text)) return '₹';
  if (/\baed\b|\bdhs?\b/i.test(text)) return 'AED ';
  return '';
}

function formatMoney(val: number, text: string): string {
  const prefix = extractMoneyPrefix(text);
  const suffix = !prefix && /\bdollars?\b/i.test(text) ? ' dollars' : !prefix && /\brupees?\b/i.test(text) ? ' rupees' : '';
  return `${prefix}${fmt(val)}${suffix}`;
}

function solveSpeedDistanceTime(q: string): MathSolution | null {
  // Distance & time -> speed
  const speedMatch = q.match(
    /(?:travels?|goes?|drives?|moves?|runs?|cycles?|flies?|walks?)\s+(\d+(?:\.\d+)?)\s*(km|m|miles?|mi)\s+in\s+(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|seconds?|secs?|s)\b/i,
  );
  if (speedMatch && /speed|velocity|fast|rate/i.test(q)) {
    const d = Number(speedMatch[1]);
    const dUnit = speedMatch[2].toLowerCase().startsWith('mi') ? 'miles' : speedMatch[2].toLowerCase();
    const t = Number(speedMatch[3]);
    const rawT = speedMatch[4].toLowerCase();
    if (!Number.isFinite(d) || !Number.isFinite(t) || t <= 0) return null;
    const tUnit = rawT.startsWith('h') ? 'h' : rawT.startsWith('m') ? 'min' : 's';
    const speedUnit = `${dUnit}/${tUnit}`;
    const speed = d / t;
    const ans = `${fmt(speed)} ${speedUnit}`;
    return {
      topic: 'Speed, Distance & Time',
      question: q,
      steps: [
        { lhs: 'Given', op: '', rhs: `Distance = ${fmt(d)} ${dUnit}, Time = ${fmt(t)} ${tUnit}`, note: 'Identify known values' },
        { lhs: 'Speed', op: '=', rhs: 'Distance ÷ Time', note: 'Use the average speed formula' },
        { lhs: 'Speed', op: '=', rhs: `${fmt(d)} ÷ ${fmt(t)}`, note: 'Put in distance and time' },
        { lhs: 'Speed', op: '=', rhs: ans, note: 'Final speed with units' },
      ],
      answer: ans,
    };
  }

  // Speed & time -> distance
  const distMatch = q.match(
    /(?:speed|at)\s+(?:of\s+)?(\d+(?:\.\d+)?)\s*(km\/h|m\/s|mph)\s+for\s+(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|seconds?|secs?|s)\b/i,
  );
  if (distMatch && /distance|far|travel/i.test(q)) {
    const s = Number(distMatch[1]);
    const sUnit = distMatch[2].toLowerCase();
    const t = Number(distMatch[3]);
    const rawT = distMatch[4].toLowerCase();
    const compatible =
      ((sUnit === 'km/h' || sUnit === 'mph') && rawT.startsWith('h')) ||
      (sUnit === 'm/s' && rawT.startsWith('s'));
    if (!compatible || !Number.isFinite(s) || !Number.isFinite(t) || t < 0) return null;
    const dUnit = sUnit === 'km/h' ? 'km' : sUnit === 'mph' ? 'miles' : 'm';
    const dist = s * t;
    const ans = `${fmt(dist)} ${dUnit}`;
    return {
      topic: 'Speed, Distance & Time',
      question: q,
      steps: [
        { lhs: 'Given', op: '', rhs: `Speed = ${fmt(s)} ${sUnit}, Time = ${fmt(t)} ${rawT.startsWith('h') ? 'h' : 's'}`, note: 'Identify known values' },
        { lhs: 'Distance', op: '=', rhs: 'Speed × Time', note: 'Use the distance formula' },
        { lhs: 'Distance', op: '=', rhs: `${fmt(s)} × ${fmt(t)}`, note: 'Put in speed and time' },
        { lhs: 'Distance', op: '=', rhs: ans, note: 'Final distance with units' },
      ],
      answer: ans,
    };
  }

  return null;
}

function solveUnitaryProportion(q: string): MathSolution | null {
  const m = q.match(
    /if\s+(\d+(?:\.\d+)?)\s+([a-z]+)\s+costs?\s+(?:[$€£₹]|rs\.?\s*|aed\s*)?(\d+(?:\.\d+)?)(?:\s*(?:dollars?|rupees?|euros?|pounds?|aed))?[,;\s]+(?:how much|what)\s+(?:do|does|will|would|is the cost of)\s+(\d+(?:\.\d+)?)\s+\2(?:\s+cost)?[.?!]?$/i,
  );
  if (!m) return null;
  const qty1 = Number(m[1]);
  const item = m[2];
  const cost1 = Number(m[3]);
  const qty2 = Number(m[4]);
  if (!qty1 || qty1 <= 0 || !Number.isFinite(cost1) || !Number.isFinite(qty2)) return null;

  const unitCost = cost1 / qty1;
  const totalCost = unitCost * qty2;
  const unitStr = formatMoney(unitCost, q);
  const ans = formatMoney(totalCost, q);
  const singular = item.endsWith('s') && item.length > 2 ? item.slice(0, -1) : item;

  return {
    topic: 'Unitary Method & Proportion',
    question: q,
    steps: [
      { lhs: `Cost of ${fmt(qty1)} ${item}`, op: '=', rhs: formatMoney(cost1, q), note: 'Given total cost' },
      { lhs: `Cost of 1 ${singular}`, op: '=', rhs: `${fmt(cost1)} ÷ ${fmt(qty1)} = ${unitStr}`, note: 'Find cost of one unit' },
      { lhs: `Cost of ${fmt(qty2)} ${item}`, op: '=', rhs: `${fmt(unitCost)} × ${fmt(qty2)}`, note: `Multiply unit cost by ${fmt(qty2)}` },
      { lhs: `Cost of ${fmt(qty2)} ${item}`, op: '=', rhs: ans, note: 'Final total cost' },
    ],
    answer: ans,
  };
}

function solveProfitLossDiscount(q: string): MathSolution | null {
  // Discount on a price
  const discMatch = q.match(
    /(?:discount|off)\s+(?:of\s+)?(\d+(?:\.\d+)?)\s*%\s+(?:on|from)\s+(?:[$€£₹]|rs\.?\s*|aed\s*)?(\d+(?:\.\d+)?)/i,
  );
  if (discMatch && /final|sale|discount|pay|after|price/i.test(q)) {
    const pct = Number(discMatch[1]);
    const price = Number(discMatch[2]);
    if (!Number.isFinite(pct) || !Number.isFinite(price)) return null;
    const discAmt = (pct / 100) * price;
    const salePrice = price - discAmt;
    const ans = formatMoney(salePrice, q);
    return {
      topic: 'Discount & Commercial Math',
      question: q,
      steps: [
        { lhs: 'Original Price', op: '=', rhs: formatMoney(price, q), note: 'Given marked price' },
        { lhs: 'Discount', op: '=', rhs: `${fmt(pct)}/100 × ${fmt(price)}`, note: 'Write discount % as a fraction over 100' },
        { lhs: 'Discount', op: '=', rhs: `(${fmt(pct)} × ${fmt(price)})/100 = ${formatMoney(discAmt, q)}`, note: 'Work out discount amount' },
        { lhs: 'Final Price', op: '=', rhs: `${fmt(price)} − ${fmt(discAmt)}`, note: 'Subtract discount from original price' },
        { lhs: 'Final Price', op: '=', rhs: ans, note: 'Amount to pay after discount' },
      ],
      answer: ans,
    };
  }

  // Bought for CP, sold for SP -> profit or loss %
  const plMatch = q.match(
    /bought\s+(?:.+?\s+)?for\s+(?:[$€£₹]|rs\.?\s*|aed\s*)?(\d+(?:\.\d+)?).*?sold\s+(?:it\s+)?for\s+(?:[$€£₹]|rs\.?\s*|aed\s*)?(\d+(?:\.\d+)?)/i,
  );
  if (plMatch && /profit|loss|gain/i.test(q)) {
    const cp = Number(plMatch[1]);
    const sp = Number(plMatch[2]);
    if (!Number.isFinite(cp) || !Number.isFinite(sp) || cp <= 0) return null;
    const diff = sp - cp;
    const isProfit = diff >= 0;
    const label = isProfit ? 'Profit' : 'Loss';
    const amt = Math.abs(diff);
    const pct = (amt / cp) * 100;
    const wantPct = /percent|%/i.test(q);
    const ans = wantPct ? `${fmt(pct)}% ${label.toLowerCase()}` : formatMoney(amt, q);
    const steps: SolutionStep[] = [
      { lhs: 'Cost Price (CP)', op: '=', rhs: formatMoney(cp, q), note: 'Given buying price' },
      { lhs: 'Selling Price (SP)', op: '=', rhs: formatMoney(sp, q), note: 'Given selling price' },
      {
        lhs: label,
        op: '=',
        rhs: isProfit ? `${fmt(sp)} − ${fmt(cp)} = ${formatMoney(amt, q)}` : `${fmt(cp)} − ${fmt(sp)} = ${formatMoney(amt, q)}`,
        note: isProfit ? 'SP > CP so there is a profit' : 'CP > SP so there is a loss',
      },
    ];
    if (wantPct) {
      steps.push(
        {
          lhs: `${label} %`,
          op: '=',
          rhs: `${label}/CP × 100%`,
          note: `Textbook formula for ${label.toLowerCase()} percentage`,
        },
        {
          lhs: `${label} %`,
          op: '=',
          rhs: `${fmt(amt)}/${fmt(cp)} × 100%`,
          note: 'Put in the values',
        },
        {
          lhs: `${label} %`,
          op: '=',
          rhs: `${fmt(pct)}%`,
          note: `Work out (${fmt(amt)} × 100) ÷ ${fmt(cp)}`,
        },
      );
    }
    return {
      topic: 'Profit & Loss',
      question: q,
      steps,
      answer: ans,
    };
  }

  return null;
}

function solveInterest(q: string): MathSolution | null {
  if (!/simple interest|compound interest/i.test(q)) return null;
  const pMatch = q.match(/(?:principal|sum|deposit(?:ed)?|invest(?:ed)?)(?:\s+of|\s+is|\s*=)?\s*(?:[$€£₹]|rs\.?\s*|aed\s*)?(\d+(?:\.\d+)?)/i);
  const rMatch = q.match(/(\d+(?:\.\d+)?)\s*%/);
  const tMatch = q.match(/(\d+(?:\.\d+)?)\s*years?/i);
  if (!pMatch || !rMatch || !tMatch) return null;

  const p = Number(pMatch[1]);
  const r = Number(rMatch[1]);
  const t = Number(tMatch[1]);
  if (!Number.isFinite(p) || !Number.isFinite(r) || !Number.isFinite(t) || p <= 0 || t < 0) return null;

  if (/compound interest/i.test(q)) {
    const amount = p * Math.pow(1 + r / 100, t);
    const ci = amount - p;
    const ans = formatMoney(ci, q);
    return {
      topic: 'Compound Interest',
      question: q,
      steps: [
        { lhs: 'Given', op: '', rhs: `P = ${formatMoney(p, q)}, R = ${fmt(r)}%, T = ${fmt(t)} years`, note: 'Identify principal, annual rate, and time' },
        { lhs: 'Amount (A)', op: '=', rhs: 'P × (1 + R/100)^T', note: 'Compound amount formula' },
        { lhs: 'A', op: '=', rhs: `${fmt(p)} × (1 + ${fmt(r)}/100)^${fmt(t)}`, note: 'Write rate % as a fraction over 100' },
        { lhs: 'A', op: '=', rhs: `${fmt(p)} × (${fmt(1 + r / 100)})^${fmt(t)} = ${formatMoney(amount, q)}`, note: 'Work out the total amount' },
        { lhs: 'Compound Interest', op: '=', rhs: `${fmt(amount)} − ${fmt(p)} = ${ans}`, note: 'CI = A − P' },
      ],
      answer: ans,
    };
  }

  const top = p * r * t;
  const si = top / 100;
  const ans = formatMoney(si, q);
  return {
    topic: 'Simple Interest',
    question: q,
    steps: [
      { lhs: 'Given', op: '', rhs: `P = ${formatMoney(p, q)}, R = ${fmt(r)}%, T = ${fmt(t)} years`, note: 'Identify principal, rate, and time' },
      { lhs: 'SI', op: '=', rhs: '(P × R × T)/100', note: 'Simple interest formula' },
      { lhs: 'SI', op: '=', rhs: `(${fmt(p)} × ${fmt(r)} × ${fmt(t)})/100`, note: 'Put in the given numbers' },
      { lhs: 'SI', op: '=', rhs: `${fmt(top)}/100`, note: 'Multiply the top numbers' },
      { lhs: 'SI', op: '=', rhs: ans, note: 'Divide by 100 to get simple interest' },
    ],
    answer: ans,
  };
}

function solveGeometryWordProblem(q: string): MathSolution | null {
  return solveGeometryProblemLocally(q);
}

function solveStatisticsWordProblem(q: string): MathSolution | null {
  const m = q.match(/\b(mean|average|median|range)\s+(?:of|for)\s+([\-0-9.,\s]+)\??$/i);
  if (!m) return null;
  const stat = m[1].toLowerCase();
  const nums = m[2]
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isFinite(n));
  if (nums.length < 2) return null;

  if (stat === 'mean' || stat === 'average') {
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = sum / nums.length;
    const ans = fmt(mean);
    return {
      topic: 'Statistics — Mean (Average)',
      question: q,
      steps: [
        { lhs: 'Data', op: '', rhs: nums.map(fmt).join(', '), note: `${nums.length} numbers given` },
        { lhs: 'Sum', op: '=', rhs: `${nums.map(fmt).join(' + ')} = ${fmt(sum)}`, note: 'Add all values together' },
        { lhs: 'Mean', op: '=', rhs: `${fmt(sum)} ÷ ${nums.length}`, note: 'Divide sum by count of values' },
        { lhs: 'Mean', op: '=', rhs: ans, note: 'Final average value' },
      ],
      answer: ans,
    };
  }

  const sorted = [...nums].sort((a, b) => a - b);
  if (stat === 'range') {
    const range = sorted[sorted.length - 1] - sorted[0];
    const ans = fmt(range);
    return {
      topic: 'Statistics — Range',
      question: q,
      steps: [
        { lhs: 'Sorted data', op: '', rhs: sorted.map(fmt).join(', '), note: 'Arrange from smallest to largest' },
        { lhs: 'Range', op: '=', rhs: 'Maximum - Minimum', note: 'Range formula' },
        { lhs: 'Range', op: '=', rhs: `${fmt(sorted[sorted.length - 1])} - ${fmt(sorted[0])}`, note: 'Subtract smallest from largest' },
        { lhs: 'Range', op: '=', rhs: ans, note: 'Final range' },
      ],
      answer: ans,
    };
  }

  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const ans = fmt(median);
  return {
    topic: 'Statistics — Median',
    question: q,
    steps: [
      { lhs: 'Sorted data', op: '', rhs: sorted.map(fmt).join(', '), note: 'Arrange values in ascending order' },
      {
        lhs: 'Median',
        op: '=',
        rhs:
          sorted.length % 2 === 1
            ? fmt(sorted[mid])
            : `(${fmt(sorted[mid - 1])} + ${fmt(sorted[mid])}) ÷ 2`,
        note: sorted.length % 2 === 1 ? 'Pick the middle value' : 'Average the two middle values',
      },
      { lhs: 'Median', op: '=', rhs: ans, note: 'Final median value' },
    ],
    answer: ans,
  };
}

function solveRatioSharing(q: string): MathSolution | null {
  const m = q.match(
    /(?:divide|share|split)\s+(?:[$€£₹]|rs\.?\s*|aed\s*)?(\d+(?:\.\d+)?)\s+(?:in(?:to)?\s+)?the\s+ratio\s+(\d+(?:\.\d+)?(?:\s*:\s*\d+(?:\.\d+)?)+)/i,
  );
  if (!m) return null;
  const total = Number(m[1]);
  const parts = m[2].split(':').map((p) => Number(p.trim())).filter((n) => Number.isFinite(n) && n > 0);
  if (!Number.isFinite(total) || parts.length < 2) return null;

  const partSum = parts.reduce((a, b) => a + b, 0);
  const onePart = total / partSum;
  const shares = parts.map((p) => formatMoney(p * onePart, q));
  const ans = shares.join(' : ');

  return {
    topic: 'Ratio & Proportion',
    question: q,
    steps: [
      { lhs: 'Total parts', op: '=', rhs: `${parts.map(fmt).join(' + ')} = ${fmt(partSum)}`, note: 'Add all ratio parts together' },
      { lhs: '1 part', op: '=', rhs: `${fmt(total)} ÷ ${fmt(partSum)} = ${formatMoney(onePart, q)}`, note: 'Find the value of one share' },
      { lhs: 'Shares', op: '=', rhs: parts.map((p, i) => `${fmt(p)} × ${fmt(onePart)} = ${shares[i]}`).join(', '), note: 'Multiply each ratio term by one part' },
    ],
    answer: ans,
  };
}

function solveSimpleProbability(q: string): MathSolution | null {
  const bagMatch = q.match(
    /(\d+)\s+([a-z]+)\s+(?:and|,)\s+(\d+)\s+([a-z]+)\s+(?:balls?|marbles?|pens?|cards?|apples?|items?).*?probability\s+(?:of\s+)?(?:getting|picking|drawing|choosing)?\s*(?:a\s+|an\s+)?([a-z]+)/i,
  );
  if (!bagMatch) return null;
  const c1 = Number(bagMatch[1]);
  const col1 = bagMatch[2].toLowerCase();
  const c2 = Number(bagMatch[3]);
  const col2 = bagMatch[4].toLowerCase();
  const target = bagMatch[5].toLowerCase();

  let fav = -1;
  if (target === col1) fav = c1;
  else if (target === col2) fav = c2;
  if (fav < 0) return null;

  const total = c1 + c2;
  if (total <= 0) return null;
  const ans = simplifyRatio(fav, total);
  return {
    topic: 'Probability',
    question: q,
    steps: [
      { lhs: 'Total outcomes', op: '=', rhs: `${c1} + ${c2} = ${total}`, note: 'Add all items together' },
      { lhs: `Favorable (${target})`, op: '=', rhs: String(fav), note: `Count of ${target} items` },
      { lhs: `P(${target})`, op: '=', rhs: `${fav} / ${total}`, note: 'Probability = Favorable ÷ Total' },
      { lhs: `P(${target})`, op: '=', rhs: `${ans} (${fmt((fav / total) * 100)}%)`, note: 'Make fraction simpler and show percent' },
    ],
    answer: ans,
  };
}

const COMPLEX_WORD_PROBLEM_GUARD =
  /\b(then|another|afterwards|later|ago|after\s+\d+|twice|thrice|older|younger|more than|less than|together|simultaneous|remaining|original|except|however|instead|doubles?|triples?|increases?\s+by|decreases?\s+by|new\s+(?:area|perimeter|price|speed)|half[- ]yearly|semi[- ]annually|quarterly|monthly|compounded\s+semi|compounded\s+quarter|compounded\s+month|without\s+replacement|two\s+balls|at\s+least|at\s+most|both\s+pipes|cistern|upstream|downstream|mixture|alligation)\b/i;

function looksLikeMultipleQuestions(q: string): boolean {
  const qMarkers = q.match(/(?:^|[\s;,])Q(?:uestion)?\s*\d+[.):\-]/gi);
  if (qMarkers && qMarkers.length >= 2) return true;
  if (/\([a-d]\)\s+.+\([b-e]\)\s+/i.test(q)) return true;
  const qMarks = q.match(/\?/g);
  if (qMarks && qMarks.length >= 2) return true;
  if (/\\n/.test(q)) return true;
  return false;
}

/**
 * Solves unambiguous school mathematics word problems instantaneously offline (0ms).
 * Returns null for open-ended, multi-question, or multi-clause problems so they route cleanly to the AI solver.
 */
export function solveWordProblemLocally(rawLine: string): MathSolution | null {
  const q = normalizeCurrency(rawLine);
  if (q.length < 10) return null;
  if (looksLikeMultipleQuestions(q)) return null;
  if (COMPLEX_WORD_PROBLEM_GUARD.test(q)) return null;

  return (
    solveSpeedDistanceTime(q) ||
    solveUnitaryProportion(q) ||
    solveProfitLossDiscount(q) ||
    solveInterest(q) ||
    solveGeometryWordProblem(q) ||
    solveStatisticsWordProblem(q) ||
    solveRatioSharing(q) ||
    solveSimpleProbability(q)
  );
}
