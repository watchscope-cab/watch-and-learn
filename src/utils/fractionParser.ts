import { isInsideExponentGroup } from './exponentParser';
import { isInsideRadicalGroup } from './radicalParser';

export type MathTextPart =
  | { type: 'text'; value: string }
  | { type: 'fraction'; num: string; den: string };

const UNICODE_FRACTIONS: Record<string, [string, string]> = {
  '¼': ['1', '4'],
  '½': ['1', '2'],
  '¾': ['3', '4'],
  '⅐': ['1', '7'],
  '⅑': ['1', '9'],
  '⅒': ['1', '10'],
  '⅓': ['1', '3'],
  '⅔': ['2', '3'],
  '⅕': ['1', '5'],
  '⅖': ['2', '5'],
  '⅗': ['3', '5'],
  '⅘': ['4', '5'],
  '⅙': ['1', '6'],
  '⅚': ['5', '6'],
  '⅛': ['1', '8'],
  '⅜': ['3', '8'],
  '⅝': ['5', '8'],
  '⅞': ['7', '8'],
};

const KNOWN_UNIT_OR_PROSE_PAIRS = new Set([
  'km/h',
  'km/hr',
  'km/min',
  'km/s',
  'm/s',
  'm/min',
  'm/h',
  'm/hr',
  'cm/s',
  'cm/min',
  'mm/s',
  'ft/s',
  'mi/h',
  'mi/hr',
  'kg/m',
  'g/cm',
  'l/s',
  'l/min',
  'rs/kg',
  '$/h',
  '$/hr',
  '$/day',
  'and/or',
  'profit/loss',
  'max/min',
  'min/max',
  'on/off',
  'yes/no',
  'true/false',
  'boys/girls',
  'men/women',
  'a/an',
  'w/o',
  'n/a',
  'i/o',
  'b/w',
  'p/l',
  'pdf/photo',
  'solved/unsolved',
  'day/night',
  'cost/unit',
  'speed/distance',
  'division/multiplication',
  'addition/subtraction',
  'powers/roots',
  'growth/decay',
  'major/minor',
  'groups/teams',
  'sin/cos',
]);

const SUP_CHARS = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿᵐˣʸᵏʳ';
const POWER_SUFFIX = `(?:\\^(?:\\([^()]{1,20}\\)|\\{[^{}]{1,20}\\}|[+\\-−]?(?:\\d+(?:\\.\\d+)?|[a-zA-Zπθ]))|[${SUP_CHARS}]+)`;
const FUNC_CALL_ATOM = `(?:(?:sin|cos|tan|cot|sec|csc|log|ln|det|lim|exp|[fghFPQ])(?:[${SUP_CHARS}₀₁₂₃₄₅₆₇₈₉]+)?\\([^()]{1,24}\\))`;
const ABS_ATOM = `\\|[^|]{1,16}\\|`;
const DIFFERENTIAL_ATOM = `(?:[d∂Δ](?:${POWER_SUFFIX})?[a-zA-Zθ](?:${POWER_SUFFIX})?)`;
const MULTI_PAREN_ATOM = `\\([^()]{1,28}\\)(?:\\([^()]{1,28}\\))+`;
const SINGLE_PAREN_ATOM = `\\([^()]{1,28}\\)!?`;
const FACTORIAL_ATOM = `(?:\\d+|[a-zA-Z])!`;
const RADICAL_ATOM = `(?:[√∛∜](?:\\([^()]{1,24}\\)|[a-zA-Z0-9πθ]+(?:${POWER_SUFFIX})?))`;
const TERM_ATOM = [
  FUNC_CALL_ATOM,
  `(?:${ABS_ATOM})+`,
  DIFFERENTIAL_ATOM,
  FACTORIAL_ATOM,
  RADICAL_ATOM,
  `(?:\\d+(?:\\.\\d+)?${RADICAL_ATOM})`,
  `(?:\\d+(?:\\.\\d+)?[a-zA-Zπθ√][a-zA-Z0-9${SUP_CHARS}^.\\-−]*(?:\\([^()]{1,20}\\))?!?)`,
  `(?:\\d+(?:\\.\\d+)?(?:${POWER_SUFFIX})?)`,
  `(?:[a-zA-Zπθ√∂Δ](?:${POWER_SUFFIX}|[a-zA-Z0-9${SUP_CHARS}^.\\-−]*))`,
].join('|');

const TERM_PART = `${MULTI_PAREN_ATOM}|${SINGLE_PAREN_ATOM}|-?(?:${TERM_ATOM})`;
const DEN_PART = `${MULTI_PAREN_ATOM}|${SINGLE_PAREN_ATOM}|(?:${TERM_ATOM})`;
const FRAC_PATTERN = new RegExp(`(${TERM_PART})\\s*\\/\\s*(${DEN_PART})`, 'g');

