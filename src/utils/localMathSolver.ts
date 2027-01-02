import type { MathSolution, SolutionStep } from '../types/math';
import { solveWordProblemLocally } from './localWordProblemSolver.ts';
import { solveGeometryProblemLocally } from './localGeometrySolver.ts';
import { explainTopicLocally, parseTheoryLineLocally } from './localTopicExplainer.ts';
import {
  asksForExampleOrDefinition,
  detectExerciseHeading,
  hasExerciseContent,
  isPassiveTheoryOrExampleLine,
  isTheoreticalExerciseQuestion,
  normalizeQuestionPartLabel,
  sortExerciseProblemsByQuestionAndPart,
  splitInlineSubParts,
} from './exerciseHelpers.ts';
import { ensureBilingualSolution } from './bilingualStepNote.ts';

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

function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

function formatNumber(n: number): string {
  if (Math.abs(n) < 1e-9) return '0';
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toFixed(4)));
}

function formatFractionOrDecimal(num: number, den: number): string {
  if (den === 0) return 'undefined';
  const sign = (num < 0) !== (den < 0) ? -1 : 1;
  const absN = Math.abs(num);
  const absD = Math.abs(den);
  if (Number.isInteger(absN) && Number.isInteger(absD)) {
    const g = gcd(absN, absD);
    const sn = (absN / g) * sign;
    const sd = absD / g;
    if (sd === 1) return String(sn);
    return `${sn}/${sd}`;
  }
  return formatNumber(num / den);
}

function normalizeMathInput(raw: string): string {
  return raw
    .trim()
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/\s+/g, ' ');
}

function pctToFractionSteps(pct: number): { num: number; den: number; simNum: number; simDen: number; steps: SolutionStep[]; answer: string } {
  const pctStr = formatNumber(pct);
  const decMatch = pctStr.match(/\.(\d+)/);
  const scale = decMatch ? Math.pow(10, decMatch[1].length) : 1;
  const rawNum = Math.round(pct * scale);
  const rawDen = 100 * scale;
  const d = gcd(rawNum, rawDen);
  const simNum = rawNum / d;
  const simDen = rawDen / d;
  const answer = simDen === 1 ? String(simNum) : `${simNum}/${simDen}`;
  const steps: SolutionStep[] = [
    { lhs: '', op: '', rhs: `${pctStr}%`, note: 'Given percentage' },
    { lhs: '', op: '=', rhs: `${pctStr}/100`, note: 'Write % as a fraction over 100' },
  ];
  if (scale > 1) {
    steps.push({
      lhs: '',
      op: '=',
      rhs: `${rawNum}/${rawDen}`,
      note: `Multiply top and bottom by ${scale} to clear the decimal`,
    });
  }
  if (d > 1) {
    steps.push({
      lhs: '',
      op: '=',
      rhs: answer,
      note: `Divide top and bottom by ${d}`,
    });
  }
  return { num: rawNum, den: rawDen, simNum, simDen, steps, answer };
}

function solveBookishPctOf(pct: number, base: number, prefix = '', suffix = ''): MathSolution {
  const pctStr = formatNumber(pct);
  const baseStr = formatNumber(base);
  const product = pct * base;
  const result = product / 100;
  const resStr = formatNumber(result);
  const unitDisplay = prefix ? `${prefix}${baseStr}` : suffix ? `${baseStr} ${suffix}` : baseStr;
  const ans = prefix ? `${prefix}${resStr}` : suffix ? `${resStr} ${suffix}` : resStr;

  const steps: SolutionStep[] = [
    { lhs: '', op: '', rhs: `${pctStr}% of ${unitDisplay}`, note: 'Given percentage expression' },
    { lhs: '', op: '=', rhs: `${pctStr}/100 × ${baseStr}`, note: 'Write percentage as a fraction over 100' },
  ];

  // Show textbook cancellation when 100 shares a clean factor with the base (e.g. 15/100 × 200 -> 15 × 2)
  if (Number.isInteger(base) && base > 0 && base % 100 === 0) {
    const reducedBase = base / 100;
    steps.push({
      lhs: '',
      op: '=',
      rhs: `${pctStr} × ${formatNumber(reducedBase)}`,
      note: `Cancel 100 with ${baseStr}`,
    });
  } else {
    steps.push({
      lhs: '',
      op: '=',
      rhs: `(${pctStr} × ${baseStr})/100`,
      note: 'Multiply the top numbers together',
    });
    steps.push({
      lhs: '',
      op: '=',
      rhs: `${formatNumber(product)}/100`,
      note: 'Work out the top number',
    });
  }

  steps.push({ lhs: '', op: '=', rhs: ans, note: 'Final answer' });
  return {
    topic: 'Percentages',
    question: `${pctStr}% of ${unitDisplay}`,
    steps,
    answer: ans,
  };
}

