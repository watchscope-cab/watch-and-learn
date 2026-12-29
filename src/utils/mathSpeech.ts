import type { MathSolution, SolutionStep } from '../types/math';

export interface NarrationSegment {
  id: string;
  kind: 'question' | 'explanation' | 'step' | 'answer';
  stepIndex?: number;
  text: string;
}

export interface SpeechVoiceCandidate {
  voiceURI: string;
  name: string;
  lang: string;
  localService?: boolean;
}

const SUPERSCRIPT_MAP: Record<string, string> = {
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
  '⁻': '-',
  'ⁿ': 'n',
  'ⁱ': 'i',
};

const SUBSCRIPT_MAP: Record<string, string> = {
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
  'ₙ': 'n',
  'ₓ': 'x',
};

export function containsUrduSpeechText(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text || '');
}

export function detectSpeechLang(text: string): string {
  return containsUrduSpeechText(text) ? 'ur-PK' : 'en-US';
}

function decodeSuperscriptRun(run: string): string {
  return run
    .split('')
    .map((ch) => SUPERSCRIPT_MAP[ch] ?? ch)
    .join('');
}

function decodeSubscriptRun(run: string): string {
  return run
    .split('')
    .map((ch) => SUBSCRIPT_MAP[ch] ?? ch)
    .join('');
}

/**
 * Converts a math expression or explanatory line into natural spoken text
 * while keeping Urdu text readable for Urdu TTS voices.
 */
