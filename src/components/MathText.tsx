import type { ReactNode } from 'react';
import {
  hasBookMathSyntax,
  parseBookMath,
  parseBookSubscripts,
  tokenizeBookTypography,
  type BookMathNode,
  type OverStyle,
} from '../utils/bookMathParser';
import { parseBookishFractions } from '../utils/fractionParser';
import { parseBookishExponents } from '../utils/exponentParser';
import { parseBookishRadicals } from '../utils/radicalParser';

interface MathTextProps {
  text: string;
  className?: string;
}

const MAX_RENDER_DEPTH = 4;

function hasAnyRadical(text: string): boolean {
  if (!/[√∛∜]|(?:sqrt|cbrt)\s*\(/i.test(text)) return false;
  return parseBookishRadicals(text).some((p) => p.type === 'radical');
}

const URDU_RUN_RE = /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+(?:\s+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+)*)/g;

function wrapUrduNastaliq(text: string, keyPrefix: string): ReactNode {
  if (!/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text)) {
    return text;
  }
  const parts = text.split(URDU_RUN_RE);
  return parts.map((part, i) => {
    if (!part) return null;
    if (/^[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(part)) {
      return (
        <span key={`${keyPrefix}-ur-${i}`} lang="ur" className="font-urdu-inline">
          {part}
        </span>
      );
    }
    return <span key={`${keyPrefix}-tx-${i}`}>{part}</span>;
  });
}

function renderTypography(text: string, keyPrefix: string, forceMath = false): ReactNode {
  if (!text) return null;
  const tokens = tokenizeBookTypography(text);
  if (tokens.length === 0) return null;
  if (tokens.length === 1 && tokens[0].kind === 'plain') {
    return wrapUrduNastaliq(tokens[0].value, keyPrefix);
  }

  return tokens.map((tok, idx) => {
    const key = `${keyPrefix}-tk-${idx}`;
    if (tok.kind === 'italic') {
      return (
        <span key={key} className="font-math-book book-math-var">
          {tok.value}
        </span>
      );
    }
    if (tok.kind === 'func') {
      return (
        <span key={key} className="font-math-book book-math-func">
          {tok.value}
        </span>
      );
    }
    if (tok.kind === 'geom') {
      return (
        <span key={key} className="font-math-book book-math-geom">
          {tok.value}
        </span>
      );
    }
    if (tok.kind === 'op') {
      return (
        <span key={key} className="font-math-book book-math-op">
          {tok.value}
        </span>
      );
    }
    if (forceMath) {
      return (
        <span key={key} className="font-math-book">
          {wrapUrduNastaliq(tok.value, key)}
        </span>
      );
    }
    return <span key={key}>{wrapUrduNastaliq(tok.value, key)}</span>;
  });
}