function solvePercentage(clean: string): MathSolution | null {
  const qNoEnd = clean.replace(/[?.!]+$/, '').trim();

  // "25% of 80", "15% × 200", "20% of $500", "12.5% of Rs. 400", "15% of 80 kg"
  const pctOfMatch = qNoEnd.match(
    /^(-?\d+(?:\.\d+)?)\s*%\s*(?:of|×|\*)\s*(?:(\$|€|£|₹|rs\.?\s*|aed\s*))?(-?\d+(?:\.\d+)?)(?:\s*(kg|g|mg|km|m|cm|mm|l|ml|hours?|hrs?|minutes?|mins?|days?|years?))?$/i,
  );
  if (pctOfMatch) {
    const pct = Number(pctOfMatch[1]);
    const prefix = pctOfMatch[2] ? pctOfMatch[2].replace(/\s+/g, '') : '';
    const base = Number(pctOfMatch[3]);
    const suffix = pctOfMatch[4] ? pctOfMatch[4].trim() : '';
    if (!Number.isFinite(pct) || !Number.isFinite(base)) return null;
    const normPrefix = /^rs\.?$/i.test(prefix) ? 'Rs. ' : /^aed$/i.test(prefix) ? 'AED ' : prefix;
    return solveBookishPctOf(pct, base, normPrefix, suffix);
  }

  // "increase 200 by 15%" or "decrease 80 by 25%"
  const changeMatch = qNoEnd.match(/^(increase|decrease)\s+(-?\d+(?:\.\d+)?)\s+by\s+(-?\d+(?:\.\d+)?)\s*%$/i);
  if (changeMatch) {
    const mode = changeMatch[1].toLowerCase();
    const base = Number(changeMatch[2]);
    const pct = Number(changeMatch[3]);
    if (!Number.isFinite(base) || !Number.isFinite(pct)) return null;
    const product = pct * base;
    const delta = product / 100;
    const result = mode === 'increase' ? base + delta : base - delta;
    const ans = formatNumber(result);
    const sign = mode === 'increase' ? '+' : '−';
    const pctWork =
      Number.isInteger(base) && base > 0 && base % 100 === 0
        ? [
            { lhs: `${formatNumber(pct)}% of ${formatNumber(base)}`, op: '=', rhs: `${formatNumber(pct)}/100 × ${formatNumber(base)}`, note: 'Write % as a fraction over 100' },
            { lhs: '', op: '=', rhs: `${formatNumber(pct)} × ${formatNumber(base / 100)} = ${formatNumber(delta)}`, note: `Cancel 100 with ${formatNumber(base)}` },
          ]
        : [
            { lhs: `${formatNumber(pct)}% of ${formatNumber(base)}`, op: '=', rhs: `${formatNumber(pct)}/100 × ${formatNumber(base)}`, note: 'Write % as a fraction over 100' },
            { lhs: '', op: '=', rhs: `${formatNumber(product)}/100 = ${formatNumber(delta)}`, note: 'Work out the change amount' },
          ];
    return {
      topic: 'Percentages',
      question: qNoEnd,
      steps: [
        { lhs: '', op: '', rhs: `${mode === 'increase' ? 'Increase' : 'Decrease'} ${formatNumber(base)} by ${formatNumber(pct)}%`, note: 'Given percentage change problem' },
        ...pctWork,
        { lhs: 'New value', op: '=', rhs: `${formatNumber(base)} ${sign} ${formatNumber(delta)}`, note: mode === 'increase' ? 'Add increase to original value' : 'Subtract decrease from original value' },
        { lhs: 'New value', op: '=', rhs: ans, note: 'Final result' },
      ],
      answer: ans,
    };
  }

  // "200 + 15%" or "200 - 15%"
  const inlinePct = qNoEnd.match(/^(-?\d+(?:\.\d+)?)\s*([+\-])\s*(-?\d+(?:\.\d+)?)\s*%$/);
  if (inlinePct) {
    const base = Number(inlinePct[1]);
    const op = inlinePct[2];
    const pct = Number(inlinePct[3]);
    if (!Number.isFinite(base) || !Number.isFinite(pct)) return null;
    const product = pct * base;
    const delta = product / 100;
    const result = op === '+' ? base + delta : base - delta;
    const ans = formatNumber(result);
    return {
      topic: 'Percentages',
      question: qNoEnd,
      steps: [
        { lhs: '', op: '', rhs: `${formatNumber(base)} ${op} ${formatNumber(pct)}%`, note: 'Given expression' },
        { lhs: `${formatNumber(pct)}% of ${formatNumber(base)}`, op: '=', rhs: `${formatNumber(pct)}/100 × ${formatNumber(base)}`, note: 'Write % as a fraction over 100' },
        { lhs: '', op: '=', rhs: `${formatNumber(product)}/100 = ${formatNumber(delta)}`, note: 'Find the percentage amount' },
        { lhs: 'New value', op: '=', rhs: `${formatNumber(base)} ${op} ${formatNumber(delta)}`, note: op === '+' ? 'Add to original value' : 'Subtract from original value' },
        { lhs: 'New value', op: '=', rhs: ans, note: 'Final result' },
      ],
      answer: ans,
    };
  }

  // Percentage -> Decimal: "convert 35% to decimal", "express 12.5% as a decimal"
  const pctToDec = qNoEnd.match(
    /^(?:convert|express|write|change)\s+(-?\d+(?:\.\d+)?)\s*%\s+(?:to|into|as)(?:\s+a)?\s+decimals?$/i,
  );
  if (pctToDec) {
    const pct = Number(pctToDec[1]);
    if (!Number.isFinite(pct)) return null;
    const ans = formatNumber(pct / 100);
    return {
      topic: 'Percentages',
      question: qNoEnd,
      steps: [
        { lhs: '', op: '', rhs: `${formatNumber(pct)}%`, note: 'Given percentage' },
        { lhs: '', op: '=', rhs: `${formatNumber(pct)}/100`, note: 'Write % as a fraction over 100' },
        { lhs: '', op: '=', rhs: ans, note: 'Divide by 100 (move decimal 2 places left)' },
      ],
      answer: ans,
    };
  }

  // Percentage -> Fraction: "25%", "convert 25% into a fraction", "express 40% as a fraction in simplest form"
  const pctToFrac = qNoEnd.match(
    /^(?:(?:convert|express|write|change)\s+)?(-?\d+(?:\.\d+)?)\s*%(?:\s+(?:to|into|as)(?:\s+a)?\s+(?:fraction|lowest\s+terms|simplest\s+form)(?:\s+in\s+(?:its\s+)?(?:lowest\s+terms|simplest\s+form))?)?$/i,
  );
  if (pctToFrac) {
    const pct = Number(pctToFrac[1]);
    if (!Number.isFinite(pct)) return null;
    const built = pctToFractionSteps(pct);
    return {
      topic: 'Percentages',
      question: qNoEnd,
      steps: built.steps,
      answer: built.answer,
    };
  }

  // Fraction -> Percentage: "convert 3/4 to percentage", "express 3/5 as %", "3/4 as a percent"
  const fracToPct = qNoEnd.match(
    /^(?:(?:convert|express|write|change)\s+)?(-?\d+)\s*\/\s*(\d+)\s+(?:to|into|as)(?:\s+a)?\s*(?:%|percent(?:age)?)$/i,
  );
  if (fracToPct) {
    const num = Number(fracToPct[1]);
    const den = Number(fracToPct[2]);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
    const top = num * 100;
    const pctVal = top / den;
    const ans = `${formatNumber(pctVal)}%`;
    return {
      topic: 'Percentages',
      question: qNoEnd,
      steps: [
        { lhs: '', op: '', rhs: `${num}/${den}`, note: 'Given fraction' },
        { lhs: '', op: '=', rhs: `${num}/${den} × 100%`, note: 'Multiply by 100% to change into percentage' },
        { lhs: '', op: '=', rhs: `${formatNumber(top)}/${den} %`, note: 'Multiply the top number by 100' },
        { lhs: '', op: '=', rhs: ans, note: `Divide ${formatNumber(top)} by ${den}` },
      ],
      answer: ans,
    };
  }

  // Decimal -> Percentage: "convert 0.45 to percentage", "express 0.125 as %"
  const decToPct = qNoEnd.match(
    /^(?:(?:convert|express|write|change)\s+)?(-?\d*\.\d+)\s+(?:to|into|as)(?:\s+a)?\s*(?:%|percent(?:age)?)$/i,
  );
  if (decToPct) {
    const val = Number(decToPct[1]);
    if (!Number.isFinite(val)) return null;
    const ans = `${formatNumber(val * 100)}%`;
    return {
      topic: 'Percentages',
      question: qNoEnd,
      steps: [
        { lhs: '', op: '', rhs: formatNumber(val), note: 'Given decimal' },
        { lhs: '', op: '=', rhs: `${formatNumber(val)} × 100%`, note: 'Multiply by 100% to change into percentage' },
        { lhs: '', op: '=', rhs: ans, note: 'Move decimal point 2 places right' },
      ],
      answer: ans,
    };
  }

  // "what percent of 80 is 20", "express 20 as a percentage of 80", "15 out of 60 as percentage"
  const whatPct =
    qNoEnd.match(/^what\s+(?:%|percent(?:age)?)\s+of\s+(\d+(?:\.\d+)?)\s+is\s+(\d+(?:\.\d+)?)$/i) ||
    qNoEnd.match(/^(?:express|write|find)?\s*(\d+(?:\.\d+)?)\s+(?:out\s+of|of)\s+(\d+(?:\.\d+)?)\s+(?:as|in)(?:\s+a)?\s*(?:%|percent(?:age)?)$/i) ||
    qNoEnd.match(/^(?:express|write)\s+(\d+(?:\.\d+)?)\s+as\s+a\s*(?:%|percent(?:age)?)\s+of\s+(\d+(?:\.\d+)?)$/i);
  if (whatPct) {
    const isWhatPctOf = /^what\s+/i.test(qNoEnd);
    const part = Number(isWhatPctOf ? whatPct[2] : whatPct[1]);
    const whole = Number(isWhatPctOf ? whatPct[1] : whatPct[2]);
    if (!Number.isFinite(part) || !Number.isFinite(whole) || whole === 0) return null;
    const top = part * 100;
    const pctVal = top / whole;
    const ans = `${formatNumber(pctVal)}%`;
    return {
      topic: 'Percentages',
      question: qNoEnd,
      steps: [
        { lhs: 'Percentage', op: '=', rhs: `${formatNumber(part)}/${formatNumber(whole)} × 100%`, note: 'Put part over whole and multiply by 100%' },
        { lhs: '', op: '=', rhs: `${formatNumber(top)}/${formatNumber(whole)} %`, note: 'Multiply the top number by 100' },
        { lhs: '', op: '=', rhs: ans, note: `Divide ${formatNumber(top)} by ${formatNumber(whole)}` },
      ],
      answer: ans,
    };
  }

  return null;
}

