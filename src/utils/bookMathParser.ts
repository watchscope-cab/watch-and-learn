export type OverStyle = 'bar' | 'vec' | 'ray' | 'line' | 'hat';

export type BookMathNode =
  | { type: 'text'; value: string }
  | { type: 'fraction'; num: string; den: string }
  | { type: 'radical'; index: string | null; radicand: string }
  | { type: 'limit'; operator: string; sub: string }
  | { type: 'integral'; kind: 'int' | 'iint' | 'iiint' | 'oint'; lower?: string; upper?: string }
  | { type: 'bigop'; symbol: '∑' | '∏'; lower?: string; upper?: string }
  | { type: 'evalBracket'; inner: string; lower?: string; upper?: string; bar?: boolean }
  | { type: 'over'; style: OverStyle; content: string }
  | { type: 'sup'; value: string }
  | { type: 'sub'; value: string }
  | { type: 'scriptPair'; sub: string; sup: string };

export const UNICODE_SUB_MAP: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
  '₊': '+',
  '₋': '−',
  '₌': '=',
  '₍': '(',
  '₎': ')',
  'ₐ': 'a',
  'ₑ': 'e',
  'ₕ': 'h',
  'ᵢ': 'i',
  'ⱼ': 'j',
  'ₖ': 'k',
  'ₗ': 'l',
  'ₘ': 'm',
  'ₙ': 'n',
  'ₒ': 'o',
  'ₚ': 'p',
  'ᵣ': 'r',
  'ₛ': 's',
  'ₜ': 't',
  'ᵤ': 'u',
  'ᵥ': 'v',
  'ₓ': 'x',
};

const UNICODE_SUB_CHARS = new Set(Object.keys(UNICODE_SUB_MAP));
const UNICODE_SUB_SRC = Object.keys(UNICODE_SUB_MAP).join('');

const UNICODE_SUP_MAP_LOCAL: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁺': '+',
  '⁻': '−',
  '⁼': '=',
  '⁽': '(',
  '⁾': ')',
  'ᵃ': 'a',
  'ᵇ': 'b',
  'ᶜ': 'c',
  'ᵈ': 'd',
  'ᵉ': 'e',
  'ᶠ': 'f',
  'ᵍ': 'g',
  'ʰ': 'h',
  'ⁱ': 'i',
  'ʲ': 'j',
  'ᵏ': 'k',
  'ˡ': 'l',
  'ᵐ': 'm',
  'ⁿ': 'n',
  'ᵒ': 'o',
  'ᵖ': 'p',
  'ʳ': 'r',
  'ˢ': 's',
  'ᵗ': 't',
  'ᵘ': 'u',
  'ᵛ': 'v',
  'ʷ': 'w',
  'ˣ': 'x',
  'ʸ': 'y',
  'ᶻ': 'z',
};

const UNICODE_SUP_CHARS_LOCAL = new Set(Object.keys(UNICODE_SUP_MAP_LOCAL));

const HAT_CHAR_MAP: Record<string, string> = {
  'â': 'a',
  'ê': 'e',
  'î': 'i',
  'ô': 'o',
  'û': 'u',
  'ĵ': 'j',
  'ŷ': 'y',
  'ẑ': 'z',
};

