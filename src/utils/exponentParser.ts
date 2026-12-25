export type ExponentPart =
  | { type: 'text'; value: string }
  | { type: 'sup'; value: string };

const UNICODE_SUP_MAP: Record<string, string> = {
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
  'ᴬ': 'A',
  'ᴮ': 'B',
  'ᴰ': 'D',
  'ᴱ': 'E',
  'ᴳ': 'G',
  'ᴴ': 'H',
  'ᴵ': 'I',
  'ᴶ': 'J',
  'ᴷ': 'K',
  'ᴸ': 'L',
  'ᴹ': 'M',
  'ᴺ': 'N',
  'ᴼ': 'O',
  'ᴾ': 'P',
  'ᴿ': 'R',
  'ᵀ': 'T',
  'ᵁ': 'U',
  'ⱽ': 'V',
  'ᵂ': 'W',
};

const UNICODE_SUP_CHARS = new Set(Object.keys(UNICODE_SUP_MAP));

const VALID_BASE_CHAR = /[a-zA-Z0-9)\]πθϕ√₀₁₂₃₄₅₆₇₈₉'’]/;

function hasValidSpacedBase(buf: string): boolean {
  const trimmed = buf.trimEnd();
  if (!trimmed) return false;
  const last = trimmed[trimmed.length - 1];
  if (/[0-9)\]πθϕ₀₁₂₃₄₅₆₇₈₉]/.test(last)) return true;
  // Single variable letter (reject multi-letter words like "press ^ key")
  if (/[a-zA-Z]/.test(last)) {
    const prev = trimmed.length >= 2 ? trimmed[trimmed.length - 2] : '';
    return !/[a-zA-Z]/.test(prev);
  }
  return false;
}

function readBalancedGroup(
  text: string,
  openIndex: number,
  openChar: string,
  closeChar: string,
): { content: string; endIndex: number } | null {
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

function readCaretExponent(text: string, caretIndex: number): { value: string; endIndex: number } | null {
  let after = caretIndex + 1;
  while (after < text.length && text[after] === ' ') after++;
  if (after >= text.length) return null;

  const ch = text[after];
  if (ch === '(') {
    const group = readBalancedGroup(text, after, '(', ')');
    if (group && group.content.length > 0 && group.content.length <= 36) {
      return { value: group.content, endIndex: group.endIndex };
    }
    return null;
  }

  if (ch === '{') {
    const group = readBalancedGroup(text, after, '{', '}');
    if (group && group.content.length > 0 && group.content.length <= 36) {
      return { value: group.content, endIndex: group.endIndex };
    }
    return null;
  }

  const rest = text.slice(after);
  // Match signed/unsigned numbers (stops before trailing variables, e.g. x^2y -> x², y)
  const numMatch = rest.match(/^([+\-−]?\d+(?:\.\d+)?)/);
  if (numMatch) {
    return { value: numMatch[1].replace(/-/g, '−'), endIndex: after + numMatch[1].length };
  }

  // Match single variable letter (with optional sign), e.g. a^m, b^y, e^-x
  const varMatch = rest.match(/^([+\-−]?[a-zA-Zπθ])/);
  if (varMatch) {
    return { value: varMatch[1].replace(/-/g, '−'), endIndex: after + varMatch[1].length };
  }

  return null;
}

/**
 * Returns true if the character index sits inside a `^(...)` or `^{...}` exponent group,
 * so outer fraction parsing can leave e.g. `x^(1/2)` intact for the exponent renderer.
 */
export function isInsideExponentGroup(text: string, index: number): boolean {
  let parenDepth = 0;
  let braceDepth = 0;
  const powerParenDepths: number[] = [];
  const powerBraceDepths: number[] = [];

  for (let i = 0; i < index && i < text.length; i++) {
    const ch = text[i];
    if (ch === '(') {
      parenDepth++;
      if (i > 0 && text[i - 1] === '^') {
        powerParenDepths.push(parenDepth);
      }
    } else if (ch === ')') {
      if (powerParenDepths.length > 0 && powerParenDepths[powerParenDepths.length - 1] === parenDepth) {
        powerParenDepths.pop();
      }
      if (parenDepth > 0) parenDepth--;
    } else if (ch === '{') {
      braceDepth++;
      if (i > 0 && text[i - 1] === '^') {
        powerBraceDepths.push(braceDepth);
      }
    } else if (ch === '}') {
      if (powerBraceDepths.length > 0 && powerBraceDepths[powerBraceDepths.length - 1] === braceDepth) {
        powerBraceDepths.pop();
      }
      if (braceDepth > 0) braceDepth--;
    }
  }

  return powerParenDepths.length > 0 || powerBraceDepths.length > 0;
}

/**
 * Parses caret exponents (`2^3`, `a^(m+n)`, `2^{n-1}`, `x^-2`, `x^2y`, `)^T`)
 * and Unicode superscript runs (`2⁵`, `aⁿ⁻ʳ`, `eᵏˣ`, `9.8 m/s²`) into structured parts
 * suitable for textbook-style `<sup>` rendering.
 */
export function parseBookishExponents(input: string): ExponentPart[] {
  const text = String(input ?? '');
  if (!text) return [];

  const parts: ExponentPart[] = [];
  let buf = '';

  const flushText = () => {
    if (buf) {
      parts.push({ type: 'text', value: buf });
      buf = '';
    }
  };

  let i = 0;
  while (i < text.length) {
    const ch = text[i];

    // 1. Caret exponent (direct `2^3` or spaced math `2 ^ 3` / `2 ^ (3 + 1)`)
    if (ch === '^' && i > 0) {
      const directBase = VALID_BASE_CHAR.test(text[i - 1]);
      const spacedBase = text[i - 1] === ' ' && hasValidSpacedBase(buf);
      if (directBase || spacedBase) {
        const parsed = readCaretExponent(text, i);
        if (parsed) {
          if (spacedBase) {
            buf = buf.trimEnd();
          }
          flushText();
          parts.push({ type: 'sup', value: parsed.value });
          i = parsed.endIndex;
          continue;
        }
      }
    }

    // 2. Contiguous Unicode superscript run
    if (UNICODE_SUP_CHARS.has(ch)) {
      let sup = '';
      let j = i;
      while (j < text.length && UNICODE_SUP_CHARS.has(text[j])) {
        sup += UNICODE_SUP_MAP[text[j]];
        j++;
      }
      flushText();
      parts.push({ type: 'sup', value: sup });
      i = j;
      continue;
    }

    buf += ch;
    i++;
  }

  flushText();
  return parts;
}

/**
 * Converts already HTML-escaped math text so powers and exponents render as
 * textbook `<sup>...</sup>` tags in exported MS Word documents.
 */
export function formatBookishExponentsHtml(escapedText: string): string {
  const parts = parseBookishExponents(escapedText);
  if (!parts.some((p) => p.type === 'sup')) return escapedText;
  return parts
    .map((part) => {
      if (part.type === 'text') return part.value;
      return `<sup style="font-size:70%; vertical-align:super; line-height:0;">${part.value}</sup>`;
    })
    .join('');
}
