/**
 * Pure helper utilities for converting raw PDF / OCR math text into crisp
 * textbook-style writing (Unicode superscripts, subscripts, roots, operators,
 * ligature repair, and clean punctuation spacing) while keeping `/` and `-`
 * compatible with MathText stacked fractions and the offline math solver.
 */

const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
  '−': '⁻',
  '=': '⁼',
  '(': '⁽',
  ')': '⁾',
  n: 'ⁿ',
  i: 'ⁱ',
  x: 'ˣ',
  y: 'ʸ',
  m: 'ᵐ',
  k: 'ᵏ',
  r: 'ʳ',
};

const SUBSCRIPT_MAP: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  '+': '₊',
  '-': '₋',
  '−': '₋',
  '=': '₌',
  '(': '₍',
  ')': '₎',
  a: 'ₐ',
  e: 'ₑ',
  h: 'ₕ',
  i: 'ᵢ',
  j: 'ⱼ',
  k: 'ₖ',
  l: 'ₗ',
  m: 'ₘ',
  n: 'ₙ',
  o: 'ₒ',
  p: 'ₚ',
  r: 'ᵣ',
  s: 'ₛ',
  t: 'ₜ',
  u: 'ᵤ',
  v: 'ᵥ',
  x: 'ₓ',
};

export function toSuperscriptIfPossible(raw: string): string | null {
  const clean = String(raw || '').trim();
  if (!clean || clean.length > 8) return null;
  let out = '';
  for (const ch of clean) {
    const mapped = SUPERSCRIPT_MAP[ch];
    if (!mapped) return null;
    out += mapped;
  }
  return out;
}

export function toSubscriptIfPossible(raw: string): string | null {
  const clean = String(raw || '').trim();
  if (!clean || clean.length > 8) return null;
  let out = '';
  for (const ch of clean) {
    const mapped = SUBSCRIPT_MAP[ch];
    if (!mapped) return null;
    out += mapped;
  }
  return out;
}

/**
 * Formats extracted textbook PDF or OCR text into clean book-style math writing.
 * Safe for both prose headings and math expressions.
 */
export function formatBookStyleWriting(rawText: string): string {
  if (!rawText || typeof rawText !== 'string') return '';

  let text = rawText
    .replace(/\r\n/g, '\n')
    // Repair common PDF ligatures
    .replace(/\uFB00/g, 'ff')
    .replace(/\uFB01/g, 'fi')
    .replace(/\uFB02/g, 'fl')
    .replace(/\uFB03/g, 'ffi')
    .replace(/\uFB04/g, 'ffl')
    // Normalize smart quotes and unicode dashes for consistency
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, '-')
    // Rejoin hyphenated English words broken across line breaks ("equa-\ntion" -> "equation")
    .replace(/([A-Za-z])-\n([a-z])/g, '$1$2')
    // Repair common LaTeX commands if a PDF/OCR carries them
    .replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, (_, num: string, den: string) => {
      const n = num.trim();
      const d = den.trim();
      const wrapN = /[+\-\s]/.test(n) ? `(${n})` : n;
      const wrapD = /[+\-\s]/.test(d) ? `(${d})` : d;
      return `${wrapN}/${wrapD}`;
    })
    .replace(/\\sqrt\s*\[3\]\s*\{([^{}]+)\}/g, '∛($1)')
    .replace(/\\sqrt\s*\{([^{}]+)\}/g, '√($1)')
    .replace(/\\times\b/g, '×')
    .replace(/\\div\b/g, '÷')
    .replace(/\\pm\b/g, '±')
    .replace(/\\leq?\b/g, '≤')
    .replace(/\\geq?\b/g, '≥')
    .replace(/\\neq?\b/g, '≠')
    .replace(/\\approx\b/g, '≈')
    .replace(/\\infty\b/g, '∞')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\alpha\b/g, 'α')
    .replace(/\\beta\b/g, 'β')
    .replace(/\\gamma\b/g, 'γ')
    .replace(/\\degree\b/g, '°')
    .replace(/\\cdot\b/g, '·')
    .replace(/\\rightarrow\b|\\to\b/g, '→')
    // Function-style radicals -> crisp radical symbols
    .replace(/\bcbrt\s*\(([^()]+)\)/gi, '∛($1)')
    .replace(/\bsqrt\s*\(([^()]+)\)/gi, '√($1)')
    // ASCII relational & arithmetic operators -> book-style symbols
    .replace(/\+\s*\/\s*-|\+-(?=\s|$|\(|[0-9A-Za-z√∛])/g, '±')
    .replace(/<=/g, '≤')
    .replace(/>=/g, '≥')
    .replace(/!=/g, '≠')
    .replace(/->/g, '→')
    .replace(/([A-Za-z0-9)\]])\s*\*\s*([A-Za-z0-9(\[])/g, '$1 × $2')
    .replace(/(\d+(?:\.\d+)?)\s*\^\s*o\b/gi, '$1°')
    .replace(/(\d+(?:\.\d+)?)\s*deg(?:rees?)?\b/gi, '$1°')
    // Convert braced/simple exponents (x^{2}, x^2, 10^-3, x^n) into crisp superscripts
    .replace(/([A-Za-z0-9)\]])\s*\^\s*\{([^{}]+)\}/g, (match, base: string, exp: string) => {
      const sup = toSuperscriptIfPossible(exp);
      return sup ? `${base}${sup}` : match;
    })
    .replace(/([A-Za-z0-9)\]])\s*\^\s*([-+]?[0-9]+|[nijkrmxy])\b/g, (match, base: string, exp: string) => {
      const sup = toSuperscriptIfPossible(exp);
      return sup ? `${base}${sup}` : match;
    })
    // Convert simple subscripts (a_{12}, x_1, T_n) into crisp subscripts without touching snake_case words
    .replace(/\b([A-Za-z])\s*_\s*\{([^{}]+)\}/g, (match, base: string, sub: string) => {
      const mapped = toSubscriptIfPossible(sub);
      return mapped ? `${base}${mapped}` : match;
    })
    .replace(/\b([A-Za-z])_(\d{1,3}|[nijkrmx])\b/g, (match, base: string, sub: string) => {
      const mapped = toSubscriptIfPossible(sub);
      return mapped ? `${base}${mapped}` : match;
    })
    // Clean spacing inside brackets and before punctuation
    .replace(/\(\s+([A-Za-z0-9ivxIVX]+)\s+\)/g, '($1)')
    .replace(/[ \t]+([.,;:!?%])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ');

  return text
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .trim();
}