function renderOverNode(
  style: OverStyle,
  content: string,
  key: string,
  depth: number,
): ReactNode {
  const inner = renderTypography(content, `${key}-ov`, true);

  if (style === 'bar') {
    return (
      <span
        key={key}
        data-testid="bookish-over"
        data-style="bar"
        className="font-math-book inline-flex flex-col items-center leading-none align-baseline mx-[0.04em]"
      >
        <span
          aria-hidden="true"
          className="w-full h-[1.3px] bg-current mb-[0.06em] rounded-full"
        />
        <span className="leading-[1.05] px-[0.04em]">{inner}</span>
      </span>
    );
  }

  if (style === 'hat') {
    return (
      <span
        key={key}
        data-testid="bookish-over"
        data-style="hat"
        className="font-math-book relative inline-flex flex-col items-center leading-none align-baseline mx-[0.04em]"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 12 5"
          className="w-[0.68em] h-[0.28em] -mb-[0.05em] text-current"
          fill="none"
        >
          <path
            d="M1.2 4.2 L6 1 L10.8 4.2"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="leading-[1.05]">{inner}</span>
      </span>
    );
  }

  // `vec`, `ray`, or `line` over-arrows
  const isDouble = style === 'line';
  return (
    <span
      key={key}
      data-testid="bookish-over"
      data-style={style}
      className="font-math-book inline-flex flex-col items-center leading-none align-baseline mx-[0.05em]"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 6"
        preserveAspectRatio="none"
        className="w-full min-w-[0.82em] h-[0.34em] mb-[0.02em] text-current overflow-visible"
        fill="none"
      >
        <line
          x1={isDouble ? 2 : 1}
          y1="3"
          x2="22"
          y2="3"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <polyline
          points="18.2,0.8 22.8,3 18.2,5.2"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {isDouble && (
          <polyline
            points="5.8,0.8 1.2,3 5.8,5.2"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <span className="leading-[1.05] px-[0.05em]">
        {depth >= MAX_RENDER_DEPTH ? inner : renderBookFlow(content, `${key}-ovi`, true, depth + 1)}
      </span>
    </span>
  );
}

function renderIntegralNode(
  kind: 'int' | 'iint' | 'iiint' | 'oint',
  lower: string | undefined,
  upper: string | undefined,
  key: string,
  depth: number,
): ReactNode {
  const count = kind === 'iiint' ? 3 : kind === 'iint' ? 2 : 1;
  const hasLimits = Boolean(lower || upper);

  const glyphSvg = (idx: number) => (
    <svg
      key={`${key}-ig-${idx}`}
      aria-hidden="true"
      viewBox="0 0 18 44"
      className={`h-[2.05em] w-[0.72em] shrink-0 text-current ${idx > 0 ? '-ml-[0.34em]' : ''}`}
      fill="none"
    >
      {/* Classic tapered textbook integral curve */}
      <path
        d="M14.4 5.2 C14.4 2.8 12.6 2.1 11.4 3.1 C10.2 4.1 9.8 6.8 9.4 11.8 L8.1 31.8 C7.7 37.2 7.1 39.8 5.8 40.9 C4.5 41.9 2.6 41.2 2.6 38.8"
        stroke="currentColor"
        strokeWidth="2.35"
        strokeLinecap="round"
      />
      <circle cx="14.5" cy="5.4" r="1.5" fill="currentColor" />
      <circle cx="2.5" cy="38.6" r="1.5" fill="currentColor" />
      {kind === 'oint' && (
        <ellipse
          cx="8.8"
          cy="22"
          rx="4.6"
          ry="4.6"
          stroke="currentColor"
          strokeWidth="1.35"
        />
      )}
    </svg>
  );

  const srText =
    kind === 'oint'
      ? '∮'
      : kind === 'iiint'
        ? '∭'
        : kind === 'iint'
          ? '∬'
          : '∫';

  return (
    <span
      key={key}
      data-testid="bookish-integral"
      className="font-math-book inline-flex items-center align-middle mx-[0.08em] leading-none"
    >
      <span className="sr-only">{srText}</span>
      <span className="inline-flex items-center">
        {Array.from({ length: count }, (_, idx) => glyphSvg(idx))}
      </span>
      {hasLimits && (
        <span className="inline-flex flex-col justify-between self-stretch py-[0.04em] -ml-[0.06em] mr-[0.14em] text-[0.6em] leading-[1.05] text-left">
          <span className="whitespace-nowrap pl-[0.14em]">
            {upper ? renderBookFlow(upper, `${key}-iu`, true, depth + 1) : '\u00A0'}
          </span>
          <span className="whitespace-nowrap -ml-[0.22em]">
            {lower ? renderBookFlow(lower, `${key}-il`, true, depth + 1) : '\u00A0'}
          </span>
        </span>
      )}
      {!hasLimits && <span className="w-[0.1em]" aria-hidden="true" />}
    </span>
  );
}

function renderLimitNode(
  operator: string,
  sub: string,
  key: string,
  depth: number,
): ReactNode {
  return (
    <span
      key={key}
      data-testid="bookish-limit"
      className="font-math-book inline-flex flex-col items-center justify-center align-middle leading-[1.0] mx-[0.14em] -my-[0.2em]"
    >
      <span className="text-[0.98em] font-medium tracking-[0.01em] px-[0.08em] leading-[1.05]">
        {operator}
      </span>
      <span className="text-[0.6em] leading-[1.05] whitespace-nowrap mt-[0.06em]">
        {depth >= MAX_RENDER_DEPTH
          ? renderTypography(sub, `${key}-ls`, true)
          : renderBookFlow(sub, `${key}-ls`, true, depth + 1)}
      </span>
    </span>
  );
}

function renderBigOpNode(
  symbol: '∑' | '∏',
  lower: string | undefined,
  upper: string | undefined,
  key: string,
  depth: number,
): ReactNode {
  return (
    <span
      key={key}
      data-testid="bookish-bigop"
      className="font-math-book inline-flex flex-col items-center justify-center align-middle leading-none mx-[0.14em] -my-[0.34em]"
    >
      {upper && (
        <span className="text-[0.58em] leading-[1.02] whitespace-nowrap mb-[0.04em]">
          {renderBookFlow(upper, `${key}-bu`, true, depth + 1)}
        </span>
      )}
      <span className="text-[1.52em] font-normal leading-[0.88] px-[0.05em]">
        {symbol}
      </span>
      {lower && (
        <span className="text-[0.58em] leading-[1.02] whitespace-nowrap mt-[0.06em]">
          {renderBookFlow(lower, `${key}-bl`, true, depth + 1)}
        </span>
      )}
    </span>
  );
}

function renderEvalBracketNode(
  inner: string,
  lower: string | undefined,
  upper: string | undefined,
  key: string,
  depth: number,
): ReactNode {
  return (
    <span
      key={key}
      data-testid="bookish-eval-bracket"
      className="font-math-book inline-flex items-stretch align-middle mx-[0.08em]"
    >
      <span
        aria-hidden="true"
        className="w-[0.32em] border-l-[1.6px] border-t-[1.6px] border-b-[1.6px] border-current mr-[0.1em]"
      />
      <span className="sr-only">[</span>
      <span className="inline-flex items-center py-[0.08em] px-[0.08em]">
        {renderBookFlow(inner, `${key}-ev`, true, depth + 1)}
      </span>
      <span className="sr-only">]</span>
      <span
        aria-hidden="true"
        className="w-[0.32em] border-r-[1.6px] border-t-[1.6px] border-b-[1.6px] border-current ml-[0.1em]"
      />
      {(upper || lower) && (
        <span className="inline-flex flex-col justify-between self-stretch py-[0.06em] ml-[0.12em] text-[0.62em] leading-[1.0] text-left">
          <span className="whitespace-nowrap -mt-[0.04em]">
            {upper ? renderBookFlow(upper, `${key}-eu`, true, depth + 1) : '\u00A0'}
          </span>
          <span className="whitespace-nowrap -mb-[0.04em]">
            {lower ? renderBookFlow(lower, `${key}-el`, true, depth + 1) : '\u00A0'}
          </span>
        </span>
      )}
    </span>
  );
}

function renderRadicalNode(
  index: string | null,
  radicand: string,
  key: string,
  depth: number,
): ReactNode {
  const inner =
    depth >= MAX_RENDER_DEPTH
      ? renderScriptsAndTypography(radicand, `${key}-re`, true, depth + 1)
      : renderBookFlow(radicand, `${key}-rf`, true, depth + 1);

  return (
    <span
      key={key}
      data-testid="bookish-radical"
      className="font-math-book inline-flex items-stretch align-middle mx-[0.06em] whitespace-nowrap"
    >
      {index && (
        <sup
          data-testid="bookish-radical-index"
          className="text-[0.58em] leading-none font-semibold self-start mt-[0.12em] -mr-[0.28em] pr-[0.04em] select-none"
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
        className="w-[0.66em] min-w-[0.56em] shrink-0 self-stretch text-current overflow-hidden"
      >
        <polyline
          points="0.7,14.4 3.2,12.3 6.8,22.9 11.9,0.75"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.55"
          strokeLinecap="round"
          strokeLinejoin="miter"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="border-t-[1.45px] border-current pt-[0.07em] px-[0.16em] -ml-px leading-[1.16] inline-flex items-center">
        {inner}
      </span>
      <span className="sr-only">)</span>
    </span>
  );
}

function renderRadicalsAndScripts(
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
                  {renderScriptsAndTypography(prefix, `${keyPrefix}-rt-${idx}`, nested, depth)}
                </span>,
              );
            }
            nodes.push(
              <span key={`${keyPrefix}-rg-${idx}`} className="whitespace-nowrap">
                {renderTypography(coeff, `${keyPrefix}-rc-${idx}`, true)}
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
              {renderScriptsAndTypography(part.value, `${keyPrefix}-rt-${idx}`, nested, depth)}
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
  return renderScriptsAndTypography(segment, keyPrefix, nested, depth);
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
          ? 'font-math-book inline-flex flex-col items-center justify-center align-middle leading-[1.04] mx-[0.09em] text-[0.84em] -my-[0.24em]'
          : 'font-math-book inline-flex flex-col items-center justify-center align-middle leading-[1.08] mx-[0.15em] text-[0.86em] -my-[0.3em]'
      }
    >
      <span className="w-full text-center px-[0.24em] pb-[0.06em] border-b-[1.35px] border-current whitespace-nowrap">
        {depth >= MAX_RENDER_DEPTH
          ? renderRadicalsAndScripts(num, `${key}-n`, true, depth + 1)
          : renderBookFlow(num, `${key}-n`, true, depth + 1)}
      </span>
      <span className="sr-only">/</span>
      <span className="w-full text-center px-[0.24em] pt-[0.07em] whitespace-nowrap">
        {depth >= MAX_RENDER_DEPTH
          ? renderRadicalsAndScripts(den, `${key}-d`, true, depth + 1)
          : renderBookFlow(den, `${key}-d`, true, depth + 1)}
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
            {renderRadicalsAndScripts(part.value, `${key}-it-${idx}`, true, depth + 1)}
          </span>
        ) : (
          renderFractionNode(part.num, part.den, `${key}-if-${idx}`, true, depth + 1)
        ),
      );
    }
  }
  if (depth < MAX_RENDER_DEPTH && hasAnyRadical(value)) {
    return renderRadicalsAndScripts(value, `${key}-sr`, true, depth + 1);
  }
  return renderTypography(value, `${key}-st`, true);
}

