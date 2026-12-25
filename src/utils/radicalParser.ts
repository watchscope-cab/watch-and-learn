export type RadicalPart =
  | { type: 'text'; value: string }
  | { type: 'radical'; index: string | null; radicand: string };

const SUP_CHARS = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿᵐˣʸᵏʳ';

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

/**
 * Matches a bare radicand after `√` / `∛` / `∜` (without outer parentheses):
 * - numbers with optional decimals and optional power: `144`, `3.14`, `2²`, `10^3`
 * - single variable/constant with optional power/subscript: `x`, `r²`, `x^2`, `π`, `D`, `x₁`, `ab`?
 *   We allow up to 3-char coefficient+var (e.g. `2a`, `4ac` only when inside parens or single term like `3x`, `ab` inside `√ab`)
 *   Actually for unparenthesized `√`, match `number[var]?[power]?` or `var[power|subscript]?` so `√2x` stays `√2` followed by `x`?
 *   Wait: in `√2 + √3`, `√50`, `√r²`, `√x`, `√D`, `√n`, `√a`, `√π`, `√100`:
 *   matching either `number (with optional power)` OR `single letter/Greek (with optional subscript/power)` is textbook-accurate!
 */
const BARE_POWER_SUFFIX = `(?:\\^(?:\\([^()]{1,20}\\)|\\{[^{}]{1,20}\\}|[+\\-−]?(?:\\d+(?:\\.\\d+)?|[a-zA-Zπθ]))|[${SUP_CHARS}]+)`;
const BARE_RADICAND_RE = new RegExp(
  `^(?:\\d+(?:\\.\\d+)?(?:${BARE_POWER_SUFFIX})?|[a-zA-Zπθ](?:[₀₁₂₃₄₅₆₇₈₉]+)?(?:${BARE_POWER_SUFFIX})?)`,
);

function readRadicalAt(
  text: string,
  start: number,
): { index: string | null; radicand: string; endIndex: number } | null {
  const ch = text[start];

  // Unicode radical symbols: √, ∛, ∜
  if (ch === '√' || ch === '∛' || ch === '∜') {
    const rootIndex = ch === '∛' ? '3' : ch === '∜' ? '4' : null;
    let after = start + 1;
    // Allow optional single space before opening `(` or `{` (e.g. `√ (x + 1)`),
    // but NOT before bare text so `"under √ and"` stays plain text.
    let probe = after;
    while (probe < text.length && text[probe] === ' ') probe++;

    if (probe < text.length && text[probe] === '(') {
      const group = readBalancedGroup(text, probe, '(', ')');
      if (group && group.content.length > 0 && group.content.length <= 120) {
        return { index: rootIndex, radicand: group.content, endIndex: group.endIndex };
      }
      return null;
    }

    if (probe < text.length && text[probe] === '{') {
      const group = readBalancedGroup(text, probe, '{', '}');
      if (group && group.content.length > 0 && group.content.length <= 120) {
        return { index: rootIndex, radicand: group.content, endIndex: group.endIndex };
      }
      return null;
    }

    const rest = text.slice(after);
    const bare = rest.match(BARE_RADICAND_RE);
    if (bare) {
      // Stop bare variable match if immediately followed by another letter (avoid mangling words)
      const endPos = after + bare[0].length;
      if (/^[a-zA-Z]$/.test(bare[0]) && endPos < text.length && /[a-zA-Z]/.test(text[endPos])) {
        // Special textbook case: `√ab` (two lowercase variables multiplied under root)
        if (
          endPos + 1 === text.length ||
          !/[a-zA-Z]/.test(text[endPos + 1])
        ) {
          const twoVar = text.slice(after, endPos + 1);
          if (/^[a-z]{2}$/.test(twoVar)) {
            return { index: rootIndex, radicand: twoVar, endIndex: endPos + 1 };
          }
        }
        return null;
      }
      return { index: rootIndex, radicand: bare[0], endIndex: endPos };
    }
    return null;
  }

  // Word-form functions: `sqrt(...)`, `cbrt(...)`
  if (ch === 's' || ch === 'S' || ch === 'c' || ch === 'C') {
    const prev = start > 0 ? text[start - 1] : '';
    if (/[a-zA-Z0-9_]/.test(prev)) return null;

    const rest = text.slice(start);
    const fnMatch = rest.match(/^(sqrt|cbrt)\s*\(/i);
    if (fnMatch) {
      const openIdx = start + fnMatch[0].length - 1;
      const group = readBalancedGroup(text, openIdx, '(', ')');
      if (group && group.content.length > 0 && group.content.length <= 120) {
        const rootIndex = fnMatch[1].toLowerCase() === 'cbrt' ? '3' : null;
        return { index: rootIndex, radicand: group.content, endIndex: group.endIndex };
      }
    }
  }

  return null;
}

/**
 * Returns true if the character index sits inside a radical group such as
 * `√(...)`, `√{...}`, `∛(...)`, `∜(...)`, `sqrt(...)`, or `cbrt(...)`.
 * Used by the fraction parser so `√(2/3)` stays intact for the radical renderer.
 */
export function isInsideRadicalGroup(text: string, index: number): boolean {
  let i = 0;
  while (i < text.length && i < index) {
    const ch = text[i];
    if (ch === '√' || ch === '∛' || ch === '∜' || ch === 's' || ch === 'S' || ch === 'c' || ch === 'C') {
      const parsed = readRadicalAt(text, i);
      if (parsed && i < index && index < parsed.endIndex) {
        return true;
      }
      if (parsed) {
        i = parsed.endIndex;
        continue;
      }
    }
    i++;
  }
  return false;
}

/**
 * Parses square roots (`√144`, `√2`, `√(b² - 4ac)`, `√(2/3)`, `√r²`, `√{x+1}`, `sqrt(81)`),
 * cube roots (`∛27`, `∛(x³)`, `cbrt(8)`), and fourth roots (`∜16`, `∜(x⁴)`) into structured
 * parts suitable for textbook-style radical rendering with a connected vinculum overbar.
 */
export function parseBookishRadicals(input: string): RadicalPart[] {
  const text = String(input ?? '');
  if (!text) return [];

  const parts: RadicalPart[] = [];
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
    if (ch === '√' || ch === '∛' || ch === '∜' || ch === 's' || ch === 'S' || ch === 'c' || ch === 'C') {
      const parsed = readRadicalAt(text, i);
      if (parsed) {
        flushText();
        parts.push({
          type: 'radical',
          index: parsed.index,
          radicand: parsed.radicand,
        });
        i = parsed.endIndex;
        continue;
      }
    }

    buf += ch;
    i++;
  }

  flushText();
  return parts;
}