const DIFFERENTIAL_RE = /^[d∂Δ](?:[⁰¹²³⁴⁵⁶⁷⁸⁹]+|\^\d+)?[a-zA-Zθ]?(?:[⁰¹²³⁴⁵⁶⁷⁸⁹]+|\^\d+)?$/;
const FUNC_CALL_RE = /^(?:sin|cos|tan|cot|sec|csc|log|ln|det|lim|exp|[fghFPQ])(?:[⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉]+)?\([^()]{1,24}\)$/;
const ABS_TERM_RE = /^(?:\|[^|]{1,16}\|)+$/;
const FACTORIAL_RE = /^(?:\d+|[a-zA-Z])!$/;
const MULTI_PAREN_RE = /^\([^()]+\)(?:\([^()]+\))+$/;
const SIMPLE_POWER_SRC = `(?:\\^(?:\\([^()]{1,20}\\)|\\{[^{}]{1,20}\\}|[+\\-−]?(?:\\d+(?:\\.\\d+)?|[a-zA-Zπθ]))|[${SUP_CHARS}]+)`;
const SUB_CHARS = '₀₁₂₃₄₅₆₇₈₉ₙᵢⱼₖₘᵣ';
const SIMPLE_NUM_RE = new RegExp(`^-?\\d+(?:\\.\\d+)?(?:${SIMPLE_POWER_SRC})?$`);
const SIMPLE_COEFF_VAR_RE = new RegExp(`^-?\\d+(?:\\.\\d+)?[a-zA-Zπθ](?:[${SUB_CHARS}]+)?(?:${SIMPLE_POWER_SRC})?$`);
const SIMPLE_COEFF_MULTI_RE = new RegExp(`^-?\\d+(?:\\.\\d+)?[a-zA-Zπθ]{1,3}(?:[${SUB_CHARS}]+)?$`);
const SIMPLE_SINGLE_VAR_RE = new RegExp(`^-?(?:[a-zA-Zπθ]|[√∛∜](?:\\([^()]{1,24}\\)|[a-zA-Z0-9πθ]+))(?:[${SUB_CHARS}]+)?(?:${SIMPLE_POWER_SRC})?$`);
const SUBSCRIPTED_LABEL_RE = new RegExp(`^[a-zA-Z]{2,8}[${SUB_CHARS}]+(?:${SIMPLE_POWER_SRC})?$`);
const UNIT_NUM_RE = /^(?:km|m|cm|mm|ft|mi|kg|g|l|ml|rs)[²³]?$/i;
const UNIT_DEN_RE = /^(?:h|hr|hrs|s|sec|min|day|kg|m|cm|l)[²³]?$/i;

function unwrapOuterParens(s: string): string {
  const trimmed = s.trim();
  if (!trimmed.startsWith('(') || !trimmed.endsWith(')')) return trimmed;
  let depth = 0;
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed[i] === '(') depth++;
    else if (trimmed[i] === ')') depth--;
    if (depth === 0 && i < trimmed.length - 1) {
      // Closing paren happens before the end (e.g. `(x-3)(x+3)`), so keep both groups intact
      return trimmed;
    }
  }
  return trimmed.slice(1, -1).trim();
}

function isSimpleMathTerm(term: string, isParenthesized: boolean): boolean {
  const t = term.trim();
  if (!t) return false;
  if (isParenthesized) {
    return t.length > 0 && t.length <= 40 && !/[?:;]/.test(t);
  }
  if (MULTI_PAREN_RE.test(t)) return true;
  if (t.endsWith(')!') && t.startsWith('(')) return true;
  if (SIMPLE_NUM_RE.test(t)) return true;
  if (FUNC_CALL_RE.test(t)) return true;
  if (ABS_TERM_RE.test(t)) return true;
  if (FACTORIAL_RE.test(t)) return true;
  if (DIFFERENTIAL_RE.test(t)) return true;
  if (SUBSCRIPTED_LABEL_RE.test(t)) return true;
  if (SIMPLE_COEFF_VAR_RE.test(t) && t.length <= 16) return true;
  if (SIMPLE_COEFF_MULTI_RE.test(t) && t.length <= 8) return true;
  if (SIMPLE_SINGLE_VAR_RE.test(t)) return true;
  return false;
}