function renderExponents(
  segment: string,
  keyPrefix: string,
  nested = false,
  depth = 0,
): ReactNode {
  const expParts = parseBookishExponents(segment);
  if (expParts.length === 0) return null;
  if (!expParts.some((p) => p.type === 'sup')) {
    return renderTypography(segment, keyPrefix, nested);
  }

  return expParts.map((part, idx) => {
    if (part.type === 'text') {
      return (
        <span key={`${keyPrefix}-t-${idx}`}>
          {renderTypography(part.value, `${keyPrefix}-t-${idx}`, nested)}
        </span>
      );
    }
    return (
      <sup
        key={`${keyPrefix}-s-${idx}`}
        data-testid="bookish-exponent"
        className="font-math-book inline-block text-[0.68em] leading-none relative -top-[0.38em] align-baseline ml-[0.02em] mr-[0.03em] font-semibold tracking-tight whitespace-nowrap"
      >
        <span className="sr-only">^</span>
        {renderSupContent(part.value, `${keyPrefix}-sc-${idx}`, nested, depth)}
      </sup>
    );
  });
}

function renderScriptsAndTypography(
  segment: string,
  keyPrefix: string,
  nested = false,
  depth = 0,
): ReactNode {
  const subParts = parseBookSubscripts(segment);
  if (subParts.length === 0) return null;
  const hasSubOrPair = subParts.some((p) => p.type === 'sub' || p.type === 'scriptPair');
  if (!hasSubOrPair) {
    return renderExponents(segment, keyPrefix, nested, depth);
  }

  return subParts.map((part, idx) => {
    const key = `${keyPrefix}-sp-${idx}`;
    if (part.type === 'text') {
      return <span key={key}>{renderExponents(part.value, key, nested, depth)}</span>;
    }
    if (part.type === 'sub') {
      return (
        <sub
          key={key}
          data-testid="bookish-subscript"
          className="font-math-book inline-block text-[0.66em] leading-none align-[-0.24em] ml-[0.02em] mr-[0.04em] font-medium whitespace-nowrap"
        >
          {renderTypography(part.value, `${key}-sub`, true)}
        </sub>
      );
    }
    if (part.type === 'scriptPair') {
      return (
        <span
          key={key}
          data-testid="bookish-script-pair"
          className="font-math-book inline-flex flex-col justify-between align-middle leading-[0.88] text-[0.64em] -my-[0.28em] ml-[0.02em] mr-[0.05em] text-left whitespace-nowrap"
        >
          <span data-testid="bookish-exponent" className="font-semibold">
            {renderSupContent(part.sup, `${key}-sup`, true, depth + 1)}
          </span>
          <span data-testid="bookish-subscript" className="font-medium mt-[0.06em]">
            {renderTypography(part.sub, `${key}-sub`, true)}
          </span>
        </span>
      );
    }
    return null;
  });
}

