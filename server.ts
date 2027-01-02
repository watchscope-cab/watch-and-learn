import express from 'express';
import path from 'path';
import { createHash } from 'crypto';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mammoth from 'mammoth';
import { GoogleGenAI } from '@google/genai';

function normalizeSelectedClassLevel(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 12) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const match = value.trim().match(/^(?:class\s*)?(\d{1,2})$/i);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed >= 1 && parsed <= 12) return parsed;
    }
  }
  return null;
}

function buildClassSolveInstruction(classLevel: number): string {
  if (classLevel <= 3) {
    return `TARGET CLASS: Class ${classLevel} (Early Primary). Use very short, gentle sentences and simple everyday words. Show counting, place value, basic addition/subtraction/multiplication/division, and elementary shapes step-by-step without algebra variables or advanced formulas.`;
  }
  if (classLevel <= 5) {
    return `TARGET CLASS: Class ${classLevel} (Primary). Solve strictly at Class ${classLevel} textbook level using simple words and clear line-by-line arithmetic, factors/HCF/LCM, fractions, decimals, basic percentages, unitary method, and simple perimeter/area. Avoid high-school algebra unless the question explicitly asks for it.`;
  }
  if (classLevel <= 8) {
    return `TARGET CLASS: Class ${classLevel} (Middle School). Solve strictly at Class ${classLevel} textbook level with clean step-by-step working for integers, ratios, proportions, percentages, commercial math, basic algebra, linear equations, and middle-school geometry. Keep notes simple and clear for a Class ${classLevel} student.`;
  }
  if (classLevel <= 10) {
    return `TARGET CLASS: Class ${classLevel} (Matric / Secondary). Solve strictly at Class ${classLevel} board-exam textbook level using proper standard formulas, algebraic factorization, quadratics, logarithms, matrices, theorems, trigonometry, and geometry proofs with neat downward steps suitable for full exam marks.`;
  }
  return `TARGET CLASS: Class ${classLevel} (Intermediate / Higher Secondary). Solve strictly at Class ${classLevel} textbook and board-exam level with accurate notation, clear intermediate steps, justifications, and exact simplified/radical/symbolic answers suitable for Class ${classLevel} exams (functions, vectors, complex numbers, matrices, sequences, limits, calculus, conics, probability).`;
}

function asksForExampleOrDefinition(rawText: string): boolean {
  const text = String(rawText || '').trim();
  if (!text) return false;
  return (
    /\b(?:define|defining)\b/i.test(text) ||
    /\b(?:give|show|write|provide|include|add|state|explain|with|using|list|need|want|please|plz)\b[^.\n]{0,40}\b(?:definitions?|examples?)\b/i.test(
      text,
    ) ||
    /\b(?:definitions?|examples?)\s+(?:and|&|with)\s+(?:definitions?|examples?)\b/i.test(text) ||
    /\b(?:meaning|concept)\s+of\b/i.test(text) ||
    /\bwhat\s+(?:is|are)\s+(?:meant\s+by|(?:a|an)\s+(?!number\b|sum\b|value\b|digit\b|fraction\b|percent\b|percentage\b|angle\b|triangle\b|side\b|length\b|width\b|height\b|radius\b|area\b|perimeter\b|volume\b|product\b|quotient\b|remainder\b|total\b)[a-z])/i.test(
      text,
    ) ||
    /^(?:definition|def\.?|example|examples)\s+(?:of|for)\s+[a-z]/im.test(text) ||
    /\b(?:with|and)\s+(?:an?\s+|two\s+|three\s+|\d+\s+)?examples?\b/i.test(text)
  );
}

function hasExerciseContent(rawText: string): boolean {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return false;
  const hasExerciseHeading = lines.some((l) =>
    /^(?:(?:chapter|unit)\s+(?:no\.?\s*)?\d+(?:\.\d+)?\s*[-:·,]?\s*)?(?:exercise|ex\.?|practice\s+set|practice\s+exercise|review\s+exercise|revision\s+exercise|miscellaneous\s+exercise|chapter\s+test|worksheet|try\s+these|try\s+this)\b/i.test(
      l,
    ),
  );
  const hasQuestionLines = lines.some((l) =>
    /^(?:q(?:uestion)?\s*\d+|\d+\s*[.)]|\([a-zivx]{1,4}\)\s+)/i.test(l),
  );
  return hasExerciseHeading || (hasQuestionLines && lines.length >= 2);
}

function explicitlyRequestsDefinitionsOrExamples(rawText: string): boolean {
  const text = String(rawText || '').trim();
  if (!text) return false;
  if (!hasExerciseContent(text)) {
    return asksForExampleOrDefinition(text);
  }
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const instructionLines = lines.filter(
    (l) =>
      !/^(?:(?:chapter|unit)\s+(?:no\.?\s*)?\d+(?:\.\d+)?\s*[-:·,]?\s*)?(?:exercise|ex\.?|practice\s+set|practice\s+exercise|review\s+exercise|revision\s+exercise|miscellaneous\s+exercise|chapter\s+test|worksheet|try\s+these|try\s+this)\b/i.test(
        l,
      ) && !/^(?:q(?:uestion)?\.?\s*\d+|\d+\s*[.)]|\([a-zivx]{1,4}\)\s+)/i.test(l),
  );
  return instructionLines.some((l) => asksForExampleOrDefinition(l));
}

function detectExerciseOnlyText(rawText: string): boolean {
  if (!hasExerciseContent(rawText)) return false;
  return !explicitlyRequestsDefinitionsOrExamples(rawText);
}

function isUnrequestedExampleOrDefLabel(label: string): boolean {
  return /^(?:(?:solved|worked|practice|illustrative|extra|sample|additional)\s+)?(?:example|ex\.?|illustration|def\.?|definition|theorem|corollary|lemma|property|concept|rule|note|remark|tip|summary|key\s+points?|remember|try\s+these|formula)\b/i.test(
    String(label || '').trim(),
  );
}

const SERVER_ROMAN_MAP: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100 };

function serverRomanToNumber(token: string): number | null {
  const s = token.toLowerCase();
  if (!/^[ivxlc]+$/.test(s)) return null;
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const cur = SERVER_ROMAN_MAP[s[i]] || 0;
    const next = SERVER_ROMAN_MAP[s[i + 1]] || 0;
    total += cur < next ? -cur : cur;
  }
  return total > 0 ? total : null;
}

function parseQuestionPartServer(rawLabel: string | undefined | null, fallbackIndex = 0): {
  parentKey: string;
  parentLabel: string;
  partLabel: string | null;
  displayLabel: string;
} {
  const clean = String(rawLabel ?? '').trim().replace(/\s+/g, ' ');
  if (!clean) {
    const label = `Q${fallbackIndex + 1}`;
    return { parentKey: label, parentLabel: label, partLabel: null, displayLabel: label };
  }
  const docPrefixMatch = clean.match(/^(D\d+\s*[·•]\s*)(.+)$/i);
  if (docPrefixMatch) {
    const docPrefix = docPrefixMatch[1].replace(/\s+/g, '');
    const inner = parseQuestionPartServer(docPrefixMatch[2], fallbackIndex);
    return {
      parentKey: `${docPrefix.toLowerCase()}${inner.parentKey}`,
      parentLabel: `${docPrefix}${inner.parentLabel}`,
      partLabel: inner.partLabel,
      displayLabel: `${docPrefix}${inner.displayLabel}`,
    };
  }
  const qPartMatch = clean.match(
    /^(?:Q(?:uestion)?\.?\s*)?(\d+)[.:]?\s*(?:\(\s*([a-z]|[ivxlc]{1,6}|\d+)\s*\)|([a-z])\s*)$/i,
  );
  if (qPartMatch) {
    const parentLabel = `Q${qPartMatch[1]}`;
    const partLabel = `(${(qPartMatch[2] || qPartMatch[3] || '').toLowerCase()})`;
    return { parentKey: parentLabel, parentLabel, partLabel, displayLabel: `${parentLabel} ${partLabel}` };
  }
  const qOnlyMatch = clean.match(/^(?:Q(?:uestion)?\.?\s*)(\d+)[.:]?$/i);
  if (qOnlyMatch) {
    const parentLabel = `Q${qOnlyMatch[1]}`;
    return { parentKey: parentLabel, parentLabel, partLabel: null, displayLabel: parentLabel };
  }
  const partOnlyMatch = clean.match(/^\(\s*([a-z]|[ivxlc]{1,6}|\d+)\s*\)$/i);
  if (partOnlyMatch) {
    const partLabel = `(${partOnlyMatch[1].toLowerCase()})`;
    return { parentKey: partLabel, parentLabel: partLabel, partLabel, displayLabel: partLabel };
  }
  const namedPartMatch = clean.match(
    /^([A-Za-z][A-Za-z\s]*?\s*\d+)[.:]?\s*\(\s*([a-z]|[ivxlc]{1,6}|\d+)\s*\)$/i,
  );
  if (namedPartMatch) {
    const parentLabel = namedPartMatch[1].trim().replace(/\s+/g, ' ');
    const partLabel = `(${namedPartMatch[2].toLowerCase()})`;
    return {
      parentKey: parentLabel.toLowerCase(),
      parentLabel,
      partLabel,
      displayLabel: `${parentLabel} ${partLabel}`,
    };
  }
  return { parentKey: clean.toLowerCase(), parentLabel: clean, partLabel: null, displayLabel: clean };
}

function orderProblemsByQuestionAndPartServer<
  T extends { exercise?: string; questionNumber?: string },