function solveSqrtExpression(clean: string): MathSolution | null {
  const m = clean.match(/^(?:sqrt|√)\s*\(?\s*(-?\d+(?:\.\d+)?)\s*\)?$/i);
  if (!m) return null;
  const val = Number(m[1]);
  if (!Number.isFinite(val)) return null;
  if (val < 0) {
    return {
      topic: 'Square Roots',
      question: `√(${formatNumber(val)})`,
      steps: [
        { lhs: '', op: '', rhs: `√(${formatNumber(val)})`, note: 'Given radical expression' },
        { lhs: '', op: '=', rhs: 'No real square root', note: 'Negative numbers have no real square root' },
      ],
      answer: 'No real root',
    };
  }
  const root = Math.sqrt(val);
  const ans = formatNumber(root);
  const isPerfect = Math.abs(root - Math.round(root)) < 1e-9;
  return {
    topic: 'Square Roots',
    question: `√(${formatNumber(val)})`,
    steps: [
      { lhs: '', op: '', rhs: `√(${formatNumber(val)})`, note: 'Given radical expression' },
      {
        lhs: '',
        op: '=',
        rhs: isPerfect ? `√(${ans} × ${ans})` : `√(${formatNumber(val)})`,
        note: isPerfect ? 'Rewrite as a perfect square pair' : 'Approximate the principal square root',
      },
      { lhs: '', op: '=', rhs: ans, note: 'Final square root' },
    ],
    answer: ans,
  };
}

function solveBinaryFraction(clean: string): MathSolution | null {
  const m = clean.match(
    /^(-?\d+)\s*\/\s*(\d+)\s*([+\-*/])\s*(-?\d+)\s*\/\s*(\d+)$/,
  );
  if (!m) return null;
  const n1 = Number(m[1]);
  const d1 = Number(m[2]);
  const op = m[3];
  const n2 = Number(m[4]);
  const d2 = Number(m[5]);
  if (d1 === 0 || d2 === 0) return null;
  if (op === '/' && n2 === 0) return null;

  const displayOp = op === '*' ? '×' : op === '/' ? '÷' : op;
  const question = `${n1}/${d1} ${displayOp} ${n2}/${d2}`;
  const steps: SolutionStep[] = [
    { lhs: '', op: '', rhs: question, note: 'Given fraction expression' },
  ];

  let resN = 0;
  let resD = 1;

  if (op === '+' || op === '-') {
    const commonD = lcm(d1, d2);
    const m1 = commonD / d1;
    const m2 = commonD / d2;
    const adj1 = n1 * m1;
    const adj2 = n2 * m2;
    if (d1 !== d2) {
      steps.push({
        lhs: '',
        op: '=',
        rhs: `${adj1}/${commonD} ${op} ${adj2}/${commonD}`,
        note: `Make both bottom numbers match (${commonD})`,
      });
    }
    resN = op === '+' ? adj1 + adj2 : adj1 - adj2;
    resD = commonD;
    steps.push({
      lhs: '',
      op: '=',
      rhs: `${resN}/${resD}`,
      note: `${op === '+' ? 'Add' : 'Subtract'} the top numbers over ${commonD}`,
    });
  } else if (op === '*') {
    resN = n1 * n2;
    resD = d1 * d2;
    steps.push({
      lhs: '',
      op: '=',
      rhs: `(${n1} × ${n2}) / (${d1} × ${d2})`,
      note: 'Multiply top with top and bottom with bottom',
    });
    steps.push({
      lhs: '',
      op: '=',
      rhs: `${resN}/${resD}`,
      note: 'Multiply the top and bottom numbers',
    });
  } else {
    steps.push({
      lhs: '',
      op: '=',
      rhs: `${n1}/${d1} × ${d2}/${n2}`,
      note: 'Keep, Change, Flip (flip the second fraction)',
    });
    resN = n1 * d2;
    resD = d1 * n2;
    steps.push({
      lhs: '',
      op: '=',
      rhs: `${resN}/${resD}`,
      note: 'Multiply the top and bottom numbers',
    });
  }

  const simplified = formatFractionOrDecimal(resN, resD);
  if (simplified !== `${resN}/${resD}`) {
    steps.push({
      lhs: '',
      op: '=',
      rhs: simplified,
      note: 'Make the fraction as small as possible',
    });
  }

  return {
    topic: 'Fractions',
    question,
    steps,
    answer: simplified,
  };
}