function renderInlineTextAndFractions(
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
          {renderRadicalsAndScripts(part.value, `${keyPrefix}-t-${idx}`, nested, depth)}
        </span>
      );
    }
    return renderFractionNode(part.num, part.den, `${keyPrefix}-f-${idx}`, nested, depth);
  });
}

function renderBookNode(
  node: BookMathNode,
  key: string,
  nested: boolean,
  depth: number,
): ReactNode {
  switch (node.type) {
    case 'text':
      return (
        <span key={key}>
          {renderInlineTextAndFractions(node.value, key, nested, depth)}
        </span>
      );
    case 'fraction':
      return renderFractionNode(node.num, node.den, key, nested, depth);
    case 'radical':
      return renderRadicalNode(node.index, node.radicand, key, depth);
    case 'limit':
      return renderLimitNode(node.operator, node.sub, key, depth);
    case 'integral':
      return renderIntegralNode(node.kind, node.lower, node.upper, key, depth);
    case 'bigop':
      return renderBigOpNode(node.symbol, node.lower, node.upper, key, depth);
    case 'evalBracket':
      return renderEvalBracketNode(node.inner, node.lower, node.upper, key, depth);
    case 'over':
      return renderOverNode(node.style, node.content, key, depth);
    case 'sup':
      return (
        <sup
          key={key}
          data-testid="bookish-exponent"
          className="font-math-book inline-block text-[0.68em] leading-none relative -top-[0.38em] align-baseline ml-[0.02em] mr-[0.03em] font-semibold"
        >
          {renderSupContent(node.value, key, nested, depth)}
        </sup>
      );
    case 'sub':
      return (
        <sub
          key={key}
          data-testid="bookish-subscript"
          className="font-math-book inline-block text-[0.66em] leading-none align-[-0.24em]"
        >
          {renderTypography(node.value, key, true)}
        </sub>
      );
    case 'scriptPair':
      return (
        <span
          key={key}
          data-testid="bookish-script-pair"
          className="font-math-book inline-flex flex-col justify-between align-middle leading-[0.88] text-[0.64em] -my-[0.28em]"
        >
          <span>{renderSupContent(node.sup, `${key}-sup`, true, depth + 1)}</span>
          <span>{renderTypography(node.sub, `${key}-sub`, true)}</span>
        </span>
      );
  }
}