>(items: T[]): T[] {
  if (items.length <= 1) return items;
  const exOrder: string[] = [];
  const exBuckets = new Map<
    string,
    Array<{ item: T; originalIdx: number; parsed: ReturnType<typeof parseQuestionPartServer> }>
  >();
  items.forEach((item, originalIdx) => {
    const exKey = (item.exercise || '').trim().toLowerCase();
    if (!exBuckets.has(exKey)) {
      exOrder.push(exKey);
      exBuckets.set(exKey, []);
    }
    exBuckets.get(exKey)!.push({
      item,
      originalIdx,
      parsed: parseQuestionPartServer(item.questionNumber, originalIdx),
    });
  });

  const getRank = (partLabel: string | null) => {
    if (!partLabel) return { kind: 0, num: 0 };
    const t = partLabel.replace(/[()]/g, '').trim().toLowerCase();
    if (/^\d+$/.test(t)) return { kind: 1, num: Number(t) };
    if (/^[a-z]$/.test(t)) return { kind: 2, num: t.charCodeAt(0) - 96 };
    const r = serverRomanToNumber(t);
    if (r !== null) return { kind: 3, num: r };
    return { kind: 4, num: 0 };
  };

  const out: T[] = [];
  for (const exKey of exOrder) {
    const bucket = exBuckets.get(exKey)!;
    const firstPos = new Map<string, number>();
    const parentNum = new Map<string, number | null>();
    const parentRoman = new Map<string, boolean>();
    for (const entry of bucket) {
      if (!firstPos.has(entry.parsed.parentKey)) {
        firstPos.set(entry.parsed.parentKey, entry.originalIdx);
        const nm = entry.parsed.parentKey.match(/^(?:d\d+[·•])?q(\d+)$/i);
        parentNum.set(entry.parsed.parentKey, nm ? Number(nm[1]) : null);
      }
      const tok = (entry.parsed.partLabel || '').replace(/[()]/g, '').trim().toLowerCase();
      if (tok.length >= 2 && serverRomanToNumber(tok) !== null) {
        parentRoman.set(entry.parsed.parentKey, true);
      }
    }
    const sorted = [...bucket].sort((a, b) => {
      if (a.parsed.parentKey !== b.parsed.parentKey) {
        const an = parentNum.get(a.parsed.parentKey) ?? null;
        const bn = parentNum.get(b.parsed.parentKey) ?? null;
        if (an !== null && bn !== null && an !== bn) return an - bn;
        return (firstPos.get(a.parsed.parentKey) ?? a.originalIdx) - (firstPos.get(b.parsed.parentKey) ?? b.originalIdx);
      }
      if (parentRoman.get(a.parsed.parentKey)) {
        const ar = a.parsed.partLabel ? serverRomanToNumber(a.parsed.partLabel.replace(/[()]/g, '')) : null;
        const br = b.parsed.partLabel ? serverRomanToNumber(b.parsed.partLabel.replace(/[()]/g, '')) : null;
        if (ar !== null && br !== null) return ar - br;
      }
      const ra = getRank(a.parsed.partLabel);
      const rb = getRank(b.parsed.partLabel);
      if (ra.kind !== rb.kind) return ra.kind - rb.kind;
      if (ra.num !== rb.num) return ra.num - rb.num;
      return a.originalIdx - b.originalIdx;
    });
    for (const entry of sorted) out.push(entry.item);
  }
  return out;
}

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

let cachedAiClient: GoogleGenAI | null = null;
let cachedApiKey = '';
let hydrogenCooldownUntil = 0;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  if (!cachedAiClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAiClient;
}

const CACHE_MAX = 64;
const MAX_BATCH_FILES = 10;

interface SolvePayload {
  problems: unknown[];
  warnings?: string[];
}

interface AttachmentPayload {
  base64: string;
  mimeType: string;
  fileName?: string;
}

// Per-user privacy: do not share cached extraction or solve outputs across requests/users.

function mergeDocTexts(entries: Array<{ fileName: string; text: string }>): string {
  const valid = entries
    .map((e) => ({ fileName: (e.fileName || 'Document').trim(), text: (e.text || '').trim() }))
    .filter((e) => e.text.length > 0);
  if (valid.length === 0) return '';
  if (valid.length === 1) return valid[0].text;
  return valid.map((e) => `--- ${e.fileName} ---\n${e.text}`).join('\n\n');
}

function relabelBatch(groups: Array<{ problems: Array<Record<string, unknown>> }>) {
  const nonEmpty = groups.filter((g) => g.problems.length > 0);
  if (nonEmpty.length === 0) return [];
  if (nonEmpty.length === 1) {
    return nonEmpty[0].problems.map((p, idx) => ({
      ...p,
      questionNumber:
        typeof p.questionNumber === 'string' && p.questionNumber.trim()
          ? p.questionNumber.trim()
          : `Q${idx + 1}`,
    }));
  }

  const allSingle = nonEmpty.every((g) => g.problems.length === 1);
  if (allSingle) {
    return nonEmpty.map((g, idx) => ({
      ...g.problems[0],
      questionNumber: `Q${idx + 1}`,
    }));
  }

  const flattened: Array<Record<string, unknown>> = [];
  nonEmpty.forEach((g, docIdx) => {
    const prefix = `D${docIdx + 1}`;
    g.problems.forEach((p, probIdx) => {
      const raw =
        typeof p.questionNumber === 'string' && p.questionNumber.trim()
          ? p.questionNumber.trim()
          : `Q${probIdx + 1}`;
      flattened.push({
        ...p,
        questionNumber: raw.startsWith('D') ? raw : `${prefix}·${raw}`,
      });
    });
  });
  return flattened;
}

const SOLUTION_SCHEMA = {
  type: 'object',
  properties: {
    problems: {
      type: 'array',
      description: 'One or more solved math problems extracted or entered.',
      items: {
        type: 'object',
        properties: {
          exercise: {
            type: 'string',
            description:
              'Exact exercise or section heading if present in the file, e.g. "Exercise 1.1", "Exercise 2.3", "Practice Set 1.2", "Review Exercise", "Worksheet 1", "Section A". Empty string if none.',
          },
          questionNumber: {
            type: 'string',
            description:
              'Exact question and sub-part label with space before parentheses, e.g. "Q1", "Q1 (a)", "Q1 (b)", ..., "Q1 (z)", "Q2", "Q3 (i)".',
          },
          kind: {
            type: 'string',
            description: '"topic" when user asks for a math topic name/definition/explanation; "problem" otherwise.',
          },
          topic: { type: 'string' },
          definition: {
            type: 'string',
            description: 'Short, very simple 1-2 sentence meaning in easy everyday English words when kind is "topic". Empty string for normal problems.',
          },
          definitionUr: {
            type: 'string',
            description: 'Short, very simple 1-2 sentence meaning in natural everyday Urdu script (اردو) when kind is "topic". Empty string for normal/exercise problems.',
          },
          explanation: {
            type: 'string',
            description: 'Very easy English explanation using simple everyday words and short sentences (like explaining to a beginner) when kind is "topic". Empty string for normal problems.',
          },
          explanationUr: {
            type: 'string',
            description: 'Very easy Urdu script (اردو) explanation using simple everyday words and short sentences (like explaining to a student in Pakistan/India) when kind is "topic". Empty string for normal/exercise problems.',
          },
          keyFormula: {
            type: 'string',
            description: 'Key formula or rule with clean math symbols (no LaTeX) when kind is "topic". Empty string for normal problems.',
          },
          diagramType: {
            type: 'string',
            description:
              'Optional exact geometry figure ID when the problem/topic involves a shape: triangle, right-triangle, equilateral-triangle, isosceles-triangle, rectangle, square, parallelogram, trapezoid, rhombus, pentagon, hexagon, circle, semicircle, sector, cube, cuboid, cylinder, cone, sphere, hemisphere, triangular-prism, square-pyramid, angles-types, complementary-angles, supplementary-angles, parallel-transversal, coordinate-plane, angle-measure, clock-angle, compass-rose, ruler-segment, point-line-ray, points-on-line, rays-vertex, spoked-wheel. Empty string otherwise.',
          },
          question: { type: 'string' },
          steps: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                lhs: { type: 'string' },
                op: { type: 'string' },
                rhs: { type: 'string' },
                note: {
                  type: 'string',
                  description: 'Very short reason in simple, everyday English words (no hard jargon).',
                },
                noteUr: {
                  type: 'string',
                  description:
                    'Same short reason written clearly in natural everyday Urdu script (اردو), so BOTH English and Urdu appear together on every step.',
                },
              },
              required: ['lhs', 'op', 'rhs', 'note', 'noteUr'],
            },
          },
          answer: { type: 'string' },
        },
        required: ['questionNumber', 'topic', 'question', 'steps', 'answer'],
      },
    },
  },
  required: ['problems'],
};

const PRACTICE_SCHEMA = {
  type: 'object',
  properties: {
    problems: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          difficulty: { type: 'string' },
          prompt: { type: 'string' },
          placeholder: { type: 'string' },
          acceptedAnswers: {
            type: 'array',
            items: { type: 'string' },
          },
          hint: { type: 'string' },
          solution: {
            type: 'object',
            properties: {
              topic: { type: 'string' },
              question: { type: 'string' },
              steps: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    lhs: { type: 'string' },
                    op: { type: 'string' },
                    rhs: { type: 'string' },
                    note: {
                      type: 'string',
                      description: 'Very short reason using simple, everyday words.',
                    },
                  },
                  required: ['lhs', 'op', 'rhs', 'note'],
                },
              },
              answer: { type: 'string' },
            },
            required: ['topic', 'question', 'steps', 'answer'],
          },
        },
        required: [
          'id',
          'difficulty',
          'prompt',
          'placeholder',
          'acceptedAnswers',
          'hint',
          'solution',
        ],
      },
    },
  },
  required: ['problems'],
};

type SupportedModel = 'gemini-3.5-flash-lite' | 'gemini-4-hydrogen';
type InteractionRequestOptions = { timeout: number; maxRetries: number };

const FAST_RETRY_DELAY_MS = 250;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isQuotaError(msg: string) {
  return /429|RESOURCE_EXHAUSTED|Rate limit/i.test(msg);
}

function isHighDemandError(msg: string) {
  return /503|UNAVAILABLE|high demand|overloaded|timed out|timeout|aborted/i.test(msg);
}

async function callWithFastFallback<T>(
  run: (
    model: SupportedModel,
    thinkingLevel: 'minimal' | 'low',
    reqOptions: InteractionRequestOptions,
  ) => Promise<T>,
  preferLowThinkingForLite = false,
  preferHighAccuracy = false,
): Promise<T> {
  // High-accuracy route for scanned PDFs/photos: try gemini-4-hydrogen first (when not cooling down),
  // then fall back cleanly to gemini-3.5-flash-lite so mixed fractions, nested parts, and tables stay accurate.
  if (preferHighAccuracy && Date.now() >= hydrogenCooldownUntil) {
    try {
      return await run('gemini-4-hydrogen', 'low', {
        timeout: 55000,
        maxRetries: 0,
      });
    } catch (hydroErr) {
      const hydroMsg = hydroErr instanceof Error ? hydroErr.message : String(hydroErr);
      if (isQuotaError(hydroMsg)) {
        hydrogenCooldownUntil = Date.now() + 15 * 60 * 1000;
      }
      // Fall through to gemini-3.5-flash-lite fallback below
    }
  }

  const liteThinking: 'minimal' | 'low' = preferLowThinkingForLite ? 'low' : 'minimal';
  const liteOpts: InteractionRequestOptions = {
    timeout: preferLowThinkingForLite ? 40000 : 20000,
    maxRetries: 0,
  };

  // Primary fast route: gemini-3.5-flash-lite with fail-fast timeout (avoid double-waiting after a timeout)
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const attemptStartedAt = Date.now();
    try {
      return await run('gemini-3.5-flash-lite', liteThinking, liteOpts);
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const elapsed = Date.now() - attemptStartedAt;
      if (attempt === 0 && elapsed < 4000 && isHighDemandError(msg) && !isQuotaError(msg)) {
        await sleep(FAST_RETRY_DELAY_MS);
        continue;
      }
      break;
    }
  }

  const liteMsg = lastErr instanceof Error ? lastErr.message : String(lastErr);
  if (preferHighAccuracy || Date.now() < hydrogenCooldownUntil) {
    if (isQuotaError(liteMsg)) {
      throw new Error(
        'Daily free scan limit reached right now. Type an equation above to solve instantly offline, or try scanning again shortly.',
      );
    }
    if (isHighDemandError(liteMsg)) {
      throw new Error(
        'The online solver is briefly busy right now. Please tap Solve again in a moment, or type a math equation to solve instantly offline.',
      );
    }
    throw lastErr;
  }

  // Secondary fallback: gemini-4-hydrogen with strict timeout & cooldown circuit breaker on 429
  try {
    return await run('gemini-4-hydrogen', 'low', {
      timeout: preferLowThinkingForLite ? 50000 : 25000,
      maxRetries: 0,
    });
  } catch (hydroErr) {
    const hydroMsg = hydroErr instanceof Error ? hydroErr.message : String(hydroErr);
    if (isQuotaError(hydroMsg)) {
      hydrogenCooldownUntil = Date.now() + 15 * 60 * 1000;
      throw new Error(
        isHighDemandError(liteMsg)
          ? 'The online solver is briefly busy right now. Please tap Solve again in a moment, or type a math equation to solve instantly offline.'
          : 'Daily free scan limit reached right now. Type an equation above to solve instantly offline, or try scanning again shortly.',
      );
    }
    if (isHighDemandError(hydroMsg) || isHighDemandError(liteMsg)) {
      throw new Error(
        'The online solver is briefly busy right now. Please tap Solve again in a moment, or type a math equation to solve instantly offline.',
      );
    }
    throw hydroErr;
  }
}