// --- Safe BODMAS Expression Evaluator with Trace ---

type ArithToken =
  | { type: 'num'; value: number }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'paren'; value: '(' | ')' };

function tokenizeArithmetic(expr: string): ArithToken[] | null {
  const s = expr.replace(/\s+/g, '');
  if (!/^[0-9+\-*/^().]+$/.test(s)) return null;
  const tokens: ArithToken[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    const prev = tokens[tokens.length - 1];
    const isUnaryMinus =
      ch === '-' &&
      (!prev || prev.type === 'op' || (prev.type === 'paren' && prev.value === '('));

    if (/[0-9.]/.test(ch) || isUnaryMinus) {
      let start = i;
      if (isUnaryMinus) i++;
      let hasDigit = false;
      let dotCount = 0;
      while (i < s.length && (/[0-9]/.test(s[i]) || s[i] === '.')) {
        if (s[i] === '.') dotCount++;
        else hasDigit = true;
        i++;
      }
      if (!hasDigit || dotCount > 1) return null;
      const val = Number(s.slice(start, i));
      if (!Number.isFinite(val)) return null;
      tokens.push({ type: 'num', value: val });
      continue;
    }

    if (ch === '(' || ch === ')') {
      // Handle implicit multiplication like "2(3+4)"
      if (ch === '(' && prev && (prev.type === 'num' || (prev.type === 'paren' && prev.value === ')'))) {
        tokens.push({ type: 'op', value: '*' });
      }
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    return null;
  }

  return tokens.length > 0 ? tokens : null;
}

function evalSimpleSlice(
  nums: number[],
  ops: ('+' | '-' | '*' | '/' | '^')[],
): number | null {
  const n = [...nums];
  const o = [...ops];

  const applyAt = (idx: number): boolean => {
    const a = n[idx];
    const b = n[idx + 1];
    const op = o[idx];
    let res = 0;
    if (op === '^') res = Math.pow(a, b);
    else if (op === '*') res = a * b;
    else if (op === '/') {
      if (b === 0) return false;
      res = a / b;
    } else if (op === '+') res = a + b;
    else res = a - b;
    if (!Number.isFinite(res)) return false;
    n.splice(idx, 2, res);
    o.splice(idx, 1);
    return true;
  };

  // Powers right-to-left
  for (let i = o.length - 1; i >= 0; i--) {
    if (o[i] === '^' && !applyAt(i)) return null;
  }
  // Multiply & Divide left-to-right
  for (let i = 0; i < o.length; ) {
    if (o[i] === '*' || o[i] === '/') {
      if (!applyAt(i)) return null;
    } else {
      i++;
    }
  }
  // Add & Subtract left-to-right
  for (let i = 0; i < o.length; ) {
    if (!applyAt(i)) return null;
  }
  return n.length === 1 ? n[0] : null;
}

function tokensToString(tokens: ArithToken[]): string {
  return tokens
    .map((t) => {
      if (t.type === 'num') return formatNumber(t.value);
      if (t.type === 'op') {
        if (t.value === '*') return '×';
        if (t.value === '/') return '÷';
        return t.value;
      }
      return t.value;
    })
    .join(' ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')');
}

function solveArithmeticBodmas(clean: string): MathSolution | null {
  const tokens = tokenizeArithmetic(clean);
  if (!tokens) return null;
  // Require at least one operator so a plain number isn't "solved"
  if (!tokens.some((t) => t.type === 'op')) return null;

  let cur = [...tokens];
  const steps: SolutionStep[] = [
    { lhs: '', op: '', rhs: tokensToString(cur), note: 'Given expression' },
  ];

  // Validate syntax & reduce step-by-step via BODMAS
  let safety = 0;
  while (cur.length > 1 && safety < 40) {
    safety++;
    // Find innermost parenthesized group
    let openIdx = -1;
    let closeIdx = -1;
    for (let i = 0; i < cur.length; i++) {
      if (cur[i].type === 'paren' && cur[i].value === '(') openIdx = i;
      else if (cur[i].type === 'paren' && cur[i].value === ')') {
        closeIdx = i;
        break;
      }
    }

    if (openIdx !== -1 && closeIdx === -1) return null;
    if (openIdx === -1 && cur.some((t) => t.type === 'paren')) return null;

    if (openIdx !== -1 && closeIdx !== -1) {
      const inner = cur.slice(openIdx + 1, closeIdx);
      const val = reduceFlatTokens(inner);
      if (val === null) return null;
      cur.splice(openIdx, closeIdx - openIdx + 1, { type: 'num', value: val });
      steps.push({
        lhs: '',
        op: '=',
        rhs: tokensToString(cur),
        note: 'Do brackets first',
      });
      continue;
    }

    // No parens left: perform the highest-precedence single operation
    const nextStep = reduceOneFlatOperation(cur);
    if (!nextStep) return null;
    cur = nextStep.tokens;
    steps.push({
      lhs: '',
      op: '=',
      rhs: tokensToString(cur),
      note: nextStep.note,
    });
  }

  if (cur.length !== 1 || cur[0].type !== 'num') return null;
  const finalAns = formatNumber(cur[0].value);
  return {
    topic: 'BODMAS / Arithmetic',
    question: clean,
    steps,
    answer: finalAns,
  };
}

function reduceFlatTokens(tokens: ArithToken[]): number | null {
  if (tokens.length % 2 === 0 || tokens.length === 0) return null;
  const nums: number[] = [];
  const ops: ('+' | '-' | '*' | '/' | '^')[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (i % 2 === 0) {
      if (t.type !== 'num') return null;
      nums.push(t.value);
    } else {
      if (t.type !== 'op') return null;
      ops.push(t.value);
    }
  }
  return evalSimpleSlice(nums, ops);
}

function reduceOneFlatOperation(
  tokens: ArithToken[],
): { tokens: ArithToken[]; note: string } | null {
  if (tokens.length % 2 === 0 || tokens.length < 3) return null;
  for (let i = 0; i < tokens.length; i++) {
    if (i % 2 === 0 && tokens[i].type !== 'num') return null;
    if (i % 2 === 1 && tokens[i].type !== 'op') return null;
  }

  // Pick next operator index by BODMAS precedence
  let targetOpIdx = -1;
  let note = 'Do this step';

  for (let i = tokens.length - 2; i >= 1; i -= 2) {
    if (tokens[i].type === 'op' && tokens[i].value === '^') {
      targetOpIdx = i;
      note = 'Work out the power';
      break;
    }
  }
  if (targetOpIdx === -1) {
    for (let i = 1; i < tokens.length; i += 2) {
      const v = tokens[i].value;
      if (tokens[i].type === 'op' && (v === '*' || v === '/')) {
        targetOpIdx = i;
        note = v === '*' ? 'Multiply before adding or subtracting' : 'Divide before adding or subtracting';
        break;
      }
    }
  }
  if (targetOpIdx === -1) {
    targetOpIdx = 1;
    const v = tokens[1].value;
    note = v === '+' ? 'Add from left to right' : 'Subtract from left to right';
  }

  const left = tokens[targetOpIdx - 1];
  const op = tokens[targetOpIdx];
  const right = tokens[targetOpIdx + 1];
  if (left.type !== 'num' || right.type !== 'num' || op.type !== 'op') return null;

  const val = evalSimpleSlice([left.value, right.value], [op.value]);
  if (val === null) return null;

  const updated = [...tokens];
  updated.splice(targetOpIdx - 1, 3, { type: 'num', value: val });
  return { tokens: updated, note };
}

// --- Polynomial Equation Parser (Degree <= 2 in 1 variable) ---

interface Poly {
  a: number; // v^2
  b: number; // v
  c: number; // constant
}

function addPoly(p: Poly, q: Poly): Poly {
  return { a: p.a + q.a, b: p.b + q.b, c: p.c + q.c };
}

function subPoly(p: Poly, q: Poly): Poly {
  return { a: p.a - q.a, b: p.b - q.b, c: p.c - q.c };
}

function mulPoly(p: Poly, q: Poly): Poly | null {
  // Ensure degree stays <= 2
  if ((p.a !== 0 && (q.a !== 0 || q.b !== 0)) || (q.a !== 0 && (p.a !== 0 || p.b !== 0))) {
    return null;
  }
  return {
    a: p.a * q.c + p.c * q.a + p.b * q.b,
    b: p.b * q.c + p.c * q.b,
    c: p.c * q.c,
  };
}

function parsePolyExpression(expr: string, variable: string): Poly | null {
  const s = expr.replace(/\s+/g, '');
  if (!s) return null;
  let pos = 0;

  const peek = () => s[pos];
  const consume = () => s[pos++];

  function parseAddSub(): Poly | null {
    let left = parseMulDiv();
    if (!left) return null;
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseMulDiv();
      if (!right) return null;
      left = op === '+' ? addPoly(left, right) : subPoly(left, right);
    }
    return left;
  }

  function parseMulDiv(): Poly | null {
    let left = parseUnary();
    if (!left) return null;
    while (
      peek() === '*' ||
      peek() === '/' ||
      peek() === '(' ||
      peek() === variable
    ) {
      if (peek() === '/') {
        consume();
        const right = parseUnary();
        if (!right || right.a !== 0 || right.b !== 0 || right.c === 0) return null;
        left = { a: left.a / right.c, b: left.b / right.c, c: left.c / right.c };
      } else {
        if (peek() === '*') consume();
        const right = parseUnary();
        if (!right) return null;
        const prod = mulPoly(left, right);
        if (!prod) return null;
        left = prod;
      }
    }
    return left;
  }

  function parseUnary(): Poly | null {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      const val = parseUnary();
      if (!val) return null;
      return { a: -val.a, b: -val.b, c: -val.c };
    }
    return parsePrimary();
  }

  function parsePrimary(): Poly | null {
    if (peek() === '(') {
      consume();
      const inner = parseAddSub();
      if (!inner || peek() !== ')') return null;
      consume();
      if (peek() === '^') {
        consume();
        if (peek() === '2') {
          consume();
          return mulPoly(inner, inner);
        }
        return null;
      }
      return inner;
    }

    if (peek() === variable) {
      consume();
      if (peek() === '^') {
        consume();
        if (peek() === '2') {
          consume();
          return { a: 1, b: 0, c: 0 };
        }
        if (peek() === '1') {
          consume();
          return { a: 0, b: 1, c: 0 };
        }
        return null;
      }
      return { a: 0, b: 1, c: 0 };
    }

    const numMatch = s.slice(pos).match(/^\d+(?:\.\d+)?/);
    if (numMatch) {
      pos += numMatch[0].length;
      const val = Number(numMatch[0]);
      if (!Number.isFinite(val)) return null;
      if (peek() === '^') {
        consume();
        const expMatch = s.slice(pos).match(/^\d+/);
        if (!expMatch) return null;
        pos += expMatch[0].length;
        return { a: 0, b: 0, c: Math.pow(val, Number(expMatch[0])) };
      }
      return { a: 0, b: 0, c: val };
    }

    return null;
  }

  const res = parseAddSub();
  return res && pos === s.length ? res : null;
}

