import type { ReactNode } from 'react';
import { parseBookishFractions } from '../utils/fractionParser';
import { parseBookishExponents } from '../utils/exponentParser';
import { parseBookishRadicals } from '../utils/radicalParser';

interface MathTextProps {
  text: string;
  className?: string;
}

const MAX_RENDER_DEPTH = 3;

function hasAnyRadical(text: string): boolean {
  if (!/[√∛∜]|(?:sqrt|cbrt)\s*\(/i.test(text)) return false;
  return parseBookishRadicals(text).some((p) => p.type === 'radical');
}

function renderRadicalNode(
  index: string | null,
  radicand: string,
  key: string,
  depth: number,
): ReactNode {
  const inner =
    depth >= MAX_RENDER_DEPTH
      ? renderExponents(radicand, `${key}-re`, true, depth + 1)
      : renderMathFlow(radicand, `${key}-rf`, true, depth + 1);

  return (
    <span
      key={key}
      data-testid="bookish-radical"
      className="inline-flex items-stretch align-middle mx-[0.06em] whitespace-nowrap"
    >
      {index && (
        <sup
          data-testid="bookish-radical-index"
          className="text-[0.58em] leading-none font-semibold self-start mt-[0.14em] -mr-[0.26em] pr-[0.04em] select-none"
        >
          {index}
        </sup>
      )}
      <span className="sr-only">
        {index === '3' ? '∛(' : index === '4' ? '∜(' : '√('}
      </span>
      <svg
        aria-hidden="true"
        viewBox="0 0 12 24"
        preserveAspectRatio="none"
        className="w-[0.68em] min-w-[0.58em] shrink-0 self-stretch text-current overflow-hidden"
      >
        <polyline
          points="0.8,14.2 3.3,12.2 6.8,22.8 11.9,0.75"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="miter"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="border-t-[1.5px] border-current pt-[0.08em] px-[0.16em] -ml-px leading-[1.15] inline-flex items-center">
        {inner}
      </span>
      <span className="sr-only">)</span>
    </span>
  );
}