function shouldRenderAsFraction(
  rawNum: string,
  rawDen: string,
  fullText: string,
  matchStart: number,
  matchEnd: number,
): boolean {
  // Ignore slashes inside ^(…) / ^{…} exponents or √(…) / sqrt(…) radicals
  const slashRel = fullText.slice(matchStart, matchEnd).indexOf('/');
  if (slashRel >= 0) {
    const slashIdx = matchStart + slashRel;
    if (isInsideExponentGroup(fullText, slashIdx)) return false;
    if (isInsideRadicalGroup(fullText, slashIdx)) return false;
  }
  // Never steal a parenthesized exponent like `(3+1)` from `2^(3+1) / 2^2`
  if (fullText.slice(0, matchStart).trimEnd().endsWith('^')) return false;
  // Ignore URLs like http://
  if (matchStart >= 1 && fullText[matchStart - 1] === ':') return false;
  // Ignore chained slashes like dates (21/12/2026) or double slashes
  const beforeChar = matchStart > 0 ? fullText[matchStart - 1] : '';
  const afterChar = matchEnd < fullText.length ? fullText[matchEnd] : '';
  if (beforeChar === '/' || afterChar === '/') return false;
  if (afterChar === ' ' && fullText.slice(matchEnd).trimStart().startsWith('/')) return false;

  // Reject partial word capture like `ord` from `words/min` or `on` from `person/day`
  if (/[a-zA-Z]/.test(beforeChar) && /^[a-zA-Z]/.test(rawNum.trim())) return false;
  if (/[a-zA-Z]/.test(afterChar) && /[a-zA-Z]$/.test(rawDen.trim())) return false;

  const numTrim = rawNum.trim();
  const denTrim = rawDen.trim();
  const key = `${numTrim.toLowerCase()}/${denTrim.toLowerCase()}`;
  if (KNOWN_UNIT_OR_PROSE_PAIRS.has(key)) return false;

  const numIsSingleParen =
    numTrim.startsWith('(') && numTrim.endsWith(')') && unwrapOuterParens(numTrim) !== numTrim;
  const denIsSingleParen =
    denTrim.startsWith('(') && denTrim.endsWith(')') && unwrapOuterParens(denTrim) !== denTrim;

  const numClean = numIsSingleParen ? unwrapOuterParens(numTrim) : numTrim;
  const denClean = denIsSingleParen ? unwrapOuterParens(denTrim) : denTrim;

  if (!numIsSingleParen && !denIsSingleParen) {
    // Allow differential pairs like dy/dx, d²y/dx², d³/dx³, ∂y/∂x, Δy/Δx
    const isDifferentialPair = DIFFERENTIAL_RE.test(numClean) && DIFFERENTIAL_RE.test(denClean);
    if (!isDifferentialPair) {
      // Reject units like "cm²/s" or "m/s²"
      if (UNIT_NUM_RE.test(numClean) && UNIT_DEN_RE.test(denClean)) {
        return false;
      }
      // Reject bare prose word pairs like "Distance / Time", "profit/loss"
      if (
        !FUNC_CALL_RE.test(numClean) &&
        !FUNC_CALL_RE.test(denClean) &&
        !FACTORIAL_RE.test(numClean) &&
        !FACTORIAL_RE.test(denClean)
      ) {
        if (/^[a-zA-Z]{2,}$/.test(numClean) && /^[a-zA-Z]+$/.test(denClean)) {
          return false;
        }
        if (/^[a-zA-Z]+$/.test(numClean) && /^[a-zA-Z]{2,}$/.test(denClean)) {
          return false;
        }
      }
    }
  }

  // Keep `1 / det A` prose guarded while supporting `1/det(A)` and `a/|a|`
  return isSimpleMathTerm(numClean, numIsSingleParen) && isSimpleMathTerm(denClean, denIsSingleParen);
}

function splitUnicodeFractions(segment: string): MathTextPart[] {
  const out: MathTextPart[] = [];
  let buf = '';
  for (const ch of segment) {
    const mapped = UNICODE_FRACTIONS[ch];
    if (mapped) {
      if (buf) {
        out.push({ type: 'text', value: buf });
        buf = '';
      }
      out.push({ type: 'fraction', num: mapped[0], den: mapped[1] });
    } else {
      buf += ch;
    }
  }
  if (buf) out.push({ type: 'text', value: buf });
  return out;
}

/**
 * Splits a math string into plain text runs and structured stacked fractions
 * (bookish numerator-over-denominator form), including derivatives (`dy/dx`, `d²y/dx²`),
 * factorials (`n! / (n - r)!`), function ratios (`sin(x)/x`, `P(A ∩ B)/P(B)`),
 * norms (`a/|a|`), powers inside fractions (`x²/a²`, `2^(3+1)/2^2`), and Unicode fractions
 * (`½`, `¾`), while preserving units (`km/h`, `m/s²`), dates, URLs, and prose pairs.
 */
export function parseBookishFractions(input: string): MathTextPart[] {
  const text = String(input ?? '');
  if (!text) return [];

  const parts: MathTextPart[] = [];
  let lastIndex = 0;

  FRAC_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = FRAC_PATTERN.exec(text)) !== null) {
    const [fullMatch, rawNum, rawDen] = match;
    const start = match.index;
    const end = start + fullMatch.length;

    if (!shouldRenderAsFraction(rawNum, rawDen, text, start, end)) {
      continue;
    }

    if (start > lastIndex) {
      parts.push(...splitUnicodeFractions(text.slice(lastIndex, start)));
    }

    parts.push({
      type: 'fraction',
      num: unwrapOuterParens(rawNum),
      den: unwrapOuterParens(rawDen),
    });

    lastIndex = end;
  }

  if (lastIndex < text.length) {
    parts.push(...splitUnicodeFractions(text.slice(lastIndex)));
  }

  return parts;
}