function renderBookFlow(
  text: string,
  keyPrefix: string,
  nested = false,
  depth = 0,
): ReactNode {
  if (!text) return null;
  if (depth >= MAX_RENDER_DEPTH) {
    return renderInlineTextAndFractions(text, keyPrefix, nested, depth);
  }

  const nodes = parseBookMath(text);
  if (nodes.length === 0) return null;
  return nodes.map((node, idx) => renderBookNode(node, `${keyPrefix}-n-${idx}`, nested, depth));
}

/**
 * Renders mathematical text in true printed-textbook style:
 * - Stacked fractions (`a/b`, `\frac{a}{b}`, `dy/dx`, `d²y/dx²`, `sin(x)/x`)
 * - Tall integral signs with upper/lower limits (`∫₁³`, `∫₀²`, `∫_a^b`, `∮`)
 * - Stacked limit operators (`lim(x→0)`, `lim_{x→c⁻}`, `\lim_{x \to \infty}`)
 * - Large summation/product operators (`∑_{i=1}^n`, `∏_{k=1}^n`)
 * - Tall evaluation brackets with stacked limits (`[x² + x]₁³`, `[F(x)]_a^b`)
 * - Overbars, vector arrows, rays, lines, and unit-vector hats (`\overline{AB}`, `\vec{a}`, `â`, `AB⃗`)
 * - Lowered subscripts and tight stacked sub+sup pairs (`aₙ`, `x₁²`, `log₁₀(x)`)
 * - Radical signs with connected vinculum overbars (`√144`, `√(b² - 4ac)`, `\sqrt[3]{27}`)
 * - Authentic STIX serif italicization for variables/Greek symbols and upright roman for functions (`sin`, `cos`, `tan`, `log`, `ln`).
 */
export function MathText({ text, className }: MathTextProps) {
  const safe = String(text ?? '');
  if (!safe) return null;

  const hasFraction = safe.includes('/') || /[¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/.test(safe);
  const hasRichMath = hasFraction || hasBookMathSyntax(safe);
  if (!hasRichMath) {
    // Still render clean textbook typography when equations contain `=`, `+`, `-`, `×`, `−`, etc.
    if (/[=+×÷·±∓≤≥≠≈⇒⇔→]|\s-\s/.test(safe)) {
      return (
        <span className={className ? `font-math-book ${className}` : 'font-math-book'}>
          {renderTypography(safe, 'm', false)}
        </span>
      );
    }
    return className ? <span className={className}>{safe}</span> : <>{safe}</>;
  }

  return (
    <span className={className ? `font-math-book ${className}` : 'font-math-book'}>
      {renderBookFlow(safe, 'm', false, 0)}
    </span>
  );
}