function formatLinearTerms(b: number, c: number, v: string): string {
  const parts: string[] = [];
  if (Math.abs(b) > 1e-9) {
    if (Math.abs(b - 1) < 1e-9) parts.push(v);
    else if (Math.abs(b + 1) < 1e-9) parts.push(`-${v}`);
    else parts.push(`${formatNumber(b)}${v}`);
  }
  if (Math.abs(c) > 1e-9) {
    if (parts.length === 0) parts.push(formatNumber(c));
    else if (c > 0) parts.push(`+ ${formatNumber(c)}`);
    else parts.push(`- ${formatNumber(Math.abs(c))}`);
  }
  return parts.length ? parts.join(' ') : '0';
}

function formatQuadraticTerms(a: number, b: number, c: number, v: string): string {
  const parts: string[] = [];
  if (Math.abs(a) > 1e-9) {
    if (Math.abs(a - 1) < 1e-9) parts.push(`${v}²`);
    else if (Math.abs(a + 1) < 1e-9) parts.push(`-${v}²`);
    else parts.push(`${formatNumber(a)}${v}²`);
  }
  const lin = formatLinearTerms(b, c, v);
  if (lin !== '0') {
    if (parts.length === 0) parts.push(lin);
    else if (lin.startsWith('-')) parts.push(`- ${lin.slice(1)}`);
    else parts.push(`+ ${lin}`);
  }
  return parts.length ? parts.join(' ') : '0';
}