// Simple LaTeX command -> clean Unicode textbook symbol replacements
const LATEX_SYMBOLS: Array<[RegExp, string]> = [
  [/\\left\s*([()[\]|{}])/g, '$1'],
  [/\\right\s*([()[\]|{}])/g, '$1'],
  [/\\left\s*\./g, ''],
  [/\\right\s*\./g, ''],
  [/\\[,;:!]/g, ' '],
  [/\\quad\b/g, '  '],
  [/\\qquad\b/g, '   '],
  [/\\text\{([^{}]*)\}/g, '$1'],
  [/\\mathrm\{([^{}]*)\}/g, '$1'],
  [/\\operatorname\{([^{}]*)\}/g, '$1'],
  [/\\mathbf\{([^{}]*)\}/g, '$1'],
  [/\\mathit\{([^{}]*)\}/g, '$1'],
  [/\\boldsymbol\{([^{}]*)\}/g, '$1'],
  [/\^\{\\circ\}|\^\\circ(?![a-zA-Z])/g, '°'],
  [/\\circ(?![a-zA-Z])/g, '°'],
  [/\\degree(?![a-zA-Z])/g, '°'],
  [/\\triangle(?![a-zA-Z])/g, '△'],
  [/\\angle(?![a-zA-Z])/g, '∠'],
  [/\\measuredangle(?![a-zA-Z])/g, '∠'],
  [/\\perp(?![a-zA-Z])/g, '⊥'],
  [/\\parallel(?![a-zA-Z])/g, '∥'],
  [/\\cong(?![a-zA-Z])/g, '≅'],
  [/\\simeq(?![a-zA-Z])/g, '≃'],
  [/\\sim(?![a-zA-Z])/g, '∼'],
  [/\\equiv(?![a-zA-Z])/g, '≡'],
  [/\\propto(?![a-zA-Z])/g, '∝'],
  [/\\approx(?![a-zA-Z])/g, '≈'],
  [/\\neq(?![a-zA-Z])|\\ne(?![a-zA-Z])/g, '≠'],
  [/\\leq(?![a-zA-Z])|\\le(?![a-zA-Z])/g, '≤'],
  [/\\geq(?![a-zA-Z])|\\ge(?![a-zA-Z])/g, '≥'],
  [/\\pm(?![a-zA-Z])/g, '±'],
  [/\\mp(?![a-zA-Z])/g, '∓'],
  [/\\times(?![a-zA-Z])/g, '×'],
  [/\\div(?![a-zA-Z])/g, '÷'],
  [/\\cdot(?![a-zA-Z])/g, '·'],
  [/\\infty(?![a-zA-Z])/g, '∞'],
  [/\\to(?![a-zA-Z])|\\rightarrow(?![a-zA-Z])/g, '→'],
  [/\\leftarrow(?![a-zA-Z])/g, '←'],
  [/\\leftrightarrow(?![a-zA-Z])/g, '↔'],
  [/\\Rightarrow(?![a-zA-Z])/g, '⇒'],
  [/\\Leftarrow(?![a-zA-Z])/g, '⇐'],
  [/\\Leftrightarrow(?![a-zA-Z])|\\iff(?![a-zA-Z])/g, '⇔'],
  [/\\implies(?![a-zA-Z])/g, '⇒'],
  [/\\therefore(?![a-zA-Z])/g, '∴'],
  [/\\because(?![a-zA-Z])/g, '∵'],
  [/\\forall(?![a-zA-Z])/g, '∀'],
  [/\\exists(?![a-zA-Z])/g, '∃'],
  [/\\notin(?![a-zA-Z])/g, '∉'],
  [/\\in(?![a-zA-Z])/g, '∈'],
  [/\\subseteq(?![a-zA-Z])/g, '⊆'],
  [/\\subset(?![a-zA-Z])/g, '⊂'],
  [/\\cup(?![a-zA-Z])/g, '∪'],
  [/\\cap(?![a-zA-Z])/g, '∩'],
  [/\\emptyset(?![a-zA-Z])|\\varnothing(?![a-zA-Z])/g, '∅'],
  [/\\partial(?![a-zA-Z])/g, '∂'],
  [/\\nabla(?![a-zA-Z])/g, '∇'],
  [/\\Delta(?![a-zA-Z])/g, 'Δ'],
  [/\\Theta(?![a-zA-Z])/g, 'Θ'],
  [/\\Lambda(?![a-zA-Z])/g, 'Λ'],
  [/\\Sigma(?![a-zA-Z])/g, 'Σ'],
  [/\\Phi(?![a-zA-Z])/g, 'Φ'],
  [/\\Omega(?![a-zA-Z])/g, 'Ω'],
  [/\\Pi(?![a-zA-Z])/g, 'Π'],
  [/\\pi(?![a-zA-Z])/g, 'π'],
  [/\\theta(?![a-zA-Z])/g, 'θ'],
  [/\\alpha(?![a-zA-Z])/g, 'α'],
  [/\\beta(?![a-zA-Z])/g, 'β'],
  [/\\gamma(?![a-zA-Z])/g, 'γ'],
  [/\\delta(?![a-zA-Z])/g, 'δ'],
  [/\\epsilon(?![a-zA-Z])|\\varepsilon(?![a-zA-Z])/g, 'ε'],
  [/\\lambda(?![a-zA-Z])/g, 'λ'],
  [/\\mu(?![a-zA-Z])/g, 'μ'],
  [/\\rho(?![a-zA-Z])/g, 'ρ'],
  [/\\sigma(?![a-zA-Z])/g, 'σ'],
  [/\\tau(?![a-zA-Z])/g, 'τ'],
  [/\\phi(?![a-zA-Z])|\\varphi(?![a-zA-Z])/g, 'φ'],
  [/\\omega(?![a-zA-Z])/g, 'ω'],
  [/\\sum(?![a-zA-Z])/g, '∑'],
  [/\\prod(?![a-zA-Z])/g, '∏'],
  [/\\oint(?![a-zA-Z])/g, '∮'],
  [/\\iiint(?![a-zA-Z])/g, '∭'],
  [/\\iint(?![a-zA-Z])/g, '∬'],
  [/\\int(?![a-zA-Z])/g, '∫'],
  [/\\lim(?![a-zA-Z])/g, 'lim'],
  [/\\(arcsin|arccos|arctan|sinh|cosh|tanh|sin|cos|tan|cot|sec|csc|log|ln|exp|det|max|min|mod|gcd|lcm)(?![a-zA-Z])/g, '$1'],
  [/\\prime(?![a-zA-Z])/g, '′'],
  [/\\dots(?![a-zA-Z])|\\cdots(?![a-zA-Z])|\\ldots(?![a-zA-Z])/g, '…'],
  [/\\mid(?![a-zA-Z])/g, '|'],
  [/\\\|/g, '‖'],
  [/\\\{/g, '{'],
  [/\\\}/g, '}'],
];