function cleanBoardText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\\times/g, '×')
    .replace(/\\cdot/g, '·')
    .replace(/\\div/g, '÷')
    .replace(/\\pm/g, '±')
    .replace(/\\leq/g, '≤')
    .replace(/\\geq/g, '≥')
    .replace(/\\neq/g, '≠')
    .replace(/\\approx/g, '≈')
    .replace(/\\pi/g, 'π')
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2')
    .replace(/\\sqrt\{([^{}]+)\}/g, '√($1)')
    .replace(/\\text\{([^{}]+)\}/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeSolvedProblems(
  rawProblems: unknown[],
  opts?: { suppressUnrequestedTheory?: boolean; allowAllTheory?: boolean },
) {
  const cleaned = rawProblems.map((item) => {
    const p = (item || {}) as Record<string, unknown>;
    const rawSteps = Array.isArray(p.steps) ? p.steps : [];
    const steps = rawSteps.map((st) => {
      const s = (st || {}) as Record<string, unknown>;
      const lhs = cleanBoardText(s.lhs);
      const rhs = cleanBoardText(s.rhs);
      let op = cleanBoardText(s.op);
      const isValidOp = /^(?:=|≈|!=|≠|<|>|<=|>=|≤|≥|⇒|=>|→|∴|∝|≡|:)$/.test(op);
      if (!isValidOp && (lhs || op === '_' || op === '__')) {
        op = rhs && lhs ? '=' : op === '_' || op === '__' ? '=' : '';
      } else if (lhs && rhs && !op) {
        op = '=';
      }
      const noteUr = cleanBoardText(s.noteUr);
      return {
        lhs,
        op,
        rhs,
        note: cleanBoardText(s.note),
        ...(noteUr ? { noteUr } : {}),
      };
    });
    const definition = cleanBoardText(p.definition);
    const definitionUr = cleanBoardText(p.definitionUr);
    const explanation = cleanBoardText(p.explanation);
    const explanationUr = cleanBoardText(p.explanationUr);
    const keyFormula = cleanBoardText(p.keyFormula);
    const rawDiagramType = cleanBoardText(p.diagramType).toLowerCase();
    const diagram =
      /^(?:triangle|right-triangle|equilateral-triangle|isosceles-triangle|rectangle|square|parallelogram|trapezoid|rhombus|pentagon|hexagon|circle|semicircle|sector|cube|cuboid|cylinder|cone|sphere|hemisphere|triangular-prism|square-pyramid|angles-types|complementary-angles|supplementary-angles|parallel-transversal|coordinate-plane|angle-measure|clock-angle|compass-rose|ruler-segment|point-line-ray|points-on-line|rays-vertex|spoked-wheel)$/.test(
        rawDiagramType,
      )
        ? { type: rawDiagramType }
        : undefined;
    const kind =
      p.kind === 'topic' || Boolean(definition || explanation || definitionUr || explanationUr)
        ? 'topic'
        : 'problem';
    const exercise = cleanBoardText(p.exercise);
    const rawQNum = cleanBoardText(p.questionNumber);
    return {
      ...(exercise ? { exercise } : {}),
      questionNumber: rawQNum ? parseQuestionPartServer(rawQNum).displayLabel : undefined,
      kind,
      topic: cleanBoardText(p.topic) || 'Mathematics',
      ...(definition ? { definition } : {}),
      ...(definitionUr ? { definitionUr } : {}),
      ...(explanation ? { explanation } : {}),
      ...(explanationUr ? { explanationUr } : {}),
      ...(keyFormula ? { keyFormula } : {}),
      ...(diagram ? { diagram } : {}),
      question: cleanBoardText(p.question),
      steps,
      answer: cleanBoardText(p.answer),
    };
  });

  if (opts?.allowAllTheory) {
    return cleaned;
  }

  const hasExerciseItems = cleaned.some(
    (p) => Boolean(p.exercise) || /^q(?:uestion)?\s*\d/i.test(p.questionNumber || ''),
  );
  if (!opts?.suppressUnrequestedTheory && !hasExerciseItems) {
    return cleaned;
  }

  const filtered = cleaned.filter((p) => {
    const qLabel = String(p.questionNumber || '').trim();
    if (asksForExampleOrDefinition(p.question)) return true;
    if (isUnrequestedExampleOrDefLabel(qLabel)) return false;
    if (/^q(?:uestion)?\.?\s*\d/i.test(qLabel)) return true;
    if (p.kind === 'topic') return false;
    return true;
  });

  const target = filtered.length > 0 ? filtered : cleaned;
  const stripped = target.map((p) => {
    if (asksForExampleOrDefinition(p.question)) return p;
    const { definition: _d, definitionUr: _du, explanation: _e, explanationUr: _eu, keyFormula: _k, ...rest } = p;
    return {
      ...rest,
      kind: 'problem' as const,
    };
  });

  // Drop noise/header/footer rows, instruction-only parent rows when sub-parts exist, and exact duplicates
  const parentsWithParts = new Set<string>();
  for (let i = 0; i < stripped.length; i++) {
    const p = stripped[i];
    const exKey = String(p.exercise || '').trim().toLowerCase();
    const parsed = parseQuestionPartServer(p.questionNumber, i);
    if (parsed.partLabel && parsed.parentKey !== parsed.partLabel) {
      parentsWithParts.add(`${exKey}||${parsed.parentKey}`);
    }
  }
  const deduped: typeof stripped = [];
  const seenKeys = new Set<string>();
  const seenTexts = new Set<string>();
  for (let i = 0; i < stripped.length; i++) {
    const p = stripped[i];
    const qRaw = String(p.question || '').trim();
    const exKey = String(p.exercise || '').trim().toLowerCase();
    const parsed = parseQuestionPartServer(p.questionNumber, i);
    if (!qRaw || /^(?:page|pg\.?|p\.?)\s*\d+/i.test(qRaw) || /^\d{1,4}$/.test(qRaw)) {
      continue;
    }
    const isInstrOnly =
      !/[=+×÷*/^√<>≤≥]/.test(qRaw) &&
      !/\d/.test(qRaw) &&
      (/:\s*$/.test(qRaw) ||
        /^(?:solve|answer|find|evaluate|simplify|calculate|compute|factor(?:ize|ise)?|expand|express|convert|write|state|draw|classify|determine|work\s+out)\b.{0,80}\b(?:following|below|each|these|given)\b\.?$/i.test(
          qRaw,
        ));
    if (!parsed.partLabel && parentsWithParts.has(`${exKey}||${parsed.parentKey}`) && isInstrOnly) {
      continue;
    }
    const normQ = qRaw.toLowerCase().replace(/\s+/g, ' ').replace(/[.,;:]+$/, '');
    const exactKey = `${exKey}||${parsed.displayLabel.toLowerCase()}||${normQ}`;
    if (seenKeys.has(exactKey)) continue;
    const textKey = `${exKey}||${normQ}`;
    if (normQ.length >= 4 && seenTexts.has(textKey)) {
      const dupMatch = deduped.find(
        (d, di) =>
          String(d.exercise || '').trim().toLowerCase() === exKey &&
          String(d.question || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.,;:]+$/, '') === normQ &&
          parseQuestionPartServer(d.questionNumber, di).displayLabel.toLowerCase() ===
            parsed.displayLabel.toLowerCase(),
      );
      if (dupMatch) continue;
    }
    seenKeys.add(exactKey);
    if (normQ.length >= 4) seenTexts.add(textKey);
    deduped.push(p);
  }

  return orderProblemsByQuestionAndPartServer(deduped.length > 0 ? deduped : stripped);
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '150mb' }));
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (
        err &&
        typeof err === 'object' &&
        'type' in err &&
        (err as { type?: string }).type === 'entity.too.large'
      ) {
        res.status(413).json({
          error: 'This upload is too large (maximum file size is 100 MB). Please upload a smaller file.',
        });
        return;
      }
      if (err instanceof SyntaxError) {
        res.status(400).json({ error: 'Invalid request payload.' });
        return;
      }
      next(err);
    },
  );

  // Never cache or share user input/output data across requests or users
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });

  // Parse one or multiple .docx files in parallel with content-hash caching
  app.post('/api/parse-docx', async (req, res) => {
    try {
      const body = req.body as {
        base64?: string;
        fileName?: string;
        files?: Array<{ base64: string; fileName?: string }>;
      };

      const parseOne = async (base64: string, fileName = 'Word Document') => {
        const buffer = Buffer.from(base64, 'base64');
        const result = await mammoth.extractRawText({ buffer });
        const text = (result.value || '').trim();
        if (!text) {
          throw new Error(`No readable text found in ${fileName}.`);
        }
        return { fileName, text };
      };

      if (Array.isArray(body.files) && body.files.length > 0) {
        const batch = body.files.slice(0, MAX_BATCH_FILES).filter((f) => f?.base64);
        if (batch.length === 0) {
          res.status(400).json({ error: 'Missing Word document data.' });
          return;
        }
        const settled = await Promise.allSettled(
          batch.map((f, idx) => parseOne(f.base64, f.fileName || `Document ${idx + 1}.docx`)),
        );
        const results: Array<{ fileName: string; text: string }> = [];
        const warnings: string[] = [];
        settled.forEach((item, idx) => {
          if (item.status === 'fulfilled') {
            results.push(item.value);
          } else {
            const label = batch[idx].fileName || `Document ${idx + 1}.docx`;
            warnings.push(
              item.reason instanceof Error ? item.reason.message : `Could not read ${label}.`,
            );
          }
        });
        if (results.length === 0) {
          res.status(422).json({ error: warnings[0] || 'No readable text found in uploaded .docx files.' });
          return;
        }
        res.json({ text: mergeDocTexts(results), results, warnings });
        return;
      }

      if (!body.base64 || typeof body.base64 !== 'string') {
        res.status(400).json({ error: 'Missing Word document data.' });
        return;
      }
      const parsed = await parseOne(body.base64, body.fileName || 'Word Document');
      res.json({ text: parsed.text });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to read Word document.';
      res.status(500).json({ error: message });
    }
  });

  // Extract math text from one or multiple images/PDFs in parallel with caching
  app.post('/api/extract', async (req, res) => {
    try {
      const body = req.body as {
        base64?: string;
        mimeType?: string;
        fileName?: string;
        attachments?: AttachmentPayload[];
        includeTheory?: boolean;
      };

      const items: AttachmentPayload[] =
        Array.isArray(body.attachments) && body.attachments.length > 0
          ? body.attachments.slice(0, MAX_BATCH_FILES).filter((a) => a?.base64 && a?.mimeType)
          : body.base64 && body.mimeType
            ? [{ base64: body.base64, mimeType: body.mimeType, fileName: body.fileName }]
            : [];

      if (items.length === 0) {
        res.status(400).json({ error: 'Missing file payload or MIME type.' });
        return;
      }

      const includeTheory = Boolean(body.includeTheory);
      const ai = getGeminiClient();

      const extractSingle = async (item: AttachmentPayload): Promise<string> => {
        const contentBlock =
          item.mimeType === 'application/pdf'
            ? { type: 'document' as const, mime_type: 'application/pdf', data: item.base64 }
            : { type: 'image' as const, mime_type: item.mimeType, data: item.base64 };

        const extractRules = includeTheory
          ? `RULES:
1. Read EVERY page in order — including partially cropped continuation pages (extract every complete readable question on cropped pages, and ignore cut-off page-edge headings, spine/margin fragments, and page number badges). If a page has 2 columns, read the FULL left column top-to-bottom first, then the FULL right column top-to-bottom. Double-check easily confused characters: 0/8/6/9, 1/7/l, 3/5, 2/z, +/÷/t, −/–, ×/x, decimals, fraction bars, exponents "x^2", roots "√(...)", and subscripts.
2. MIXED FRACTIONS & SYMBOLS: ALWAYS keep a SINGLE SPACE between the whole number and the fraction in every mixed number (write "2 9/10", NEVER "29/10"; "62 1/2%", NEVER "621/2%"; "133 1/3%", NEVER "1331/3%"; "1 2/3", NEVER "12/3"; "205 2/5%", NEVER "2052/5%"). Keep empty comparison boxes as "□" (e.g. "5/8 □ 70%", never drop or replace with 0/o/D). Keep "%" attached right after numbers/fractions.
3. Copy EVERY word, digit, operator, unit, bracket, Urdu/English sentence, and math expression VERBATIM exactly as printed in the uploaded file — NEVER paraphrase, rewrite, simplify, guess, alter numbers, or invent missing text.
4. Preserve exercise/section headings on their own line (e.g. "Self Practice 8A", "Exercise 1.1", "Exercise 2.3", "Practice Set 1.2", "Review Exercise", "Worksheet 1", "Section A").
5. ALSO transcribe theoretical content verbatim on its own line with clear labels (e.g. "Definition: ...", "Theorem: ...", "Rule: ...", "Property: ...", "Formula: ...", "Example: ..."). Do NOT skip definitions or theory!
6. Put EVERY question and sub-part on its own line starting with its exact full label: "Q1 (a): ...", "Q1 (b): ...", ..., "Q1 (z): ...". For NESTED sub-parts (e.g. 1. (a) (i) 1/5 (ii) 3/4 ... (b) (i) 0.3 ... (x) 0.75), output EVERY nested item on its OWN line preserving BOTH levels: "Q1 (a)(i): Express each of the following as a percentage: 1/5", ..., "Q1 (b)(x): Express each of the following as a percentage: 0.75". Finish ALL sub-parts of one question before moving to the next question. NEVER drop a single part.
7. DIAGRAMS & TABLES: For diagram/table questions, carefully count total equal divisions and shaded parts (including half-shaded diagonal triangles) and transcribe the table column headers and each row label verbatim.
8. Output ONLY the clean verbatim transcribed headings, definitions/theory, examples, and math problems—no solving or commentary.`
          : `RULES:
1. Read EVERY page in order — including partially cropped continuation pages (extract every complete readable question on cropped pages, and ignore cut-off page-edge headings, spine/margin fragments, and page number badges). If a page has 2 columns, read the FULL left column top-to-bottom first, then the FULL right column top-to-bottom. Double-check easily confused characters: 0/8/6/9, 1/7/l, 3/5, 2/z, +/÷/t, −/–, ×/x, decimals, fraction bars, exponents "x^2", roots "√(...)", and subscripts.
2. MIXED FRACTIONS & SYMBOLS: ALWAYS keep a SINGLE SPACE between the whole number and the fraction in every mixed number (write "2 9/10", NEVER "29/10"; "62 1/2%", NEVER "621/2%"; "133 1/3%", NEVER "1331/3%"; "1 2/3", NEVER "12/3"; "205 2/5%", NEVER "2052/5%"). Keep empty comparison boxes as "□" (e.g. "5/8 □ 70%", never drop or replace with 0/o/D). Keep "%" attached right after numbers/fractions.
3. Copy EVERY heading, question, sub-part, word, digit, operator, fraction, exponent, root, decimal, unit, and bracket VERBATIM EXACTLY as printed in the uploaded PDF/file ("as it is") — NEVER paraphrase, rewrite, simplify, alter wording, change numbers, drop conditions, or invent anything.
4. Preserve exercise/section headings on their own line (e.g. "Self Practice 8A", "Exercise 1.1", "Exercise 6B", "Practice Set 1.2", "Review Exercise", "Worksheet 1", "Section A").
5. STRICTLY SKIP ONLY non-question clutter: page numbers, circular/green page badges, running headers/footers, cropped edge titles, spine/margin fragments, copyright lines, marks/time metadata, answer keys, hints, definitions, theorems, rules, properties, formulas, notes, tips, remarks, summaries, and solved/worked/illustrative examples — transcribe EVERY exercise heading, actual question, and sub-part verbatim.
6. Put EACH complete question or sub-part on ONE single line starting with its exact full label: "Q1: ...", "Q2: ...", or "Q1 (a): ...", "Q1 (b): ...". For NESTED sub-parts (e.g. 1. (a) (i) 1/5 (ii) 3/4 ... (b) (i) 0.3 ... (x) 0.75), output EVERY single nested item on its OWN line preserving BOTH labels AND the parent question instruction verbatim: "Q1 (a)(i): Express each of the following as a percentage: 1/5", ..., "Q1 (b)(x): Express each of the following as a percentage: 0.75". If a single word problem wraps across 2-3 printed lines, JOIN those lines onto ONE line verbatim under the same Q label — NEVER split one question into multiple Q lines, and NEVER output duplicates across pages. Match the EXACT count of questions and sub-parts printed on the page(s) with ZERO skips.
7. DIAGRAMS & TABLES: For diagram/table questions, carefully count total equal divisions and shaded parts (including half-shaded diagonal triangles where each half triangle = 1/2 of that cell) and include exact table column headers (e.g. "Fraction shaded | Percentage shaded | Percentage unshaded") and every part label (a), (b), (c), (d).
8. Output ONLY the clean verbatim transcribed headings and exercise questions—no page numbers, no instructions, no definitions, no examples, no solving, and no commentary.`;

        const extractPromptText = includeTheory
          ? 'Read this uploaded file EXACTLY AS IT IS across ALL pages (including cropped continuation pages). Verbatim transcribe every heading (like "Self Practice 8A"), definition/theorem/rule/formula, example, math question, diagram/table description, and EVERY sub-part including nested "(a)(i)".."(b)(x)" in exact order. Always keep a space inside mixed fractions (e.g. "2 9/10", "62 1/2%") and keep comparison boxes as "□". One complete item per line.'
          : 'Read this uploaded file EXACTLY AS IT IS across ALL pages (including cropped continuation pages). Verbatim transcribe ONLY the exercise headings (like "Self Practice 8A") and EVERY numbered question, diagram/table question, and sub-part (including nested "(a)(i)".."(b)(x)") with its parent instruction verbatim on one line each. ALWAYS keep a space inside mixed fractions (e.g. "2 9/10", "62 1/2%", "133 1/3%"), keep comparison boxes as "□", and skip page numbers, cropped edge headings, margin text, definitions, notes, and worked examples. Double-check every single digit and fraction against the image.';

        const interaction = await callWithFastFallback(
          (model, thinkingLevel, reqOptions) =>
            ai.interactions.create(
              {
                model,
                system_instruction: `You are an exact, high-accuracy mathematical OCR specialist reading PDFs, typed sheets, textbooks, and low-quality/blurry/dim/tilted/cropped/handwritten photos. Transcribe the uploaded PDF data verbatim as it is printed—never paraphrase, rewrite, or guess carelessly. Verify every digit, mixed-fraction space, operator, compare box (□), fraction, exponent, root, unit, decimal, diagram shading count, and nested sub-part label against the page.
${extractRules}`,
                input: [
                  contentBlock,
                  {
                    type: 'text',
                    text: extractPromptText,
                  },
                ],
                generation_config: { thinking_level: thinkingLevel },
                store: false,
              },
              reqOptions,
            ),
          true,
          true,
        );

        const extracted = interaction.output_text?.trim();
        if (!extracted) {
          throw new Error(`No readable math text detected in ${item.fileName || 'this file'}.`);
        }
        return extracted;
      };

      const settled = await Promise.allSettled(items.map((item) => extractSingle(item)));
      const extractedEntries: Array<{ fileName: string; text: string }> = [];
      const warnings: string[] = [];

      settled.forEach((result, idx) => {
        const label = items[idx].fileName || `Document ${idx + 1}`;
        if (result.status === 'fulfilled') {
          extractedEntries.push({ fileName: label, text: result.value });
        } else {
          warnings.push(
            result.reason instanceof Error ? result.reason.message : `Could not read ${label}.`,
          );
        }
      });

      if (extractedEntries.length === 0) {
        res.status(422).json({
          error: warnings[0] || 'No readable math text was detected in the file(s).',
        });
        return;
      }

      res.json({
        text: mergeDocTexts(extractedEntries),
        results: extractedEntries,
        warnings,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to extract text right now.';
      res.status(502).json({ error: message });
    }
  });

  // Solve math problem(s) downward step-by-step (supports text + parallel multi-document PDF/photo batches)
  app.post('/api/solve', async (req, res) => {
    try {
      const { query, attachment, attachments, selectedClass, exerciseOnly, includeTheory } = req.body as {
        query?: string;
        attachment?: AttachmentPayload | null;
        attachments?: AttachmentPayload[];
        selectedClass?: number | string;
        exerciseOnly?: boolean;
        includeTheory?: boolean;
      };

      const validClass = normalizeSelectedClassLevel(selectedClass);
      if (!validClass) {
        res.status(400).json({
          error: 'Please select your class (Class 1 to Class 12) before solving.',
        });
        return;
      }

      const trimmed = (query || '').trim();
      const docList: AttachmentPayload[] =
        Array.isArray(attachments) && attachments.length > 0
          ? attachments.slice(0, MAX_BATCH_FILES).filter((a) => a?.base64 && a?.mimeType)
          : attachment?.base64 && attachment?.mimeType
            ? [attachment]
            : [];

      if (!trimmed && docList.length === 0) {
        res.status(400).json({ error: 'Please enter a math problem or attach an image/PDF.' });
        return;
      }

      const userAskedTheory =
        Boolean(includeTheory) ||
        (trimmed ? explicitlyRequestsDefinitionsOrExamples(trimmed) : false);
      const textHasExercise = trimmed ? hasExerciseContent(trimmed) : false;
      const isExerciseOnly =
        (Boolean(exerciseOnly) || textHasExercise || docList.length > 0) && !userAskedTheory;
      const strictNoExtraTheory =
        isExerciseOnly ||
        (textHasExercise && !userAskedTheory) ||
        (docList.length > 0 && !userAskedTheory);

      // Always process requests directly with no cross-user server caching.

      const ai = getGeminiClient();
      const classInstruction = buildClassSolveInstruction(validClass);
      const exerciseRule = strictNoExtraTheory
        ? `\nEXERCISE-ONLY STRICT MODE (EXACT QUESTION COUNT & NO EXTRAS):
- Solve ONLY the exact questions and sub-parts actually given in the exercise. Match the exact question count (e.g., if the exercise has 10 questions Q1–Q10, return EXACTLY 10 problems — NEVER split a multi-line question into extra items, NEVER duplicate questions across pages, and NEVER output page numbers, headers, footers, copyright lines, hints, answer keys, or standalone instruction headings as separate problems).
- Do NOT add, transcribe, invent, or generate ANY definitions, explanations, theory cards (kind: "topic"), keyFormula boxes, extra tips, notes, remarks, summaries, or solved/worked/extra examples — UNLESS the user explicitly asked for them OR a specific question inside the exercise literally asks to define something or give an example.
- THEORETICAL QUESTIONS INSIDE AN EXERCISE (JUST THEORY, STRICTLY BY STATEMENT): If any numbered question or sub-part inside an exercise is theoretical (e.g., Define..., What is/are..., State..., Explain..., Differentiate / Difference between..., Compare..., List/Name properties/types..., Classify..., True or False..., Fill in the blank..., Give reason / Why...), KEEP it inside the exercise with its exact "exercise" and "questionNumber" as kind: "problem". Answer it purely with clear, concise theory strictly according to its statement (exact definition asked, exact number of points/differences asked, exact verdict + brief reason for True/False or Yes/No, exact missing word for Fill in the blank). Put each theory point line-by-line in "steps" (e.g., lhs: "Definition" or "Point 1" / "Difference 1", op: "", rhs: "...", note: "Short simple English reason", noteUr: "وہی مختصر آسان وجہ اردو میں") and the concise theory answer in "answer". Do NOT invent extra numerical/worked examples, extra theory cards, or unasked keyFormula/definitionUr/explanationUr fields unless the question statement itself explicitly asks for an example.
- Follow the EXACT method requested by the exercise heading or question instruction (e.g., factorization, quadratic formula, completing the square, Cramer's rule, matrix inversion, substitution, elimination, unitary method, prime factorization, long division).
- If a question has sub-parts, solve and show EVERY sub-part sequentially using a space before the part letter: "Q1 (a)", "Q1 (b)", ..., "Q1 (z)" (or "Q1 (i)", "Q1 (ii)", ...) and finish ALL sub-parts of that question BEFORE moving to "Q2", "Q3", etc.
- Double-check every digit, sign, fraction, exponent, and final arithmetic answer so EVERY question and sub-part is 100% accurate.\n`
        : '';
      const rule7Block = strictNoExtraTheory
        ? `7. NO EXTRA CONTENT IN EXERCISES: DO NOT include extra definitions, theory notes, keyFormula summaries, tips, remarks, or solved/worked/extra examples anywhere in your output. Leave "definition", "definitionUr", "explanation", "explanationUr", and "keyFormula" as empty string "" and set kind: "problem" on every exercise question. Always STILL provide both "note" (English) and "noteUr" (Urdu) on every solution step. When a specific numbered question inside the exercise IS a theoretical question, solve ONLY what that question's statement asks in "steps" and "answer" (just theory inside the exercise, with NO unasked worked example unless the question literally asks for an example).`
        : `7. THEORY, DEFINITIONS & CONCEPTS (FROM TEXT OR UPLOADED FILES — BOTH ENGLISH & URDU): Whenever the input or uploaded PDF/image/Word file contains theoretical content (definitions, theorems, rules, properties, formulas, types, concepts, notes) OR the user enters a topic name / asks to define or explain a topic (e.g. "Binomial Theorem", "define probability", "what is a rational number"), extract EACH theoretical item as its own entry in "problems" with:
   - kind: "topic"
   - exercise: matching section/exercise heading if present (e.g. "Exercise 1.1", "Section A", "" if none)
   - questionNumber: short label (e.g. "Def 1", "Theorem 1", "Q1" as written in the file)
   - topic: clean textbook title of the concept (e.g. "Prime Numbers", "Pythagoras Theorem")
   - definition: short, simple 1-2 sentence meaning in very easy English words
   - definitionUr: the SAME simple 1-2 sentence meaning written clearly in everyday Urdu script (اردو)
   - explanation: very easy English explanation using simple everyday words and 2-3 short sentences showing how to remember and use it
   - explanationUr: the SAME easy explanation written clearly in everyday Urdu script (اردو) like a friendly teacher explaining in Urdu
   - keyFormula: main formula or rule using clean symbols (e.g. "(a + b)² = a² + 2ab + b²", "SI = (P × R × T) / 100")
   - question: an EASY, concrete worked example illustrating the definition (use the file's example if given, otherwise create a very simple example)
   - steps: complete downward easy step-by-step walkthrough of that example with BOTH simple English "note" AND simple Urdu "noteUr" on every step
   - answer: exact final answer of that example.`;
      const systemInstruction = `You are a clear, high-accuracy math teacher solving equations, word problems of EVERY type of mathematics, low-quality photos, and PDFs step-by-step on a whiteboard.
${classInstruction}${exerciseRule}
COVER ALL WORD PROBLEM TYPES:
- Arithmetic, fractions, decimals, ratios & proportions, unitary method, percentages
- Commercial math: discount, markup, tax, profit & loss, simple & compound interest (annual, half-yearly, quarterly, monthly)
- Rate problems: speed/distance/time, average speed, relative speed, upstream/downstream boats, trains, work & time, pipes & cisterns
- Algebraic modeling: age problems, number problems, coins/money, mixtures & alligations, linear, simultaneous, and quadratic word problems
- Geometry & trigonometry: area, perimeter, surface area, volume, Pythagoras, heights & distances (angles of elevation/depression), circles & sectors
- Statistics, probability, permutations & combinations, sets/Venn diagrams, AP/GP sequences & series
- Calculus & advanced math: optimization (max/min), related rates, kinematics, growth/decay, area under curves, matrices/vectors
QUESTION STATEMENT FIDELITY (ALWAYS OBEY EXACTLY):
- Read the FULL question statement AND any parent heading/instruction above sub-parts before solving. Keep the full question statement (including the relevant parent instruction) verbatim in "question".
- Use the EXACT method asked for in the statement (e.g., factorization, completing the square, quadratic formula, substitution, elimination, Cramer's rule, matrix inversion, unitary method, prime factorization, long division, algebraic identity, BODMAS/PEMDAS order). Never switch to a different shortcut method.
- Answer the EXACT quantity requested: if it asks for the smaller/larger integer, finish beyond x; if it asks "how many more/less", the difference, or the remaining/left-over amount, compute that final value completely; if it asks for multiple quantities (e.g. both ages, both length and width), report ALL of them clearly.
- Match the EXACT output format and units requested: simplest fraction, mixed number, improper fraction, decimal, exact decimal places (e.g. 2 d.p.), significant figures, nearest whole number, explicit "%", and required unit conversions whenever units are mixed (e.g. cm and m, minutes and hours, g and kg).
- Respect EVERY condition and constraint in the statement (e.g., positive root only, consecutive even/odd integers, range limits, excluding days, including/excluding tax or discount).
- If the statement asks to "verify", "check your answer", "prove", or "show that", include that explicit checking/proof step at the end. If it asks True/False, Yes/No, or to compare two quantities, state that explicit verdict backed by your working.

RULES:
1. LOW-QUALITY READING & ACCURACY: For blurry, faint, low-resolution, shadowed, tilted, cropped, or handwritten scans/PDFs, carefully verify EVERY character (0/8/6/9, 1/7/l, 3/5, 2/z, +/÷, −, ×/x), decimal point, fraction bar, mixed-fraction space (ALWAYS keep "2 9/10", "62 1/2%", "133 1/3%" — NEVER fuse into "29/10" or "621/2%"), compare box ("□"), exponent, bracket, sign, and unit BEFORE solving, and verify your final answer by plugging back or re-checking arithmetic. Put the exact full question in "question".
2. COMPLETE SUB-PART ORDER (LIST ONE BY ONE BEFORE NEXT QUESTION): NEVER skip, omit, merge, truncate, or combine ANY exercise, question, or sub-part — even when multiple parts appear on the SAME line (e.g. "Q1. Solve: (a) ... (b) ... (c) ..." or nested "1. (a) (i) 1/5 (ii) 3/4 ... (b) (i) 0.3 ... (x) 0.75"). Split EVERY part into its own separate entry in "problems" listed one by one with a space before the parentheses: "Q1 (a)", "Q1 (b)", ..., "Q1 (z)" (or nested "Q1 (a)(i)", "Q1 (a)(ii)", ..., "Q1 (b)(x)"). Carry the parent question's stem/instruction onto each part's "question" when it matters. Finish ALL sub-parts of Q1 completely BEFORE moving on to Q2, ALL sub-parts of Q2 before Q3, and so on. Set "exercise" to the exact heading above each group (e.g. "Self Practice 8A", "Exercise 1.1", "Exercise 2.3", "Section A", "Review Exercise"; "" if no heading exists).
3. For word problems, start by defining variables / listing Given values, then state the Formula or Equation, then solve step-by-step downward, then verify and state the final answer WITH exact units (e.g. "60 km/h", "$24", "Sam = 10 years, Maria = 24 years", "24 cm²").
4. Write steps downward one line each with BOTH English AND Urdu explanations at the same time on EVERY single step:
- lhs: left side ("" when simplifying an expression)
- op: "=" for equations/equalities; "" only when lhs is ""
- rhs: right side for that step
- note: short clear reason in very simple, everyday English words (for example: "Put in the numbers", "Add both sides", "Divide by 2", "Work out the power", "Flip the second fraction", "Cancel the same numbers"). Avoid hard words like "transpose", "evaluate", "substitute", "compute", "consequently", or "hence".
- noteUr: the SAME short clear reason written in natural everyday Urdu script (اردو) at the same time (for example: "فارمولے میں قدریں رکھیں", "دونوں طرف جمع کریں", "دونوں طرف 2 پر تقسیم کریں", "قوت نما حل کریں", "دوسری کسر الٹ دیں", "ایک جیسے نمبر کاٹ دیں"). NEVER leave noteUr empty on any step.
5. Write ALL math in crisp textbook notation using clean Unicode symbols (×, ÷, −, √, ∛, /, ², ³, π, θ, α, β, °, ±, ≤, ≥, ≠, ≈, ⇒, ∴, ∵, ∞), geometry symbols (△ABC, ∠ABC, ⊥, ∥, ≅, ∼), limits (lim(x→0) [sin(x)/x]), integrals (∫₀² 3x² dx, [x³]₀²), derivatives (dy/dx, d²y/dx², f'(x)), summations (∑_{i=1}^{n}), and subscripts (a₁, x₂, log₁₀). Use standard LaTeX commands only if needed (e.g. \\overline{AB}, \\vec{a}, \\hat{i}). Set "topic" to the exact math branch (e.g. "Trigonometry", "Geometry", "Calculus — Integration", "Limits").
   BOOKISH PERCENTAGE STYLE (ALWAYS use for every percentage, discount, markup, tax, profit/loss %, and interest question): Write percentages as clean stacked textbook fractions over 100 without ugly parentheses around p/100 (e.g. write "15/100 × 200", then "=(15 × 200)/100" or cancel cleanly "= 15 × 2", then "= 30"). Never skip straight to decimal multipliers unless the question asks for decimal form. Show formulas as stacked fractions too: "Profit % = Profit/CP × 100%", "Loss % = Loss/CP × 100%", "Discount = Rate/100 × MP", "SI = (P × R × T)/100", "A = P(1 + R/100)^T", and "Fraction/Decimal × 100%" for converting to %. Keep "%" attached cleanly to the final percentage answer.
6. ALWAYS use simple, easy words in BOTH English ("note") AND Urdu ("noteUr") on every step${strictNoExtraTheory ? '' : ', plus explanation, and definition'}—write like a kind bilingual teacher explaining clearly in English and Urdu at the same time so any student understands on the first read. Use short sentences and everyday words.
${rule7Block}
8. GEOMETRY FIGURES: Whenever a problem or topic involves a geometric shape, solid, angle, basic geometric figure, clock angle, compass turn, ruler segment construction, collinear points, rays from a vertex, or wheel spokes, set "diagramType" to the exact matching figure ID (e.g. "right-triangle", "cylinder", "cone", "sphere", "parallelogram", "trapezoid", "rhombus", "sector", "cube", "cuboid", "square-pyramid", "parallel-transversal", "coordinate-plane", "angle-measure", "clock-angle", "compass-rose", "ruler-segment", "point-line-ray", "points-on-line", "rays-vertex", "spoked-wheel"). Also cover ALL Basic Geometric Figures questions: point/line/ray/segment/plane definitions, endpoints, collinear/coplanar, vertical/horizontal/oblique, clock angles, compass direction turns, counting segments n(n-1)/2, counting angles k(k-1)/2, wheel spokes 360°/n, protractor/ruler constructions, and angle classification.`;

      const isTopicRequest =
        docList.length === 0 &&
        !textHasExercise &&
        !/[\r\n]/.test(trimmed) &&
        ((!/[=+×÷*/^√<>≤≥%$]/.test(trimmed) && !/\d/.test(trimmed) && trimmed.split(/\s+/).length <= 6) ||
          asksForExampleOrDefinition(trimmed) ||
          /\b(explain|describe|theorem|propert(?:y|ies)|types of|difference between|formula for)\b/i.test(trimmed));

      const isWordProblem =
        isTopicRequest ||
        /[a-zA-Z]{3,}\s+[a-zA-Z]{2,}\s+[a-zA-Z]{2,}/.test(trimmed) ||
        /\b(how many|how much|how old|how long|how far|find the|calculate|what is|total|ratio|percent|profit|loss|interest|discount|speed|distance|time|train|boat|pipe|cistern|work|days|hours|years|age|mixture|area|perimeter|volume|radius|triangle|rectangle|circle|angle|height|probability|dice|cards|balls|average|mean|median|maximum|minimum|optimize|rate of change)\b/i.test(
          trimmed,
        );

      const runSolveCall = async (
        inputParts: Array<
          | { type: 'text'; text: string }
          | { type: 'image'; mime_type: string; data: string }
          | { type: 'document'; mime_type: string; data: string }
        >,
        preferLowThinking: boolean,
        preferHighAccuracy = false,
      ) => {
        const interaction = await callWithFastFallback(
          (model, thinkingLevel, reqOptions) =>
            ai.interactions.create(
              {
                model,
                input: inputParts,
                system_instruction: systemInstruction,
                generation_config: { thinking_level: thinkingLevel },
                store: false,
                response_format: {
                  type: 'text',
                  mime_type: 'application/json',
                  schema: SOLUTION_SCHEMA,
                },
              },
              reqOptions,
            ),
          preferLowThinking,
          preferHighAccuracy,
        );

        const raw = interaction.output_text?.trim();
        if (!raw) {
          throw new Error('The solver returned an empty response.');
        }

        const stripped = raw
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        let jsonText = stripped;
        if (!jsonText.startsWith('{')) {
          const firstBrace = jsonText.indexOf('{');
          const lastBrace = jsonText.lastIndexOf('}');
          if (firstBrace >= 0 && lastBrace > firstBrace) {
            jsonText = jsonText.slice(firstBrace, lastBrace + 1);
          }
        }
        const parsed = JSON.parse(jsonText) as { problems?: unknown[] };
        if (!Array.isArray(parsed.problems) || parsed.problems.length === 0) {
          throw new Error('No solution steps were generated.');
        }

        return sanitizeSolvedProblems(parsed.problems, {
          suppressUnrequestedTheory: strictNoExtraTheory,
          allowAllTheory:
            docList.length === 0 &&
            !textHasExercise &&
            !Boolean(exerciseOnly) &&
            (Boolean(includeTheory) || isTopicRequest),
        });
      };

      const executeSolve = async (): Promise<SolvePayload> => {
        if (docList.length === 0) {
          const promptText = isTopicRequest && !textHasExercise
            ? `The Class ${validClass} student entered a mathematics topic name or asked for a concept explanation:\n"${trimmed}"\n\nReturn ONE item tailored to Class ${validClass} with kind: "topic" including a simple English "definition", a natural simple Urdu script "definitionUr", an easy English "explanation", a natural simple Urdu script "explanationUr", "keyFormula", a simple worked example in "question", complete step-by-step downward "steps" with simple-word notes, and final "answer".`
            : isExerciseOnly
              ? `EXERCISE-ONLY UPLOAD for Class ${validClass}. ONLY solve the exact given exercise questions and sub-parts below strictly according to the exercise heading and instructions. SKIP any passive definition/theory boxes and any solved/worked examples. Do NOT add ANY extra definitions, explanations, Urdu theory, keyFormula notes, tips, or invented example questions. Label sub-parts strictly as "Q1 (a)", "Q1 (b)", ..., "Q1 (z)" and finish ALL sub-parts of one question before moving to the next question. Verify every answer accurately:\n${trimmed}`
              : textHasExercise
                ? `Solve ALL given exercise questions and sub-parts below strictly for a Class ${validClass} student. Do NOT add definitions, extra notes, or extra examples for questions that did not ask for them. Label sub-parts strictly as "Q1 (a)" through "Q1 (z)" before moving to the next question. Verify every answer accurately:\n${trimmed}`
                : `Solve ALL math problem(s), word problems, and sub-parts below step-by-step strictly for a Class ${validClass} student without skipping a single one. Label sub-parts as "Q1 (a)" through "Q1 (z)" before moving to Q2. Use clear, easy words suited to Class ${validClass} in every step note. Double-check every arithmetic step and final unit:\n${trimmed}`;
          const problems = await runSolveCall(
            [
              {
                type: 'text',
                text: promptText,
              },
            ],
            isWordProblem || isExerciseOnly || textHasExercise,
          );
          const payload: SolvePayload = { problems };
          return payload;
        }

        // Solve every attached PDF/image document in parallel for fast batch turnaround
        const settled = await Promise.allSettled(
          docList.map((doc, idx) => {
            const mediaPart =
              doc.mimeType === 'application/pdf'
                ? { type: 'document' as const, mime_type: 'application/pdf', data: doc.base64 }
                : { type: 'image' as const, mime_type: doc.mimeType, data: doc.base64 };

            const mediaRule = userAskedTheory
              ? `Include definitions, theorems, formulas, and examples as requested by the user.`
              : `If this file contains an exercise (exercise headings or numbered questions/parts), ONLY solve the exact given exercise questions and sub-parts strictly using the exact method instructed by the exercise. Do NOT include or add ANY definitions, theory boxes, notes, tips, remarks, keyFormula summaries, or solved/worked/extra examples — unless a specific exercise question literally asks to define something or give an example.`;

            const noteText =
              docList.length === 1 && trimmed
                ? `Carefully read ALL pages of this math photo/PDF including any low-quality, dim, blurry, or handwritten text (note: ${trimmed}). Double-check every digit, sign, fraction, exponent, and unit. Solve strictly at Class ${validClass} level, EXERCISE-WISE and QUESTION-WISE. When a question has sub-parts, label them "Q1 (a)", "Q1 (b)", ..., "Q1 (z)" and finish ALL sub-parts of one question before moving to the next question. ${mediaRule} Present complete accurate downward textbook steps.`
                : `Carefully read ALL pages of ${doc.fileName || `document ${idx + 1}`} including any low-quality, dim, blurry, or handwritten text. Double-check every digit, sign, fraction, exponent, and unit. Solve strictly at Class ${validClass} level, EXERCISE-WISE and QUESTION-WISE. When a question has sub-parts, label them "Q1 (a)", "Q1 (b)", ..., "Q1 (z)" and finish ALL sub-parts of one question before moving to the next question. ${mediaRule} Present complete accurate downward textbook steps.`;

            return runSolveCall([mediaPart, { type: 'text', text: noteText }], true, true).then(
              (probs) => probs as Array<Record<string, unknown>>,
            );
          }),
        );

        const groups: Array<{ problems: Array<Record<string, unknown>> }> = [];
        const warnings: string[] = [];

        settled.forEach((result, idx) => {
          const label = docList[idx].fileName || `Document ${idx + 1}`;
          if (result.status === 'fulfilled') {
            groups.push({ problems: result.value });
          } else {
            warnings.push(
              result.reason instanceof Error ? `${label}: ${result.reason.message}` : `Failed to solve ${label}.`,
            );
          }
        });

        // If user also supplied standalone typed problems alongside multiple docs, solve them in parallel too
        if (docList.length > 1 && trimmed) {
          try {
            const textProbs = await runSolveCall(
              [
                {
                  type: 'text',
                  text: isExerciseOnly
                    ? `EXERCISE-ONLY UPLOAD for Class ${validClass}. ONLY solve the given exercise questions and sub-parts below strictly without ANY extra definitions, notes, tips, or examples. Label sub-parts "Q1 (a)" through "Q1 (z)" before moving to Q2:\n${trimmed}`
                    : `Solve ALL math problem(s) and sub-parts below step-by-step strictly for a Class ${validClass} student. Label sub-parts "Q1 (a)" through "Q1 (z)" before moving to Q2:\n${trimmed}`,
                },
              ],
              true,
            );
            groups.unshift({ problems: textProbs as Array<Record<string, unknown>> });
          } catch (textErr) {
            warnings.push(
              textErr instanceof Error ? textErr.message : 'Could not solve typed text alongside attachments.',
            );
          }
        }

        if (groups.length === 0) {
          throw new Error(warnings[0] || 'Could not read or solve the uploaded document(s).');
        }

        const merged = relabelBatch(groups);
        const payload: SolvePayload =
          warnings.length > 0 ? { problems: merged, warnings } : { problems: merged };
        return payload;
      };

      const payload = await executeSolve();
      res.json(payload);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to solve problem.';
      res.status(502).json({ error: message });
    }
  });

  // Generate fresh practice problems for any topic
  app.post('/api/practice/generate', async (req, res) => {
    try {
      const { topicTitle, gradeBand, coreIdea } = req.body as {
        topicTitle?: string;
        gradeBand?: string;
        coreIdea?: string;
      };
      if (!topicTitle) {
        res.status(400).json({ error: 'Topic title is required.' });
        return;
      }

      const ai = getGeminiClient();
      const interaction = await callWithFastFallback(
        (model, thinkingLevel, reqOptions) =>
          ai.interactions.create(
            {
              model,
              system_instruction: `You are a math curriculum designer creating 3 practice problems (1 Foundation, 1 Intermediate, 1 Challenge) for "${topicTitle}" (${gradeBand || 'School Math'}).
Each problem must have:
- a clear single-question prompt whose answer is concise and checkable (a number, simplified fraction, algebraic expression, or short pair)
- acceptedAnswers array containing equivalent valid string formats (e.g. ["7", "x = 7"] or ["0.75", "3/4"])
- a helpful 1-sentence hint in simple, everyday words
- a complete vertical step-by-step whiteboard solution (lhs, op, rhs, note) using simple, everyday words in every note, and final answer.`,
              input: `Create 3 fresh practice problems for: ${topicTitle}. Concept summary: ${coreIdea || topicTitle}.`,
              generation_config: { thinking_level: thinkingLevel },
              store: false,
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: PRACTICE_SCHEMA,
              },
            },
            reqOptions,
          ),
        false,
      );

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Could not generate practice problems.' });
        return;
      }

      const parsed = JSON.parse(raw) as { problems?: unknown[] };
      if (!Array.isArray(parsed.problems) || parsed.problems.length === 0) {
        res.status(502).json({ error: 'No practice problems returned.' });
        return;
      }

      res.json({ problems: parsed.problems });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to generate practice set.';
      res.status(502).json({ error: message });
    }
  });

  // Translate an English explainer (definition / explanation) into simple everyday Urdu script (no cross-user cache)
  app.post('/api/translate-explainer-ur', async (req, res) => {
    try {
      const { topic, definition, explanation, keyFormula } = req.body as {
        topic?: string;
        definition?: string;
        explanation?: string;
        keyFormula?: string;
      };
      const cleanDef = typeof definition === 'string' ? definition.trim().slice(0, 1500) : '';
      const cleanExp = typeof explanation === 'string' ? explanation.trim().slice(0, 2500) : '';
      const cleanTopic = typeof topic === 'string' ? topic.trim().slice(0, 200) : '';
      const cleanFormula = typeof keyFormula === 'string' ? keyFormula.trim().slice(0, 400) : '';

      if (!cleanDef && !cleanExp) {
        res.status(400).json({ error: 'Definition or explanation text is required.' });
        return;
      }

      const ai = getGeminiClient();
      const inputLines = [
        cleanTopic ? `Topic: ${cleanTopic}` : '',
        cleanDef ? `Definition (English): ${cleanDef}` : '',
        cleanExp ? `Explanation (English): ${cleanExp}` : '',
        cleanFormula ? `Key Formula: ${cleanFormula}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await callWithFastFallback(
        (model, thinkingLevel, reqOptions) =>
          ai.interactions.create(
            {
              model,
              system_instruction: `You are a friendly mathematics teacher translating English math explainers into very simple, natural everyday Urdu script (اردو) for school students.
Rules:
- Keep mathematical symbols, numbers, variables (x, y, a, b), and formulas readable (do not translate algebraic letters).
- Use clear, short, easy-to-read Urdu sentences that match the English meaning accurately.
- If Definition (English) is missing or empty, return "" for definitionUr.
- If Explanation (English) is missing or empty, return "" for explanationUr.
- Return ONLY JSON with keys "definitionUr" and "explanationUr".`,
              input: inputLines,
              generation_config: { thinking_level: thinkingLevel },
              store: false,
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: {
                  type: 'object',
                  properties: {
                    definitionUr: { type: 'string' },
                    explanationUr: { type: 'string' },
                  },
                  required: ['definitionUr', 'explanationUr'],
                },
              },
            },
            reqOptions,
          ),
        false,
      );

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Empty Urdu translation response.' });
        return;
      }

      const cleanedRaw = raw
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      let jsonText = cleanedRaw;
      if (!jsonText.startsWith('{')) {
        const firstBrace = jsonText.indexOf('{');
        const lastBrace = jsonText.lastIndexOf('}');
        if (firstBrace >= 0 && lastBrace > firstBrace) {
          jsonText = jsonText.slice(firstBrace, lastBrace + 1);
        }
      }
      const parsed = JSON.parse(jsonText) as {
        definitionUr?: string;
        explanationUr?: string;
      };
      res.json({
        definitionUr: cleanBoardText(parsed.definitionUr),
        explanationUr: cleanBoardText(parsed.explanationUr),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to translate explainer to Urdu.';
      res.status(502).json({ error: message });
    }
  });

  // Server-side MS Word (.docx / legacy .doc) extraction fallback
  app.post('/api/book-reader/parse-doc', async (req, res) => {
    try {
      const { base64, fileName } = req.body as { base64?: string; fileName?: string };
      if (!base64 || typeof base64 !== 'string') {
        res.status(400).json({ error: 'Word document data is required.' });
        return;
      }
      const buffer = Buffer.from(base64, 'base64');
      let text = '';
      try {
        const result = await mammoth.extractRawText({ buffer });
        text = (result.value || '').trim();
      } catch {
        // Legacy binary .doc fallback: extract readable ASCII/Latin-1 AND UTF-16LE runs (supports Urdu/Unicode)
        const latin = buffer.toString('latin1');
        const asciiRuns = latin.match(/[A-Za-z0-9][A-Za-z0-9 \t.,:;?!()[\]{}+\-*/=^_'"%<>]{5,}/g) || [];
        const filteredAscii = asciiRuns
          .map((s) => s.replace(/[ \t]{2,}/g, ' ').trim())
          .filter((s) => /[A-Za-z]{2,}/.test(s) && !/^WordDocument|Microsoft|Normal\.dotm|Root Entry|SummaryInformation/i.test(s));

        const utf16 = buffer.toString('utf16le');
        const unicodeRuns =
          utf16.match(/[\u0600-\u06FF\u0750-\u077F][\u0600-\u06FF\u0750-\u077F0-9 \t.,:;?!()+\-*/=]{4,}/g) || [];
        const filteredUnicode = unicodeRuns.map((s) => s.replace(/[ \t]{2,}/g, ' ').trim()).filter(Boolean);

        text = [...filteredAscii, ...filteredUnicode].join('\n').trim();
      }
      if (!text) {
        res.status(422).json({ error: `No readable text found in ${fileName || 'this Word document'}.` });
        return;
      }
      res.json({ text });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not read Word document.';
      res.status(500).json({ error: message });
    }
  });

  const BOOK_READER_SCHEMA = {
    type: 'object',
    properties: {
      bookName: { type: 'string' },
      subject: { type: 'string' },
      classLevel: { type: 'integer' },
      warnings: {
        type: 'array',
        items: { type: 'string' },
      },
      chapters: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            chapterNumber: { type: 'string' },
            title: { type: 'string' },
            pageRange: { type: 'string' },
            examples: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  statement: { type: 'string' },
                  solution: { type: 'string' },
                  answer: { type: 'string' },
                  pageRef: { type: 'integer' },
                  diagramNote: { type: 'string' },
                  unclear: { type: 'boolean' },
                },
                required: ['label', 'statement'],
              },
            },
            exercises: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  number: { type: 'string' },
                  pageRef: { type: 'integer' },
                  questions: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        number: { type: 'string' },
                        type: {
                          type: 'string',
                          enum: [
                            'exercise',
                            'mcq',
                            'fill_blank',
                            'true_false',
                            'short',
                            'long',
                            'word_problem',
                            'numerical',
                            'practical',
                          ],
                        },
                        statement: { type: 'string' },
                        parts: {
                          type: 'array',
                          items: {
                            type: 'object',
                            properties: {
                              label: { type: 'string' },
                              text: { type: 'string' },
                              unclear: { type: 'boolean' },
                            },
                            required: ['label', 'text'],
                          },
                        },
                        options: {
                          type: 'array',
                          items: { type: 'string' },
                        },
                        answer: { type: 'string' },
                        pageRef: { type: 'integer' },
                        diagramNote: { type: 'string' },
                        unclear: { type: 'boolean' },
                      },
                      required: ['number', 'type', 'statement', 'parts'],
                    },
                  },
                },
                required: ['title', 'number', 'questions'],
              },
            },
          },
          required: ['chapterNumber', 'title', 'examples', 'exercises'],
        },
      },
    },
    required: ['bookName', 'subject', 'classLevel', 'chapters'],
  };

  const BOOK_READER_SYSTEM_INSTRUCTION = `You are an expert AI Educational Book Reader & Exercise Extractor specialized in Pakistan curriculum textbooks (Class 1 to Class 12) in both English and Urdu.

TASK: Read the provided textbook text or scanned/photographed page images and extract ONLY:
1. Solved Examples, Worked Examples, and Practice Examples (into chapters[].examples)
2. Exercises & ALL Exercise Questions (into chapters[].exercises) including:
   - Sub-questions / parts (a), (b), (c), ..., up to (z), as well as (i), (ii), ... KEPT TOGETHER inside their parent question's "parts" array in exact sequence before moving to the next question
   - Multiple-choice questions (MCQs) with type "mcq" and choices inside "options"
   - Fill in the blanks with type "fill_blank"
   - True/False questions with type "true_false"
   - Short questions with type "short"
   - Long / detailed questions with type "long"
   - Word problems with type "word_problem"
   - Numerical problems with type "numerical"
   - Practical exercises with type "practical"

STRICT ACCURACY RULES (VERIFY EVERY QUESTION & ANSWER):
- For low-quality, blurry, dim, shadowed, tilted, cropped, or handwritten pages, carefully verify every digit (0/8/6/9, 1/7/l, 3/5, 2/z), sign (+, −, ×, ÷, =), decimal point, fraction bar, exponent, root, bracket, unit, compare box (□), and MCQ option BEFORE writing the output.
- MIXED FRACTIONS: ALWAYS keep a single space between the whole number and the fraction (write "2 9/10", NEVER "29/10"; "62 1/2%", NEVER "621/2%"; "133 1/3%", NEVER "1331/3%"; "1 2/3", NEVER "12/3"; "205 2/5%", NEVER "2052/5%"). Keep empty comparison boxes as "□" (e.g. "5/8 □ 70%").
- TWO-COLUMN, CROPPED & MULTI-LINE PAGES: Read strictly top-to-bottom per column (left column completely before right column for English; right column before left column for Urdu). On partially cropped continuation pages, extract every complete readable question and ignore cut-off edge titles, spine/margin fragments, and page badges. Re-join wrapped multi-line sentences belonging to the same question so no question is cut in half or split into phantom extra items.
- INLINE & NESTED SUB-PARTS: Whenever multiple sub-parts appear on the SAME line (e.g. "Q1. Solve: (a) ... (b) ... (c) ..." or "(a) (i) 1/5 (ii) 3/4 ... (b) (i) 0.3 ... (x) 0.75"), ALWAYS split every part into its own item inside the parent question's "parts" array in exact order using nested labels like "(a)(i)", "(a)(ii)", ..., "(b)(x)" when two levels exist.
- EXACT COUNT & PRINTED ANSWERS: Before finishing, silently verify that every question number (Q1, Q2, ..., QN) and every sub-part (a, b, c, ... or i, ii, iii, ... or (a)(i), (b)(x)) visible on the page is present exactly once with zero skips and zero duplicates. Copy exact printed answers into "answer" ONLY if an answer key is visibly printed — never invent or guess an answer.
- Preserve exact exercise/section headings verbatim (including "Self Practice 8A", "Exercise 1.1", "Practice Set 1.2", "Review Exercise", etc.). Do NOT include general textbook prose, chapter introductions, summaries, objectives, notes, headers, footers, cropped edge headings, copyright lines, or page numbers.
- Preserve exact question numbering (e.g. "Q1", "Q2"), sub-part labels ("(a)", "(b)", ..., "(z)", "(i)", "(ii)", "(a)(i)"), equations, scientific notation, mathematical symbols (use clean Unicode like ×, ÷, ±, ≤, ≥, ≠, √, ², ³, π, θ, □ rather than raw LaTeX), and original wording.
- Support both English and Urdu text faithfully without translating Urdu into English or vice versa.
- If a question has a diagram, figure, graph, or table, count equal divisions and shaded parts carefully (including half-shaded diagonal triangles) and describe the diagram and table column headers accurately in "diagramNote".
- Keep accurate "pageRef" integers using [[PAGE:N]] markers or visible page numbers.
- NEVER silently omit unreadable or blurry content: mark it with unclear: true and write "[Text unclear – check original page]" in its text.
- Detect accurate bookName, subject (e.g. Mathematics, Physics, Chemistry, Biology, General Science, Computer Science, English, Urdu, Islamiat, Pakistan Studies), and classLevel (1–12).`;

  // AI Educational Book Reader & Exercise Extractor (supports text chunks AND multimodal page images/scanned PDFs)
  app.post('/api/book-reader/extract', async (req, res) => {
    try {
      const {
        textChunk,
        files,
        fileName,
        classHint,
        subjectHint,
        includeExamples,
      } = req.body as {
        textChunk?: string;
        files?: Array<{ base64?: string; mimeType?: string; fileName?: string; pageNumber?: number }>;
        fileName?: string;
        classHint?: number;
        subjectHint?: string;
        includeExamples?: boolean;
      };

      const validFiles = Array.isArray(files)
        ? files.filter(
            (f): f is { base64: string; mimeType: string; fileName?: string; pageNumber?: number } =>
              Boolean(f && typeof f.base64 === 'string' && f.base64.length > 0 && typeof f.mimeType === 'string'),
          )
        : [];
      const cleanText = typeof textChunk === 'string' ? textChunk.trim() : '';

      if (!cleanText && validFiles.length === 0) {
        res.status(400).json({ error: 'Please provide textbook text or page images to extract.' });
        return;
      }

      const allowExamples =
        Boolean(includeExamples) ||
        (cleanText ? explicitlyRequestsDefinitionsOrExamples(cleanText) : false);

      const ai = getGeminiClient();
      const inputBlocks: Array<Record<string, unknown>> = [];

      const hintLines = [
        fileName ? `Source file: ${fileName}` : '',
        classHint && classHint >= 1 && classHint <= 12 ? `Selected class hint: Class ${classHint}` : '',
        subjectHint ? `Subject hint: ${subjectHint}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      for (const f of validFiles.slice(0, 8)) {
        const mime = f.mimeType.startsWith('image/') || f.mimeType === 'application/pdf'
          ? f.mimeType
          : 'image/jpeg';
        inputBlocks.push({
          type: mime === 'application/pdf' ? 'document' : 'image',
          mime_type: mime,
          data: f.base64,
        });
        if (f.pageNumber) {
          inputBlocks.push({
            type: 'text',
            text: `The file/image above corresponds to page ${f.pageNumber} (${f.fileName || fileName || 'uploaded page'}).`,
          });
        }
      }

      const extractInstruction = allowExamples
        ? 'Extract ALL chapters, solved/worked/practice examples, exercises, questions, sub-parts, MCQs, fill in the blanks, true/false, short/long/word/numerical/practical questions in original order with page references.'
        : 'If the uploaded content contains an exercise, extract ONLY the exercise headings, questions, sub-parts, MCQs, fill in the blanks, true/false, short/long/word/numerical/practical questions in original order with page references — leave chapters[].examples EMPTY and do NOT include definitions or worked/solved examples unless the user explicitly asked for them.';

      inputBlocks.push({
        type: 'text',
        text: [
          hintLines,
          extractInstruction,
          cleanText ? `\nTEXTBOOK CONTENT:\n${cleanText}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      });

      const runExtract = async (
        model: SupportedModel,
        thinkingLevel: 'minimal' | 'low',
        timeout: number,
      ) => {
        const interaction = await ai.interactions.create(
          {
            model,
            system_instruction: BOOK_READER_SYSTEM_INSTRUCTION,
            input: inputBlocks as never,
            generation_config: { thinking_level: thinkingLevel },
            store: false,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: BOOK_READER_SCHEMA,
            },
          },
          { timeout, maxRetries: 1 },
        );
        const raw = interaction.output_text?.trim();
        if (!raw) {
          throw new Error('The AI extractor returned an empty response.');
        }
        const stripped = raw
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        let jsonText = stripped;
        if (!jsonText.startsWith('{')) {
          const firstBrace = jsonText.indexOf('{');
          const lastBrace = jsonText.lastIndexOf('}');
          if (firstBrace >= 0 && lastBrace > firstBrace) {
            jsonText = jsonText.slice(firstBrace, lastBrace + 1);
          }
        }
        return JSON.parse(jsonText) as {
          bookName?: string;
          subject?: string;
          classLevel?: number;
          warnings?: string[];
          chapters?: unknown[];
        };
      };

      let parsed: {
        bookName?: string;
        subject?: string;
        classLevel?: number;
        warnings?: string[];
        chapters?: unknown[];
      };

      const preferHighAccuracy = validFiles.length > 0 && Date.now() >= hydrogenCooldownUntil;
      const primaryModel: SupportedModel = preferHighAccuracy
        ? 'gemini-4-hydrogen'
        : 'gemini-3.5-flash-lite';
      const fallbackModel: SupportedModel = preferHighAccuracy
        ? 'gemini-3.5-flash-lite'
        : 'gemini-4-hydrogen';

      try {
        parsed = await runExtract(primaryModel, 'low', primaryModel === 'gemini-4-hydrogen' ? 55000 : 45000);
      } catch (primaryErr) {
        const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
        if (primaryModel === 'gemini-4-hydrogen' && isQuotaError(msg)) {
          hydrogenCooldownUntil = Date.now() + 15 * 60 * 1000;
        }
        if (fallbackModel === 'gemini-4-hydrogen' && Date.now() < hydrogenCooldownUntil) {
          throw primaryErr;
        }
        try {
          parsed = await runExtract(fallbackModel, 'low', fallbackModel === 'gemini-4-hydrogen' ? 55000 : 45000);
        } catch (fallbackErr) {
          const fbMsg = fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr);
          if (fallbackModel === 'gemini-4-hydrogen' && isQuotaError(fbMsg)) {
            hydrogenCooldownUntil = Date.now() + 15 * 60 * 1000;
          }
          throw new Error(
            isQuotaError(msg) || isQuotaError(fbMsg)
              ? 'API quota reached right now. Please try again shortly.'
              : isHighDemandError(msg) || isHighDemandError(fbMsg)
                ? 'The AI book extractor is briefly busy. Please try again in a moment.'
                : fbMsg || msg,
          );
        }
      }

      const rawChapters = Array.isArray(parsed.chapters) ? parsed.chapters : [];
      const anyChapterHasExercises = rawChapters.some((ch) => {
        if (!ch || typeof ch !== 'object') return false;
        const c = ch as { exercises?: unknown[] };
        return Array.isArray(c.exercises) && c.exercises.length > 0;
      });
      const cleanedChapters = allowExamples
        ? rawChapters
        : rawChapters.map((ch) => {
            if (!ch || typeof ch !== 'object') return ch;
            const c = ch as { exercises?: unknown[]; examples?: unknown[] };
            return anyChapterHasExercises ? { ...c, examples: [] } : c;
          });

      res.json({
        bookName: typeof parsed.bookName === 'string' ? parsed.bookName.trim() : fileName || 'Textbook',
        subject: typeof parsed.subject === 'string' ? parsed.subject.trim() : subjectHint || 'Mathematics',
        classLevel:
          typeof parsed.classLevel === 'number' && parsed.classLevel >= 1 && parsed.classLevel <= 12
            ? Math.floor(parsed.classLevel)
            : classHint && classHint >= 1 && classHint <= 12
              ? classHint
              : 9,
        warnings: Array.isArray(parsed.warnings)
          ? parsed.warnings.filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
          : [],
        chapters: cleanedChapters,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to extract educational book content.';
      res.status(502).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const safeClient = result.code
          .replace(
            'await wsTransport.connect(handlers);',
            '/* HMR WebSocket disabled */',
          )
          .replace('wsTransport.send(data);', '/* HMR WebSocket disabled */');
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(safeClient);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.all('/api/*', (_req, res) => {
      res.status(404).json({ error: 'API route not found.' });
    });
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MathBoard Studio running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