function solveEquation(clean: string): MathSolution | null {
  const eqParts = clean.split('=');
  if (eqParts.length !== 2) return null;
  const rawLhs = eqParts[0].trim();
  const rawRhs = eqParts[1].trim();
  if (!rawLhs || !rawRhs) return null;

  const letters = Array.from(new Set((clean.match(/[a-zA-Z]/g) || [])));
  if (letters.length !== 1) return null;
  const v = letters[0];

  const lhsPoly = parsePolyExpression(rawLhs, v);
  const rhsPoly = parsePolyExpression(rawRhs, v);
  if (!lhsPoly || !rhsPoly) return null;

  const diff = subPoly(lhsPoly, rhsPoly);

  // Linear equation
  if (Math.abs(diff.a) < 1e-9) {
    const coeff = diff.b;
    const rhsConst = -diff.c;
    if (Math.abs(coeff) < 1e-9) return null;

    const steps: SolutionStep[] = [
      { lhs: rawLhs, op: '=', rhs: rawRhs, note: 'Given equation' },
    ];

    if (clean.includes('(')) {
      steps.push({
        lhs: formatLinearTerms(lhsPoly.b, lhsPoly.c, v),
        op: '=',
        rhs: formatLinearTerms(rhsPoly.b, rhsPoly.c, v),
        note: 'Open brackets and tidy up both sides',
      });
    }

    if (Math.abs(rhsPoly.b) > 1e-9 || Math.abs(lhsPoly.c) > 1e-9) {
      const movedLhs =
        Math.abs(rhsPoly.b) > 1e-9
          ? `${formatLinearTerms(lhsPoly.b, 0, v)} ${rhsPoly.b > 0 ? '-' : '+'} ${formatLinearTerms(Math.abs(rhsPoly.b), 0, v)}`
          : formatLinearTerms(lhsPoly.b, 0, v);
      const movedRhs =
        Math.abs(lhsPoly.c) > 1e-9
          ? `${formatNumber(rhsPoly.c)} ${lhsPoly.c > 0 ? '-' : '+'} ${formatNumber(Math.abs(lhsPoly.c))}`
          : formatNumber(rhsPoly.c);

      steps.push({
        lhs: movedLhs,
        op: '=',
        rhs: movedRhs,
        note: `Collect ${v} terms on the left and numbers on the right`,
      });
    }

    if (Math.abs(coeff - 1) > 1e-9) {
      steps.push({
        lhs: formatLinearTerms(coeff, 0, v),
        op: '=',
        rhs: formatNumber(rhsConst),
        note: 'Tidy up both sides',
      });
      steps.push({
        lhs: v,
        op: '=',
        rhs: `${formatNumber(rhsConst)} / ${formatNumber(coeff)}`,
        note: `Divide both sides by ${formatNumber(coeff)}`,
      });
    }

    const ansVal = formatFractionOrDecimal(rhsConst, coeff);
    steps.push({
      lhs: v,
      op: '=',
      rhs: ansVal,
      note: 'Final solution',
    });

    return {
      topic: 'Linear Equations',
      question: clean,
      steps,
      answer: `${v} = ${ansVal}`,
    };
  }

  // Quadratic equation: a v^2 + b v + c = 0
  let { a, b, c } = diff;
  if (a < 0) {
    a = -a;
    b = -b;
    c = -c;
  }

  const steps: SolutionStep[] = [
    { lhs: rawLhs, op: '=', rhs: rawRhs, note: 'Given quadratic equation' },
  ];

  if (rhsPoly.a !== 0 || rhsPoly.b !== 0 || rhsPoly.c !== 0 || diff.a < 0) {
    steps.push({
      lhs: formatQuadraticTerms(a, b, c, v),
      op: '=',
      rhs: '0',
      note: 'Write in standard form ax² + bx + c = 0',
    });
  }

  const disc = b * b - 4 * a * c;
  steps.push({
    lhs: 'D',
    op: '=',
    rhs: `(${formatNumber(b)})² - 4(${formatNumber(a)})(${formatNumber(c)}) = ${formatNumber(disc)}`,
    note: 'Calculate discriminant D = b² - 4ac',
  });

  if (disc < -1e-9) {
    steps.push({
      lhs: v,
      op: '=',
      rhs: 'No real roots (D < 0)',
      note: 'Negative discriminant gives complex roots only',
    });
    return {
      topic: 'Quadratic Equations',
      question: clean,
      steps,
      answer: 'No real roots',
    };
  }

  if (Math.abs(disc) < 1e-9) {
    const r = formatFractionOrDecimal(-b, 2 * a);
    steps.push({
      lhs: v,
      op: '=',
      rhs: `${formatNumber(-b)} / ${formatNumber(2 * a)} = ${r}`,
      note: 'Equal roots since D = 0',
    });
    return {
      topic: 'Quadratic Equations',
      question: clean,
      steps,
      answer: `${v} = ${r}`,
    };
  }

  const sqrtD = Math.sqrt(disc);
  steps.push({
    lhs: v,
    op: '=',
    rhs: `(${formatNumber(-b)} ± √${formatNumber(disc)}) / ${formatNumber(2 * a)}`,
    note: 'Apply quadratic formula x = (-b ± √D) / 2a',
  });

  let r1Str = '';
  let r2Str = '';
  if (Math.abs(sqrtD - Math.round(sqrtD)) < 1e-9) {
    const sInt = Math.round(sqrtD);
    r1Str = formatFractionOrDecimal(-b + sInt, 2 * a);
    r2Str = formatFractionOrDecimal(-b - sInt, 2 * a);
  } else {
    r1Str = formatNumber((-b + sqrtD) / (2 * a));
    r2Str = formatNumber((-b - sqrtD) / (2 * a));
  }

  const ansStr = r1Str === r2Str ? `${v} = ${r1Str}` : `${v} = ${r1Str}, ${r2Str}`;
  steps.push({
    lhs: v,
    op: '=',
    rhs: r1Str === r2Str ? r1Str : `${r1Str} or ${r2Str}`,
    note: 'Find both answers',
  });

  return {
    topic: 'Quadratic Equations',
    question: clean,
    steps,
    answer: ansStr,
  };
}

function extractQuestionPrefix(rawLine: string): {
  questionNumber?: string;
  body: string;
} {
  let trimmed = rawLine.trim();
  const match = trimmed.match(
    /^(?:((?:Q(?:uestion)?\s*|MCQ\s*)\d+(?:\s*\([a-z0-9]+\)|[a-z])?[.):\-]?)|(\d+(?:\s*\([a-z0-9]{1,3}\)[.):\-]?|[a-z]?[.):]))|(\([a-z0-9]{1,3}\)[.):\-]?))\s*[:\-]?\s*(.+)$/i,
  );
  let questionNumber: string | undefined;
  let body = trimmed;

  if (match) {
    const rawPart = match[1] || match[2] || match[3] || '';
    const candidate = (match[4] || '').trim();
    const hadDelimiter = /[.):\-]$/.test(rawPart) || trimmed.slice(rawPart.length).startsWith(':') || /^\s+/.test(trimmed.slice(rawPart.length));
    if (candidate && hadDelimiter && !/^[=+\-*/^]/.test(candidate)) {
      let cleanedLabel = rawPart
        .replace(/\s+/g, '')
        .replace(/[.:-]+$/, '')
        .replace(/^question/i, 'Q')
        .replace(/^q/i, 'Q')
        .replace(/^mcq/i, 'MCQ ');
      if (!cleanedLabel.includes('(')) {
        cleanedLabel = cleanedLabel.replace(/\)+$/, '');
      }
      const rawLabel = /^\d/.test(cleanedLabel) ? `Q${cleanedLabel}` : cleanedLabel.trim();
      questionNumber = normalizeQuestionPartLabel(rawLabel);
      body = candidate;
    }
  } else if (/^challenge[!:\s]/i.test(trimmed)) {
    questionNumber = 'Challenge';
    body = trimmed.replace(/^challenge[!:\-\s]+/i, '').trim();
  }

  // Strip common classroom command verbs ("Solve: 3x + 5 = 20" -> "3x + 5 = 20")
  body = body.replace(/^(?:solve|evaluate|calculate|compute|simplify|find)\s*[:\-]?\s+/i, '').trim();

  return {
    questionNumber,
    body,
  };
}