/**
 * Normalizes LaTeX commands and wrappers into canonical textbook forms while preserving
 * structured markers (`\frac{a}{b}`, `\sqrt[n]{x}`, `\overline{AB}`, `\vec{a}`, `\hat{i}`, etc.)
 * so `parseBookMath` can render nested textbook elements accurately.
 */
export function normalizeLatexToBookText(raw: string): string {
  let s = String(raw ?? '');
  if (!s) return '';

  // Unwrap display/inline LaTeX math delimiters only when paired
  s = s.replace(/\$\$([\s\S]+?)\$\$/g, '$1');
  s = s.replace(/\\\(([\s\S]+?)\\\)/g, '$1');
  s = s.replace(/\\\[([\s\S]+?)\\\]/g, '$1');
  // Unwrap single $...$ only when it does not look like currency (e.g., "$5 and $10")
  s = s.replace(/\$([^$\n]*?(?:[\\^_=+\-*/]|lim|sin|cos|tan|int|sum|frac|sqrt)[^$\n]*?)\$/g, '$1');

  // Normalize fraction command aliases
  s = s.replace(/\\(?:d|t|c)?frac(?=\s*\{)/g, '\\frac');
  s = s.replace(/\\(?:overline|bar)(?=\s*\{)/g, (m) => (m === '\\bar' ? '\\overline' : m));

  if (s.includes('\\') || s.includes('^{\\circ}')) {
    for (const [re, rep] of LATEX_SYMBOLS) {
      s = s.replace(re, rep);
    }
  }

  return s;
}

function readBalanced(
  text: string,
  openIndex: number,
  openChar: string,
  closeChar: string,
): { content: string; endIndex: number } | null {
  if (openIndex >= text.length || text[openIndex] !== openChar) return null;
  let depth = 0;
  for (let i = openIndex; i < text.length; i++) {
    const ch = text[i];
    if (ch === openChar) depth++;
    else if (ch === closeChar) {
      depth--;
      if (depth === 0) {
        return {
          content: text.slice(openIndex + 1, i).trim(),
          endIndex: i + 1,
        };
      }
    }
  }
  return null;
}

function decodeSubRun(raw: string): string {
  let out = '';
  for (const ch of raw) {
    out += UNICODE_SUB_MAP[ch] ?? ch;
  }
  return out;
}

function decodeSupRun(raw: string): string {
  let out = '';
  for (const ch of raw) {
    out += UNICODE_SUP_MAP_LOCAL[ch] ?? ch;
  }
  return out;
}

function readUnicodeSubRun(text: string, start: number): { value: string; endIndex: number } | null {
  let j = start;
  while (j < text.length && UNICODE_SUB_CHARS.has(text[j])) j++;
  if (j === start) return null;
  return { value: decodeSubRun(text.slice(start, j)), endIndex: j };
}

function readUnicodeSupRun(text: string, start: number): { value: string; endIndex: number } | null {
  let j = start;
  while (j < text.length && UNICODE_SUP_CHARS_LOCAL.has(text[j])) j++;
  if (j === start) return null;
  return { value: decodeSupRun(text.slice(start, j)), endIndex: j };
}

function readScriptAtom(
  text: string,
  start: number,
  marker: '_' | '^',
): { value: string; endIndex: number } | null {
  if (start >= text.length || text[start] !== marker) return null;
  let pos = start + 1;
  while (pos < text.length && text[pos] === ' ') pos++;
  if (pos >= text.length) return null;

  if (text[pos] === '{') {
    const grp = readBalanced(text, pos, '{', '}');
    if (grp && grp.content.length > 0 && grp.content.length <= 48) {
      return { value: grp.content.replace(/->/g, '→'), endIndex: grp.endIndex };
    }
    return null;
  }

  if (text[pos] === '(') {
    const grp = readBalanced(text, pos, '(', ')');
    if (grp && grp.content.length > 0 && grp.content.length <= 48) {
      return { value: grp.content.replace(/->/g, '→'), endIndex: grp.endIndex };
    }
    return null;
  }

  const rest = text.slice(pos);
  // Single number, variable, Greek, or short identifier token for bounds/subscripts
  const m = rest.match(/^(?:[+\-−]?∞|[+\-−]?\d+(?:\.\d+)?(?:\/[a-zA-Z0-9πθ]+)?|[+\-−]?[a-zA-Zπθαβγφω](?:[+\-−](?:\d+|[a-zA-Z0-9]))?)/);
  if (m) {
    let val = m[0];
    // For superscripts, avoid greedily swallowing `-x` when it's `x^2-3`
    if (marker === '^') {
      const tighter = rest.match(/^[+\-−]?(?:∞|\d+(?:\.\d+)?|[a-zA-Zπθ])/);
      if (tighter) val = tighter[0];
    } else {
      const tighter = rest.match(/^(?:cyl|cone|sphere|hemi|rect|tri|max|min|[+\-−]?∞|[+\-−]?\d+(?:\.\d+)?|[a-zA-Zπθαβγφω])/i);
      if (tighter) {
        // Keep short subscript labels like `V_cyl`, `SA_sphere`, `x_1`, `a_n`, `log_10`
        val = tighter[0];
      }
    }
    return {
      value: marker === '^' ? val.replace(/-/g, '−') : val,
      endIndex: pos + val.length,
    };
  }

  return null;
}

/**
 * Reads optional lower and upper limits following `∫`, `∬`, `∭`, `∮`, `∑`, `∏`, `]`, or `|`.
 * Supports Unicode (`∫₁³`, `∑ᵢ₌₁ⁿ`), ASCII (`∫_0^{π/2}`, `∫_a^b`, `∫^b_a`), and mixed forms.
 */
function readOperatorLimits(
  text: string,
  start: number,
): { lower?: string; upper?: string; endIndex: number } {
  let pos = start;
  let lower: string | undefined;
  let upper: string | undefined;

  for (let pass = 0; pass < 2; pass++) {
    let probe = pos;
    // Allow zero whitespace (or single space only before `_`/`^`)
    if (probe < text.length && (text[probe] === '_' || text[probe] === '^')) {
      const marker = text[probe] as '_' | '^';
      const parsed = readScriptAtom(text, probe, marker);
      if (parsed) {
        if (marker === '_' && lower === undefined) {
          lower = parsed.value;
          pos = parsed.endIndex;
          continue;
        }
        if (marker === '^' && upper === undefined) {
          upper = parsed.value;
          pos = parsed.endIndex;
          continue;
        }
      }
    }

    const uSub = readUnicodeSubRun(text, probe);
    if (uSub && lower === undefined) {
      lower = uSub.value;
      pos = uSub.endIndex;
      continue;
    }

    const uSup = readUnicodeSupRun(text, probe);
    if (uSup && upper === undefined) {
      upper = uSup.value;
      pos = uSup.endIndex;
      continue;
    }

    break;
  }

  return { lower, upper, endIndex: pos };
}

function readLimitNode(
  text: string,
  start: number,
): { operator: string; sub: string; endIndex: number } | null {
  if (start > 0 && /[a-zA-Z0-9_]/.test(text[start - 1])) return null;
  const rest = text.slice(start);
  const opMatch = rest.match(/^lim(?![a-zA-Z])/);
  if (!opMatch) return null;

  let pos = start + 3;
  while (pos < text.length && text[pos] === ' ') pos++;
  if (pos >= text.length) return null;

  // 1. `lim_{x→0}` / `lim_{x -> 0}`
  if (text[pos] === '_') {
    const parsed = readScriptAtom(text, pos, '_');
    if (parsed && /→|->|approaches/i.test(parsed.value)) {
      return {
        operator: 'lim',
        sub: parsed.value.replace(/->/g, '→').replace(/\s+/g, ' ').trim(),
        endIndex: parsed.endIndex,
      };
    }
    return null;
  }

  // 2. `lim(x→0)` / `lim(x→c⁻)` / `lim(x -> ∞)`
  if (text[pos] === '(') {
    const grp = readBalanced(text, pos, '(', ')');
    if (grp && /→|->/.test(grp.content) && grp.content.length <= 24) {
      return {
        operator: 'lim',
        sub: grp.content.replace(/->/g, '→').replace(/\s+/g, ' ').trim(),
        endIndex: grp.endIndex,
      };
    }
    return null;
  }

  // 3. `lim x→0` / `lim x -> 2` (plain textbook inline form)
  const bare = text.slice(pos).match(/^([a-zA-Zθ]\s*(?:→|->)\s*[+\-−]?(?:∞|\d+(?:\.\d+)?|[a-zA-Zπθ])(?:[⁺⁻+\-−])?)/);
  if (bare) {
    return {
      operator: 'lim',
      sub: bare[1].replace(/->/g, '→').replace(/\s+/g, ' ').trim(),
      endIndex: pos + bare[0].length,
    };
  }

  return null;
}

function readLatexCommandNode(
  text: string,
  start: number,
): { node: BookMathNode; endIndex: number } | null {
  if (text[start] !== '\\') return null;
  const rest = text.slice(start);

  // \frac{num}{den}
  const fracM = rest.match(/^\\frac\s*\{/);
  if (fracM) {
    const openNum = start + fracM[0].length - 1;
    const numGrp = readBalanced(text, openNum, '{', '}');
    if (numGrp) {
      let denPos = numGrp.endIndex;
      while (denPos < text.length && text[denPos] === ' ') denPos++;
      const denGrp = readBalanced(text, denPos, '{', '}');
      if (denGrp) {
        return {
          node: { type: 'fraction', num: numGrp.content, den: denGrp.content },
          endIndex: denGrp.endIndex,
        };
      }
    }
  }

  // \sqrt[n]{x} or \sqrt{x}
  const sqrtM = rest.match(/^\\sqrt(?:\s*\[([^\]]+)\])?\s*\{/);
  if (sqrtM) {
    const openRad = start + sqrtM[0].length - 1;
    const radGrp = readBalanced(text, openRad, '{', '}');
    if (radGrp) {
      return {
        node: {
          type: 'radical',
          index: sqrtM[1]?.trim() || null,
          radicand: radGrp.content,
        },
        endIndex: radGrp.endIndex,
      };
    }
  }

  // Over-accents: \overline{AB}, \overrightarrow{AB}, \overleftrightarrow{AB}, \vec{a}, \hat{i}
  const overM = rest.match(/^\\(overline|overrightarrow|overleftrightarrow|vec|hat)\s*\{/);
  if (overM) {
    const openGrp = start + overM[0].length - 1;
    const grp = readBalanced(text, openGrp, '{', '}');
    if (grp && grp.content.length > 0 && grp.content.length <= 20) {
      const cmd = overM[1];
      const style: OverStyle =
        cmd === 'overline'
          ? 'bar'
          : cmd === 'overrightarrow'
            ? 'ray'
            : cmd === 'overleftrightarrow'
              ? 'line'
              : cmd === 'hat'
                ? 'hat'
                : 'vec';
      return {
        node: { type: 'over', style, content: grp.content },
        endIndex: grp.endIndex,
      };
    }
  }

  return null;
}

/**
 * Checks whether `[ ... ]` is followed by evaluation limits (e.g. `[x² + x]₁³` or `[F(x)]_a^b`).
 */
function readEvalBracketAt(
  text: string,
  start: number,
): { node: BookMathNode; endIndex: number } | null {
  if (text[start] !== '[') return null;
  const grp = readBalanced(text, start, '[', ']');
  if (!grp || grp.content.length === 0 || grp.content.length > 60) return null;

  const lims = readOperatorLimits(text, grp.endIndex);
  if (lims.lower !== undefined || lims.upper !== undefined) {
    return {
      node: {
        type: 'evalBracket',
        inner: grp.content,
        lower: lims.lower,
        upper: lims.upper,
      },
      endIndex: lims.endIndex,
    };
  }
  return null;
}

/**
 * Parses combining marks (`a⃗`, `AB⃗`, `x̄`, `AB̄`) and precomposed hat unit vectors (`â`, `î`, `ĵ`).
 */
function readOverSymbolAt(
  text: string,
  start: number,
): { node: BookMathNode; endIndex: number } | null {
  const ch = text[start];

  // Precomposed unit vectors like `â` in `â = a / |a|`, `î`, `ĵ`
  if (HAT_CHAR_MAP[ch]) {
    const prev = start > 0 ? text[start - 1] : '';
    const next = start + 1 < text.length ? text[start + 1] : '';
    if (!/[a-zA-Z]/.test(prev) && !/[a-zA-Z]/.test(next)) {
      return {
        node: { type: 'over', style: 'hat', content: HAT_CHAR_MAP[ch] },
        endIndex: start + 1,
      };
    }
  }

  // Combining right arrow above (`\u20D7`) or combining macron/overline (`\u0304`, `\u0305`)
  if (/[A-Za-z]/.test(ch)) {
    let j = start + 1;
    while (j < text.length && /[A-Z]/.test(text[j]) && j - start < 4) {
      // Only grab uppercase cluster if ending in combining mark
      j++;
    }
    const checkPos = text[j] === '\u20D7' || text[j] === '\u0304' || text[j] === '\u0305'
      ? j
      : text[start + 1] === '\u20D7' || text[start + 1] === '\u0304' || text[start + 1] === '\u0305'
        ? start + 1
        : -1;

    if (checkPos > start) {
      const comb = text[checkPos];
      const base = text.slice(start, checkPos);
      const style: OverStyle = comb === '\u20D7' ? 'vec' : 'bar';
      return {
        node: { type: 'over', style, content: base },
        endIndex: checkPos + 1,
      };
    }
  }

  return null;
}

/**
 * Extracts textbook structural operators (LaTeX `\frac`/`\sqrt`/`\overline`/`\vec`/`\hat`,
 * limits `lim(x→0)`/`lim_{x→0}`, integrals `∫₁³`/`∫_a^b`/`∮`, summations/products `∑`/`∏`,
 * evaluation brackets `[F(x)]₁³`, and combining vector/bar accents) BEFORE delegating plain text
 * runs to stacked fraction, radical, subscript, and superscript parsing.
 */
export function parseBookMath(raw: string): BookMathNode[] {
  const text = normalizeLatexToBookText(raw);
  if (!text) return [];

  const nodes: BookMathNode[] = [];
  let buf = '';

  const flush = () => {
    if (buf) {
      nodes.push({ type: 'text', value: buf });
      buf = '';
    }
  };

  let i = 0;
  while (i < text.length) {
    const ch = text[i];

    // 1. LaTeX structured commands (\frac, \sqrt, \overline, \vec, \hat, ...)
    if (ch === '\\') {
      const cmd = readLatexCommandNode(text, i);
      if (cmd) {
        flush();
        nodes.push(cmd.node);
        i = cmd.endIndex;
        continue;
      }
    }

    // 2. Stacked limits: `lim(x→0)`, `lim_{x→0}`, `lim x→2`
    if (ch === 'l') {
      const lim = readLimitNode(text, i);
      if (lim) {
        flush();
        nodes.push({ type: 'limit', operator: lim.operator, sub: lim.sub });
        i = lim.endIndex;
        continue;
      }
    }

    // 3. Integrals with optional stacked lower/upper limits
    if (ch === '∫' || ch === '∬' || ch === '∭' || ch === '∮') {
      const kind =
        ch === '∬' ? 'iint' : ch === '∭' ? 'iiint' : ch === '∮' ? 'oint' : 'int';
      const lims = readOperatorLimits(text, i + 1);
      flush();
      nodes.push({ type: 'integral', kind, lower: lims.lower, upper: lims.upper });
      i = lims.endIndex;
      continue;
    }

    // 4. Big summation / product operators with optional stacked lower/upper limits
    if (ch === '∑' || ch === '∏') {
      const lims = readOperatorLimits(text, i + 1);
      flush();
      nodes.push({ type: 'bigop', symbol: ch, lower: lims.lower, upper: lims.upper });
      i = lims.endIndex;
      continue;
    }

    // 5. Evaluation brackets: `[x² + x]₁³`, `[F(x)]_a^b`
    if (ch === '[') {
      const ev = readEvalBracketAt(text, i);
      if (ev) {
        flush();
        nodes.push(ev.node);
        i = ev.endIndex;
        continue;
      }
    }

    // 6. Combining vector / bar / hat unit vector accents
    if (HAT_CHAR_MAP[ch] || /[A-Za-z]/.test(ch)) {
      const ov = readOverSymbolAt(text, i);
      if (ov) {
        flush();
        nodes.push(ov.node);
        i = ov.endIndex;
        continue;
      }
    }

    buf += ch;
    i++;
  }

  flush();
  return nodes;
}

export type InlineScriptPart =
  | { type: 'text'; value: string }
  | { type: 'sub'; value: string }
  | { type: 'sup'; value: string }
  | { type: 'scriptPair'; sub: string; sup: string };

/**
 * Parses Unicode subscripts (`aₙ`, `x₁`, `log₁₀`), underscore subscripts (`x_1`, `log_2`, `V_cyl`),
 * and adjacent sub+sup pairs (`a₁²`, `xᵢⁿ`, `x_1^2`) so scripts render in crisp textbook alignment.
 */
export function parseBookSubscripts(input: string): InlineScriptPart[] {
  const text = String(input ?? '');
  if (!text) return [];
  if (!text.includes('_') && !new RegExp(`[${UNICODE_SUB_SRC}]`).test(text)) {
    return [{ type: 'text', value: text }];
  }

  const out: InlineScriptPart[] = [];
  let buf = '';

  const flush = () => {
    if (buf) {
      out.push({ type: 'text', value: buf });
      buf = '';
    }
  };

  let i = 0;
  while (i < text.length) {
    const ch = text[i];

    // Unicode subscript run (e.g. `a₁²`, `x₂`, `Sₙ`)
    if (UNICODE_SUB_CHARS.has(ch)) {
      const subRun = readUnicodeSubRun(text, i);
      if (subRun) {
        flush();
        const supAfter = readUnicodeSupRun(text, subRun.endIndex);
        if (supAfter) {
          out.push({ type: 'scriptPair', sub: subRun.value, sup: supAfter.value });
          i = supAfter.endIndex;
          continue;
        }
        const caretAfter = text[subRun.endIndex] === '^' ? readScriptAtom(text, subRun.endIndex, '^') : null;
        if (caretAfter) {
          out.push({ type: 'scriptPair', sub: subRun.value, sup: caretAfter.value });
          i = caretAfter.endIndex;
          continue;
        }
        out.push({ type: 'sub', value: subRun.value });
        i = subRun.endIndex;
        continue;
      }
    }

    // ASCII underscore subscript (e.g. `x_1`, `a_n`, `log_{10}`, `V_cyl`, `x_i^2`)
    if (ch === '_' && i > 0 && /[a-zA-Z0-9)\]|πθ]/.test(text[i - 1])) {
      // Avoid breaking multi-word snake_case identifiers like `my_file_name`
      const prevWordStart = (() => {
        let k = i - 1;
        while (k > 0 && /[a-zA-Z]/.test(text[k - 1])) k--;
        return text.slice(k, i);
      })();
      const isAllowedBase =
        prevWordStart.length <= 2 ||
        /^(?:log|Area|SA|Vol|sin|cos|tan|lim|max|min|det|Var|Cov|Sum|Term)$/i.test(prevWordStart);

      if (isAllowedBase) {
        const subAtom = readScriptAtom(text, i, '_');
        if (subAtom) {
          // Reject trailing `_word_more` chains
          const afterChar = subAtom.endIndex < text.length ? text[subAtom.endIndex] : '';
          if (afterChar !== '_') {
            flush();
            const supAfter = readUnicodeSupRun(text, subAtom.endIndex);
            if (supAfter) {
              out.push({ type: 'scriptPair', sub: subAtom.value, sup: supAfter.value });
              i = supAfter.endIndex;
              continue;
            }
            const caretAfter =
              text[subAtom.endIndex] === '^' ? readScriptAtom(text, subAtom.endIndex, '^') : null;
            if (caretAfter) {
              out.push({ type: 'scriptPair', sub: subAtom.value, sup: caretAfter.value });
              i = caretAfter.endIndex;
              continue;
            }
            out.push({ type: 'sub', value: subAtom.value });
            i = subAtom.endIndex;
            continue;
          }
        }
      }
    }

    buf += ch;
    i++;
  }

  flush();
  return out;
}

export type MathToken = {
  kind: 'plain' | 'italic' | 'func' | 'op' | 'geom';
  value: string;
};

const MATH_FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'cot',
  'sec',
  'csc',
  'cosec',
  'arcsin',
  'arccos',
  'arctan',
  'sinh',
  'cosh',
  'tanh',
  'log',
  'ln',
  'lim',
  'exp',
  'det',
  'tr',
  'max',
  'min',
  'mod',
  'gcd',
  'lcm',
  'hcf',
]);