function renderRadicalsAndExponents(
  segment: string,
  keyPrefix: string,
  nested = false,
  depth = 0,
): ReactNode {
  if (!segment) return null;
  if (depth < MAX_RENDER_DEPTH && /[√∛∜]|(?:sqrt|cbrt)\s*\(/i.test(segment)) {
    const radParts = parseBookishRadicals(segment);
    if (radParts.some((p) => p.type === 'radical')) {
      const nodes: ReactNode[] = [];
      for (let idx = 0; idx < radParts.length; idx++) {
        const part = radParts[idx];
        const next = radParts[idx + 1];
        if (part.type === 'text' && next && next.type === 'radical') {
          const coeffMatch = part.value.match(/^(.*?)(\d+(?:\.\d+)?|[+\-−])$/s);
          if (coeffMatch) {
            const [, prefix, coeff] = coeffMatch;
            if (prefix) {
              nodes.push(
                <span key={`${keyPrefix}-rt-${idx}`}>
                  {renderExponents(prefix, `${keyPrefix}-rt-${idx}`, nested, depth)}
                </span>,
              );
            }
            nodes.push(
              <span key={`${keyPrefix}-rg-${idx}`} className="whitespace-nowrap">
                {coeff}
                {renderRadicalNode(next.index, next.radicand, `${keyPrefix}-r-${idx + 1}`, depth)}
              </span>,
            );
            idx++;
            continue;
          }
        }
        if (part.type === 'text') {
          nodes.push(
            <span key={`${keyPrefix}-rt-${idx}`}>
              {renderExponents(part.value, `${keyPrefix}-rt-${idx}`, nested, depth)}
            </span>,
          );
        } else {
          nodes.push(
            renderRadicalNode(part.index, part.radicand, `${keyPrefix}-r-${idx}`, depth),
          );
        }
      }
      return nodes;
    }
  }
  return renderExponents(segment, keyPrefix, nested, depth);
}

function renderFractionNode(
  num: string,
  den: string,
  key: string,
  nested = false,
  depth = 0,
): ReactNode {
  return (
    <span
      key={key}
      data-testid="bookish-fraction"
      className={
        nested
          ? 'inline-flex flex-col items-center justify-center align-middle leading-[1.02] mx-[0.08em] text-[0.88em] -my-[0.22em]'
          : 'inline-flex flex-col items-center justify-center align-middle leading-[1.08] mx-[0.14em] text-[0.82em] -my-[0.28em]'
      }
    >
      <span className="w-full text-center px-[0.22em] pb-[0.06em] border-b-[1.5px] border-current whitespace-nowrap">
        {renderRadicalsAndExponents(num, `${key}-n`, true, depth + 1)}
      </span>
      <span className="sr-only">/</span>
      <span className="w-full text-center px-[0.22em] pt-[0.08em] whitespace-nowrap">
        {renderRadicalsAndExponents(den, `${key}-d`, true, depth + 1)}
      </span>
    </span>
  );
}

function renderSupContent(value: string, key: string, nested: boolean, depth: number): ReactNode {
  if (!nested && value.includes('/')) {
    const innerParts = parseBookishFractions(value);
    if (innerParts.some((p) => p.type === 'fraction')) {
      return innerParts.map((part, idx) =>
        part.type === 'text' ? (
          <span key={`${key}-it-${idx}`}>
            {renderRadicalsAndExponents(part.value, `${key}-it-${idx}`, true, depth + 1)}
          </span>
        ) : (
          renderFractionNode(part.num, part.den, `${key}-if-${idx}`, true, depth + 1)
        ),
      );
    }
  }
  if (depth < MAX_RENDER_DEPTH && hasAnyRadical(value)) {
    return renderRadicalsAndExponents(value, `${key}-sr`, true, depth + 1);
  }
  return value;
}

function renderExponents(
  segment: string,
  keyPrefix: string,
  nested = false,
  depth = 0,
): ReactNode {
  const expParts = parseBookishExponents(segment);
  if (expParts.length === 0) return null;
  if (!expParts.some((p) => p.type === 'sup')) return segment;

  return expParts.map((part, idx) => {
    if (part.type === 'text') {
      return <span key={`${keyPrefix}-t-${idx}`}>{part.value}</span>;
    }
    return (
      <sup
        key={`${keyPrefix}-s-${idx}`}
        data-testid="bookish-exponent"
        className="inline-block text-[0.68em] leading-none align-[0.44em] ml-[0.03em] mr-[0.04em] font-semibold tracking-tight whitespace-nowrap"
      >
        <span className="sr-only">^</span>
        {renderSupContent(part.value, `${keyPrefix}-sc-${idx}`, nested, depth)}
      </sup>
    );
  });
}

function renderMathFlow(
  text: string,
  keyPrefix: string,
  nested = false,
  depth = 0,
): ReactNode {
  const parts = parseBookishFractions(text);
  if (parts.length === 0) return null;

  return parts.map((part, idx) => {
    if (part.type === 'text') {
      return (
        <span key={`${keyPrefix}-t-${idx}`}>
          {renderRadicalsAndExponents(part.value, `${keyPrefix}-t-${idx}`, nested, depth)}
        </span>
      );
    }
    return renderFractionNode(part.num, part.den, `${keyPrefix}-f-${idx}`, nested, depth);
  });
}

/**
 * Renders mathematical text in textbook style:
 * - Stacked fractions (numerator over horizontal bar over denominator)
 * - Raised superscript powers and exponents (caret notation like `2^(3+4)`, `x^2`, `2^{-3}`
 *   and Unicode superscripts like `2⁵`, `aⁿ⁻ʳ`, `eᵏˣ`)
 * - Radical signs with connected horizontal vinculum overbars (`√144`, `√(b² - 4ac)`,
 *   `√(2/3)`, `sqrt(81)`, `∛27`, `∜16`), while leaving units like km/h intact.
 */
export function MathText({ text, className }: MathTextProps) {
  const parts = parseBookishFractions(text);

  if (parts.length === 0) return null;
  const hasFraction = parts.some((p) => p.type === 'fraction');
  const hasExponent = parts.some(
    (p) => p.type === 'text' && parseBookishExponents(p.value).some((ep) => ep.type === 'sup'),
  );
  const hasRadical = parts.some((p) => p.type === 'text' && hasAnyRadical(p.value));

  if (!hasFraction && !hasExponent && !hasRadical) {
    return className ? <span className={className}>{text}</span> : <>{text}</>;
  }

  return <span className={className}>{renderMathFlow(text, 'm', false, 0)}</span>;
}