const SPECIFIC_METHOD_OR_FORMAT_PATTERN =
  /factoris|factoriz|completing\s+the\s+square|quadratic\s+formula|cramer|matrix|matrice|elimination|substitution|graphical|number\s+line|long\s+division|prime\s+factor|\busing\s+(?:an?\s+)?(?:identit|formula|method|rule|law|theorem|ratio|proportion|equation|algebra)|\bround(?:ed|ing)?\b|\bnearest\b|\bdecimal\s+places?\b|\bsignificant\s+figures?\b|\b\d+\s*d\.?\s*p\.?\b|\b\d+\s*s\.?\s*f\.?\b|\bestimat(?:e|ing)\b|\bapproximat|\bverify\b|\bcheck\s+(?:your|the)\s+(?:answer|solution|work)\b|\bprove\b|\bshow\s+that\b|\bexplain\s+why\b|\bjustify\b|\btrue\s+or\s+false\b|\bmixed\s+(?:number|fraction)\b|\bimproper\s+fraction\b|\bunitary\b|\bascending\b|\bdescending\b|\bin\s+terms\s+of\b|\bstate\s+whether\b|\bcompare\b|\bsmaller\b|\blarger\b|\bgreater\b|\bhow\s+(?:many|much)\s+(?:more|less)\b|\bremaining\b|\bleft\s+over\b|\breciprocal\b/i;

/**
 * Returns true when a question statement specifies a required solving method,
 * rounding/output format, proof/verification, comparison, or conditional target
 * that the basic offline shortcut solver cannot guarantee.
 */
export function requiresSpecificMethodOrFormat(text: string): boolean {
  const value = String(text ?? '').trim();
  if (!value) return false;
  return SPECIFIC_METHOD_OR_FORMAT_PATTERN.test(value);
}

export function solveSingleMathLocally(rawLine: string): MathSolution | null {
  const { questionNumber, body } = extractQuestionPrefix(rawLine);
  if (!body) return null;

  if (requiresSpecificMethodOrFormat(body)) {
    const isExplicitTheoryLine =
      /^(?:definition|def\.?|theorem|rule|property|properties|axiom|postulate|lemma|corollary|note)\s*[:\-–—]/i.test(
        body,
      );
    if (isExplicitTheoryLine) {
      const theorySolved = parseTheoryLineLocally(rawLine);
      if (theorySolved) {
        return questionNumber ? { ...theorySolved, questionNumber } : theorySolved;
      }
    }
    return null;
  }

  const clean = normalizeMathInput(body);

  const solved =
    solvePercentage(clean) ||
    solveSqrtExpression(clean) ||
    solveEquation(clean) ||
    solveBinaryFraction(clean) ||
    solveArithmeticBodmas(clean) ||
    solveGeometryProblemLocally(clean) ||
    solveWordProblemLocally(clean) ||
    explainTopicLocally(body) ||
    parseTheoryLineLocally(rawLine);

  if (!solved) return null;
  return questionNumber ? { ...solved, questionNumber } : solved;
}

function detectParentQuestionNumber(rawLine: string): { label: string; instruction: string } | null {
  const trimmed = rawLine.trim();
  const bare = trimmed.match(
    /^(?:Q(?:uestion)?\s*)?(\d+)[.):\-]?\s*(?:solve|evaluate|calculate|compute|simplify|find|answer)?\s*(?:the following)?\s*[:.\-]?$/i,
  );
  if (bare) {
    return { label: `Q${bare[1]}`, instruction: '' };
  }
  // Rich parent instruction headings ending with ":" (e.g. "Q1. Solve by factorisation:", "Q2. Round to 2 decimal places:")
  const rich = trimmed.match(/^(?:Q(?:uestion)?\s*)?(\d+)[.):\-]\s+([^=]{4,140}):$/i);
  if (rich) {
    return { label: `Q${rich[1]}`, instruction: rich[2].trim() };
  }
  return null;
}

function detectStandaloneSubPart(rawLine: string): { subLabel: string; body: string } | null {
  const m = rawLine
    .trim()
    .match(/^(?:\(([a-z]|[ivx]{1,4}|\d+)\)|([a-z]|[ivx]{1,4})[.)])\s*[:\-]?\s*(.+)$/i);
  if (!m) return null;
  const sub = (m[1] || m[2] || '').toLowerCase();
  const body = (m[3] || '').trim();
  if (!sub || !body || /^[=+\-*/^]/.test(body)) return null;
  return { subLabel: sub, body };
}

/**
 * Attempts 100% free local step-by-step solving for supported math lines.
 * Handles nested numbered questions and sub-parts (e.g. "Q1:" + "(a) ..." -> "Q1(a)")
 * and unambiguous school word problems. Returns null when AI reasoning is needed.
 */