const GEOM_SYMBOLS = new Set(['△', '∠', '⊥', '∥', '≅', '∼', '≃', '≡']);

const MATH_OP_CHARS = /[=+\-−×÷·±∓≤≥≠≈∝⇒⇐⇔→←↔∴∵]/;

/**
 * Formats ASCII `-` as true textbook minus sign `−` only when clearly used as a math
 * operator (not inside hyphenated English words like `right-angled` or `step-by-step`).
 */
export function formatBookMinus(text: string): string {
  return text
    .replace(/(\s)-(\s)/g, '$1−$2')
    .replace(/(^|[=(\[{,±×÷·→⇒;:\s])-(\d|[a-zA-Zθπ√(])/g, '$1−$2')
    .replace(/(\d|[a-zA-Zθπ°)])-(\d)/g, '$1−$2');
}

/**
 * Tokenizes a plain text run inside math into textbook typography roles:
 * - `italic`: single-letter math variables (when in math context, never English `"a triangle"`),
 *   Greek symbols (`θ`, `α`, `β`, `π`, ...), geometry vertices immediately following `△`/`∠`,
 *   and differential pairs (`dx`, `dy`, `dt`, `du`, `dv`, `dr`, `dθ`).
 * - `func`: upright roman math functions (`sin`, `cos`, `tan`, `log`, `ln`, `lim`, ...).
 * - `geom`: geometry relation/shape symbols (`△`, `∠`, `⊥`, `∥`, `≅`, `∼`).
 * - `op`: mathematical operators & relation glyphs with textbook minus sign.
 * - `plain`: English prose words, units, numbers, punctuation.
 */
export function tokenizeBookTypography(raw: string): MathToken[] {
  if (!raw) return [];
  const text = formatBookMinus(raw);
  const tokens: MathToken[] = [];
  let i = 0;

  const isMathNeighbor = (idx: number): boolean => {
    const ch = idx >= 0 && idx < text.length ? text[idx] : '';
    return /[0-9=+\-−×÷·±∓≤≥≠≈∝⇒⇐⇔→←↔^_(){}[\]|/°′'’.,:;θππαβγδελμρστωφϕΔ∂√∛∜∫∑∏△∠⊥∥≅∼]/.test(ch);
  };

  const peekPrevNonSpace = (idx: number): number => {
    let k = idx - 1;
    while (k >= 0 && text[k] === ' ') k--;
    return k;
  };

  const peekNextNonSpace = (idx: number): number => {
    let k = idx;
    while (k < text.length && text[k] === ' ') k++;
    return k;
  };

  while (i < text.length) {
    const ch = text[i];

    // 1. Geometry symbols (△, ∠, ⊥, ∥, ≅, ∼) — also italicize immediately following vertex letters like `△ABC`, `∠PQR`
    if (GEOM_SYMBOLS.has(ch)) {
      tokens.push({ kind: 'geom', value: ch });
      i++;
      if (ch === '△' || ch === '∠') {
        let j = i;
        while (j < text.length && text[j] === ' ') j++;
        const vMatch = text.slice(j).match(/^([A-Z]{1,4})\b/);
        if (vMatch) {
          if (j > i) tokens.push({ kind: 'plain', value: text.slice(i, j) });
          tokens.push({ kind: 'italic', value: vMatch[1] });
          i = j + vMatch[1].length;
        }
      }
      continue;
    }

    // 2. Word / identifier run
    if (/[a-zA-Z]/.test(ch)) {
      let j = i + 1;
      while (j < text.length && /[a-zA-Z]/.test(text[j])) j++;
      const word = text.slice(i, j);
      const lower = word.toLowerCase();

      if (MATH_FUNCTIONS.has(lower)) {
        tokens.push({ kind: 'func', value: word });
      } else if (/^d[xyztruvθs]$/.test(word)) {
        // Differentials `dx`, `dy`, `dt`, `du`, `dv`, `dr`, `dθ`, `ds` in classic textbook style
        tokens.push({ kind: 'italic', value: word });
      } else if (word.length === 1) {
        const prevIdx = peekPrevNonSpace(i);
        const nextIdx = peekNextNonSpace(j);
        const prevCh = prevIdx >= 0 ? text[prevIdx] : '';
        const nextCh = nextIdx < text.length ? text[nextIdx] : '';
        // Guard English articles/pronouns: `"a triangle"`, `"I solved"`, `"A tower"`
        const nextWord = text.slice(nextIdx).match(/^[a-z]{2,}/);
        const prevWord = prevIdx >= 0 ? text.slice(0, prevIdx + 1).match(/[a-z]{2,}$/i) : null;
        const looksLikeEnglishArticle =
          (word === 'a' || word === 'A' || word === 'I') &&
          Boolean(nextWord) &&
          !MATH_FUNCTIONS.has(nextWord![0].toLowerCase()) &&
          (prevIdx < 0 || Boolean(prevWord) || prevCh === ':' || prevCh === '.');
        const looksLikeUnit =
          (word === 'm' || word === 'g' || word === 'l' || word === 'L' || word === 's' || word === 'h') &&
          i > 0 &&
          text[i - 1] === ' ' &&
          prevIdx >= 0 &&
          /[0-9°]/.test(prevCh) &&
          (!nextCh || !/[=+\-−×÷·^]/.test(nextCh));

        if (!looksLikeEnglishArticle && !looksLikeUnit) {
          const inMath =
            isMathNeighbor(prevIdx) ||
            isMathNeighbor(nextIdx) ||
            (prevIdx >= 0 && /[0-9]/.test(text[i - 1])) ||
            (j < text.length && /[0-9]/.test(text[j])) ||
            (prevCh === '' && (nextCh === '' || nextCh === ',' || nextCh === ':')) ||
            (/[a-zA-Z]/.test(nextCh) && nextIdx === j + 1);
          // Even standalone single letter in short LHS/RHS labels like `c` or `r`
          const standaloneShort = text.trim().length <= 4;
          tokens.push({ kind: inMath || standaloneShort ? 'italic' : 'plain', value: word });
        } else {
          tokens.push({ kind: 'plain', value: word });
        }
      } else {
        tokens.push({ kind: 'plain', value: word });
      }
      i = j;
      continue;
    }

    // 3. Lowercase Greek math symbols (italic in textbook style)
    if (/[θαβγδελμρστωφϕ]/.test(ch)) {
      tokens.push({ kind: 'italic', value: ch });
      i++;
      continue;
    }

    // 4. Math operator glyphs
    if (MATH_OP_CHARS.test(ch)) {
      tokens.push({ kind: 'op', value: ch });
      i++;
      continue;
    }

    // 5. Merge remaining plain characters (digits, spaces, punctuation, °, π)
    let j = i + 1;
    while (
      j < text.length &&
      !GEOM_SYMBOLS.has(text[j]) &&
      !/[a-zA-Zθαβγδελμρστωφϕ]/.test(text[j]) &&
      !MATH_OP_CHARS.test(text[j])
    ) {
      j++;
    }
    tokens.push({ kind: 'plain', value: text.slice(i, j) });
    i = j;
  }

  return tokens;
}

/**
 * Splits a textbook-normalized text around `dθ`, `dx`, etc. — also exposes a clean check
 * so `MathText` can fast-path plain strings with no special math notation.
 */
export function hasBookMathSyntax(text: string): boolean {
  if (!text) return false;
  return (
    text.includes('\\') ||
    /[∫∬∭∮∑∏√∛∜△∠⊥∥≅∼≃≡_^\u20D7\u0304\u0305]/.test(text) ||
    /[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻ°]/.test(text) ||
    new RegExp(`[${UNICODE_SUB_SRC}]`).test(text) ||
    /[âêîôûĵŷẑ]/.test(text) ||
    /\blim(?![a-zA-Z])/.test(text) ||
    /\[[^\]]+\][⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉_^]/.test(text) ||
    /(?:sqrt|cbrt)\s*\(/i.test(text) ||
    /\b(?:sin|cos|tan|cot|sec|csc|log|ln)\b/i.test(text) ||
    /[θαβγδελμρστωφϕπ∂Δ]/.test(text)
  );
}