export function mathTextToSpeech(raw: string): string {
  if (!raw || !raw.trim()) return '';

  let s = raw
    .replace(/\[Text unclear[^\]]*\]/gi, 'text unclear, check original page')
    .replace(/\*\*|__|`/g, '')
    .replace(/\$/g, '')
    .replace(/\\frac\s*\{([^}]+)\}\s*\{([^}]+)\}/g, '$1 over $2')
    .replace(/\\sqrt\s*\{([^}]+)\}/g, 'square root of $1')
    .replace(/\\times/g, ' times ')
    .replace(/\\div/g, ' divided by ')
    .replace(/\\pm/g, ' plus or minus ')
    .replace(/\\neq/g, ' is not equal to ')
    .replace(/\\leq/g, ' is less than or equal to ')
    .replace(/\\geq/g, ' is greater than or equal to ')
    .replace(/\\approx/g, ' is approximately ')
    .replace(/\\pi/g, ' pi ')
    .replace(/\\theta/g, ' theta ');

  // Common units with powers/slashes BEFORE generic fraction/power replacement
  s = s
    .replace(/\bkm\s*\/\s*h\b/gi, 'kilometers per hour')
    .replace(/\bm\s*\/\s*s\b/gi, 'meters per second')
    .replace(/\b(cm|mm|m|km|in|ft)\s*(?:²|\^2)(?=$|[\s.,;:!?)])/gi, (_, u: string) => `square ${expandUnit(u)}`)
    .replace(/\b(cm|mm|m|km|in|ft)\s*(?:³|\^3)(?=$|[\s.,;:!?)])/gi, (_, u: string) => `cubic ${expandUnit(u)}`);

  // Roots
  s = s
    .replace(/∛\s*\(([^)]+)\)/g, ' cube root of $1 ')
    .replace(/∛\s*([a-zA-Z0-9]+)/g, ' cube root of $1 ')
    .replace(/√\s*\(([^)]+)\)/g, ' square root of $1 ')
    .replace(/√\s*([a-zA-Z0-9]+)/g, ' square root of $1 ');

  // Unicode superscripts (handle ^2 and ^3 specially for natural phrasing)
  s = s.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿⁱ]+)/g, (match) => {
    const exp = decodeSuperscriptRun(match);
    if (exp === '2') return ' squared ';
    if (exp === '3') return ' cubed ';
    return ` to the power of ${exp} `;
  });

  // Caret exponents
  s = s
    .replace(/\^\s*\(([^)]+)\)/g, ' to the power of $1 ')
    .replace(/\^\s*([a-zA-Z0-9+-]+)/g, (_, exp: string) => {
      if (exp === '2') return ' squared ';
      if (exp === '3') return ' cubed ';
      return ` to the power of ${exp} `;
    });

  // Unicode subscripts
  s = s.replace(/([₀₁₂₃₄₅₆₇₈₉ₙₓ]+)/g, (match) => ` sub ${decodeSubscriptRun(match)} `);

  // Distinguish subtraction vs negative sign BEFORE replacing symbols with words like "equals"
  s = s
    .replace(/[−–—]/g, '-')
    .replace(/(^|[=,;:(+\-×÷*/<>≤≥≠≈⇒→])\s*-\s*(\d|[a-zA-Z(])/g, '$1 negative $2')
    .replace(/(\w|\))\s*-\s*(\w|\()/g, '$1 minus $2')
    .replace(/(^|\s)-\s*(\d|[a-zA-Z])/g, '$1negative $2');

  // Mathematical symbols and Greek letters
  s = s
    .replace(/×/g, ' times ')
    .replace(/÷/g, ' divided by ')
    .replace(/≠/g, ' is not equal to ')
    .replace(/≈/g, ' is approximately ')
    .replace(/≤/g, ' is less than or equal to ')
    .replace(/≥/g, ' is greater than or equal to ')
    .replace(/±/g, ' plus or minus ')
    .replace(/⇒/g, ' implies ')
    .replace(/→/g, ' gives ')
    .replace(/∴/g, ' therefore ')
    .replace(/∵/g, ' because ')
    .replace(/∞/g, ' infinity ')
    .replace(/°/g, ' degrees ')
    .replace(/%/g, ' percent ')
    .replace(/π/g, ' pi ')
    .replace(/θ/g, ' theta ')
    .replace(/α/g, ' alpha ')
    .replace(/β/g, ' beta ')
    .replace(/Δ/g, ' delta ')
    .replace(/∠/g, ' angle ')
    .replace(/△/g, ' triangle ')
    .replace(/⊥/g, ' is perpendicular to ')
    .replace(/∥/g, ' is parallel to ')
    .replace(/∈/g, ' belongs to ')
    .replace(/=/g, ' equals ')
    .replace(/</g, ' is less than ')
    .replace(/>/g, ' is greater than ')
    .replace(/\*/g, ' times ')
    .replace(/·/g, ' ');

  // Simple arithmetic/algebraic fractions like 3/4 or x/2
  s = s
    .replace(/(\b\d+|[a-zA-Z])\s*\/\s*(\d+|[a-zA-Z]\b)/g, '$1 over $2')
    .replace(/\+/g, ' plus ');

  // Clean stray punctuation spacing
  s = s
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,.;:!?])\s*\./g, '$1')
    .trim();

  return s;
}

function expandUnit(unit: string): string {
  switch (unit.toLowerCase()) {
    case 'cm':
      return 'centimeters';
    case 'mm':
      return 'millimeters';
    case 'm':
      return 'meters';
    case 'km':
      return 'kilometers';
    case 'in':
      return 'inches';
    case 'ft':
      return 'feet';
    default:
      return unit;
  }
}

export function formatStepForSpeech(step: SolutionStep, index: number): string {
  const opSpoken = step.op ? mathTextToSpeech(step.op) : '';
  const lhsSpoken = step.lhs ? mathTextToSpeech(step.lhs) : '';
  const rhsSpoken = step.rhs ? mathTextToSpeech(step.rhs) : '';
  const eq = [lhsSpoken, opSpoken, rhsSpoken].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  const note = step.note ? mathTextToSpeech(step.note) : '';

  const parts: string[] = [`Step ${index + 1}.`];
  if (eq) parts.push(`${eq}.`);
  if (note) parts.push(note.endsWith('.') ? note : `${note}.`);
  return parts.join(' ').trim();
}

export function formatQuestionForSpeech(problem: MathSolution): string {
  const cleanedQ =
    problem.kind === 'topic'
      ? problem.question.replace(/^(?:for\s+example|example|ex|e\.g\.)\s*[:\-–]?\s*/i, '')
      : problem.question;
  const label = problem.kind === 'topic' ? 'Example' : 'Question';
  return `${label}. ${mathTextToSpeech(cleanedQ)}.`.replace(/\s+/g, ' ').trim();
}

export function formatExplanationForSpeech(problem: MathSolution): string {
  const chunks: string[] = [];
  if (problem.definition?.trim()) {
    chunks.push(`Definition. ${mathTextToSpeech(problem.definition)}.`);
  }
  if (problem.explanation?.trim()) {
    chunks.push(`Easy way to understand. ${mathTextToSpeech(problem.explanation)}.`);
  }
  if (problem.keyFormula?.trim()) {
    chunks.push(`Key formula. ${mathTextToSpeech(problem.keyFormula)}.`);
  }
  return chunks.join(' ').replace(/\s+/g, ' ').trim();
}

export function formatAnswerForSpeech(problem: MathSolution): string {
  if (!problem.answer?.trim()) return '';
  return `Final answer. ${mathTextToSpeech(problem.answer)}.`.replace(/\s+/g, ' ').trim();
}

export function buildNarrationSegments(
  problem: MathSolution,
  options?: {
    includeQuestion?: boolean;
    includeExplanation?: boolean;
    visibleStepCount?: number;
    includeAnswer?: boolean;
  },
): NarrationSegment[] {
  const includeQuestion = options?.includeQuestion ?? true;
  const includeExplanation = options?.includeExplanation ?? true;
  const maxSteps =
    options?.visibleStepCount !== undefined
      ? Math.min(Math.max(0, options.visibleStepCount), problem.steps.length)
      : problem.steps.length;
  const includeAnswer =
    options?.includeAnswer ??
    (Boolean(problem.answer?.trim()) && maxSteps >= problem.steps.length);

  const segments: NarrationSegment[] = [];

  if (includeExplanation) {
    const expText = formatExplanationForSpeech(problem);
    if (expText) {
      segments.push({ id: 'explanation', kind: 'explanation', text: expText });
    }
  }

  if (includeQuestion && problem.question?.trim()) {
    const qText = formatQuestionForSpeech(problem);
    if (qText) {
      segments.push({ id: 'question', kind: 'question', text: qText });
    }
  }

  for (let i = 0; i < maxSteps; i++) {
    const stepText = formatStepForSpeech(problem.steps[i], i);
    if (stepText) {
      segments.push({
        id: `step-${i}`,
        kind: 'step',
        stepIndex: i,
        text: stepText,
      });
    }
  }

  if (includeAnswer) {
    const ansText = formatAnswerForSpeech(problem);
    if (ansText) {
      segments.push({ id: 'answer', kind: 'answer', text: ansText });
    }
  }

  return segments;
}

export function pickPreferredVoice<T extends SpeechVoiceCandidate>(
  voices: T[],
  lang: string,
  preferredVoiceURI?: string | null,
): T | null {
  if (!voices.length) return null;
  if (preferredVoiceURI) {
    const exactChosen = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (exactChosen) {
      // Only override language if the chosen voice matches the same base language (e.g. en/ur)
      const baseChosen = exactChosen.lang.toLowerCase().split('-')[0];
      const baseTarget = lang.toLowerCase().split('-')[0];
      if (baseChosen === baseTarget) return exactChosen;
    }
  }

  const targetLower = lang.toLowerCase();
  const base = targetLower.split('-')[0];

  const exactMatch = voices.find((v) => v.lang.toLowerCase() === targetLower);
  if (exactMatch) return exactMatch;

  const sameBase = voices.filter((v) => v.lang.toLowerCase().startsWith(base));
  if (sameBase.length > 0) {
    const natural = sameBase.find((v) => /natural|neural|google|samantha|aria|zira/i.test(v.name));
    return natural ?? sameBase.find((v) => v.localService) ?? sameBase[0];
  }

  return null;
}