export function solveMathLocally(query: string): MathSolution[] | null {
  const trimmedWhole = query.trim();
  if (trimmedWhole && !/[\r\n]/.test(trimmedWhole) && trimmedWhole.includes(';')) {
    const singleWord = solveSingleMathLocally(trimmedWhole);
    if (singleWord) {
      return [singleWord.questionNumber ? singleWord : { ...singleWord, questionNumber: 'Q1' }];
    }
  }

  const rawLines = query
    .split(/\r?\n|;/)
    .map((l) => l.trim())
    .filter((l) => l && !/^---\s+.+?\s+---$/.test(l));

  if (rawLines.length === 0) return null;

  const solved: MathSolution[] = [];
  const exerciseOnlyMode = hasExerciseContent(query);
  const wholeAskedTheory = asksForExampleOrDefinition(query);
  let activeExercise: string | undefined;
  let activeParent: string | null = null;
  let plainIndex = 1;

  for (const line of rawLines) {
    const exerciseHeading = detectExerciseHeading(line);
    if (exerciseHeading) {
      activeExercise = exerciseHeading;
      activeParent = null;
      plainIndex = 1;
      continue;
    }

    // In exercise mode, skip passive textbook definitions/examples unless explicitly asked
    if (exerciseOnlyMode && !wholeAskedTheory && isPassiveTheoryOrExampleLine(line)) {
      continue;
    }

    // Attach a standalone "Example: ..." line directly onto the preceding definition/theory card (non-exercise or when asked)
    const followExMatch = line.match(/^(?:example|ex\.?|e\.?\s*g\.?)\s*[:\-–—]\s*(.+)$/i);
    if (followExMatch) {
      if (exerciseOnlyMode && !wholeAskedTheory) {
        continue;
      }
      if (solved.length > 0 && solved[solved.length - 1].kind === 'topic') {
        const exText = followExMatch[1].trim();
        const prev = solved[solved.length - 1];
        solved[solved.length - 1] = {
          ...prev,
          question: `Example: ${exText}`,
          steps: [
            ...prev.steps.filter((s) => s.lhs !== 'Example'),
            { lhs: 'Example', op: '→', rhs: exText, note: 'Easy example from your file' },
          ],
          answer: exText,
        };
        continue;
      }
    }

    const parent = detectParentQuestionNumber(line);
    if (parent) {
      if (parent.instruction) {
        return null;
      }
      activeParent = parent.label;
      continue;
    }

    const sub = activeParent ? detectStandaloneSubPart(line) : null;
    if (sub && activeParent) {
      if (exerciseOnlyMode && isTheoreticalExerciseQuestion(sub.body)) {
        return null;
      }
      const res = solveSingleMathLocally(sub.body);
      if (!res) return null;
      const sanitizedRes =
        exerciseOnlyMode && !asksForExampleOrDefinition(sub.body)
          ? {
              ...res,
              kind: 'problem' as const,
              definition: undefined,
              definitionUr: undefined,
              explanation: undefined,
              explanationUr: undefined,
              keyFormula: undefined,
            }
          : res;
      solved.push({
        ...sanitizedRes,
        ...(activeExercise ? { exercise: activeExercise } : {}),
        questionNumber: `${activeParent} (${sub.subLabel})`,
      });
      continue;
    }

    if (exerciseOnlyMode && isTheoreticalExerciseQuestion(line)) {
      return null;
    }

    // Split inline sub-parts on the same line (e.g. "Q1. Solve: (a) 2x + 4 = 10  (b) 3y - 1 = 8")
    const parentInlineMatch = line.match(
      /^(?:Q(?:uestion)?\.?\s*(\d+)[.):]?\s+|(\d+)[.):]\s+)(.+)$/i,
    );
    const currentParent: string | null = activeParent;
    const inlineTarget: { parent: string; body: string } = parentInlineMatch
      ? {
          parent: `Q${parentInlineMatch[1] || parentInlineMatch[2]}`,
          body: parentInlineMatch[3].trim(),
        }
      : { parent: currentParent || `Q${plainIndex}`, body: line };
    const inlineSplit = splitInlineSubParts(inlineTarget.body);
    if (inlineSplit && inlineSplit.parts.length >= 2) {
      const isGenericStem =
        !inlineSplit.stem ||
        /^(?:solve|evaluate|calculate|compute|simplify|find|answer)(?:\s+the\s+following)?\s*[:.\-]?$/i.test(
          inlineSplit.stem.trim(),
        );
      if (!isGenericStem) {
        return null;
      }
      activeParent = inlineTarget.parent;
      for (const part of inlineSplit.parts) {
        if (exerciseOnlyMode && isTheoreticalExerciseQuestion(part.body)) {
          return null;
        }
        const partRes = solveSingleMathLocally(part.body);
        if (!partRes) return null;
        const sanitizedPart =
          exerciseOnlyMode && !asksForExampleOrDefinition(part.body)
            ? {
                ...partRes,
                kind: 'problem' as const,
                definition: undefined,
                definitionUr: undefined,
                explanation: undefined,
                explanationUr: undefined,
                keyFormula: undefined,
              }
            : partRes;
        solved.push({
          ...sanitizedPart,
          ...(activeExercise ? { exercise: activeExercise } : {}),
          questionNumber: `${inlineTarget.parent} ${part.partLabel}`,
        });
      }
      if (!parentInlineMatch) plainIndex++;
      continue;
    }

    if (parentInlineMatch) {
      const singleSub = inlineTarget.body.match(/^\(([a-z]|[ivxlc]{1,6})\)\s+(.+)$/i);
      if (singleSub) {
        const subToken = singleSub[1].toLowerCase();
        const subBody = singleSub[2].trim();
        if (subBody && !/^[+\-*/×÷^=]/.test(subBody)) {
          if (exerciseOnlyMode && isTheoreticalExerciseQuestion(subBody)) {
            return null;
          }
          const subRes = solveSingleMathLocally(subBody);
          if (!subRes) return null;
          const sanitizedSub =
            exerciseOnlyMode && !asksForExampleOrDefinition(subBody)
              ? {
                  ...subRes,
                  kind: 'problem' as const,
                  definition: undefined,
                  definitionUr: undefined,
                  explanation: undefined,
                  explanationUr: undefined,
                  keyFormula: undefined,
                }
              : subRes;
          activeParent = inlineTarget.parent;
          solved.push({
            ...sanitizedSub,
            ...(activeExercise ? { exercise: activeExercise } : {}),
            questionNumber: `${inlineTarget.parent} (${subToken})`,
          });
          continue;
        }
      }
    }

    const res = solveSingleMathLocally(line);
    if (!res) return null;

    if (exerciseOnlyMode && res.kind === 'topic' && !asksForExampleOrDefinition(line)) {
      continue;
    }

    const sanitizedRes =
      exerciseOnlyMode && !asksForExampleOrDefinition(line)
        ? {
            ...res,
            kind: 'problem' as const,
            definition: undefined,
            definitionUr: undefined,
            explanation: undefined,
            explanationUr: undefined,
            keyFormula: undefined,
          }
        : res;

    if (sanitizedRes.questionNumber) {
      const baseMatch = sanitizedRes.questionNumber.match(/^Q(\d+)/i);
      if (baseMatch) activeParent = `Q${baseMatch[1]}`;
      solved.push({
        ...sanitizedRes,
        ...(activeExercise ? { exercise: activeExercise } : {}),
      });
    } else {
      solved.push({
        ...sanitizedRes,
        ...(activeExercise ? { exercise: activeExercise } : {}),
        questionNumber: `Q${plainIndex}`,
      });
    }
    plainIndex++;
  }

  if (solved.length === 0) return null;
  const ordered = sortExerciseProblemsByQuestionAndPart(
    solved,
    (p) => p.exercise,
    (p) => p.questionNumber,
  );
  return ordered.map(ensureBilingualSolution);
}
