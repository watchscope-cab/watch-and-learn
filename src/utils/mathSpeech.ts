import type { MathSolution, SolutionStep } from '../types/math';
import { getStepNoteUrdu } from './bilingualStepNote.ts';
import {
  parseQuestionPartLabel,
  stripLeadingQuestionPartPrefix,
} from './exerciseHelpers.ts';

export type VoiceLanguage = 'en' | 'ur';

export interface NarrationSegment {
  id: string;
  kind: 'question' | 'explanation' | 'step' | 'answer';
  stepIndex?: number;
  text: string;
  lang?: VoiceLanguage | 'en-US' | 'ur-PK';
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

export function isUrduVoiceCandidate(voice: SpeechVoiceCandidate): boolean {
  const langLower = (voice.lang || '').toLowerCase();
  const nameLower = (voice.name || '').toLowerCase();
  return (
    langLower.startsWith('ur') ||
    /\b(?:urdu|uzma|asad|salman|gul|pakistan)\b/i.test(nameLower)
  );
}

export function hasUrduVoice(voices: SpeechVoiceCandidate[]): boolean {
  return voices.some((v) => isUrduVoiceCandidate(v));
}

/**
 * Converts common math symbols into natural spoken Urdu while keeping Urdu prose intact.
 */
export function mathTextToSpeechUr(raw: string): string {
  if (!raw || !raw.trim()) return '';
  return raw
    .replace(/\[Text unclear[^\]]*\]/gi, 'تحریر غیر واضح ہے')
    .replace(/\*\*|__|`/g, '')
    .replace(/\$/g, '')
    .replace(/\\times|×|\*/g, ' ضرب ')
    .replace(/\\div|÷/g, ' تقسیم ')
    .replace(/\\pm|±/g, ' جمع یا منفی ')
    .replace(/\\neq|≠/g, ' برابر نہیں ')
    .replace(/\\leq|≤/g, ' چھوٹا یا برابر ')
    .replace(/\\geq|≥/g, ' بڑا یا برابر ')
    .replace(/\\approx|≈/g, ' تقریباً ')
    .replace(/\\pi|π/g, ' پائی ')
    .replace(/\\theta|θ/g, ' تھیٹا ')
    .replace(/∛/g, ' کعب جزر ')
    .replace(/√/g, ' جذر ')
    .replace(/²|\^2/g, ' مربع ')
    .replace(/³|\^3/g, ' مکعب ')
    .replace(/%/g, ' فیصد ')
    .replace(/=/g, ' برابر ہے ')
    .replace(/\+/g, ' جمع ')
    .replace(/[−–—]/g, ' منفی ')
    .replace(/(\w|\))\s*-\s*(\w|\()/g, '$1 منفی $2')
    .replace(/\s+/g, ' ')
    .trim();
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

export function formatStepForSpeech(
  step: SolutionStep,
  index: number,
  voiceLang: VoiceLanguage = 'en',
): string {
  if (voiceLang === 'ur') {
    const opSpoken = step.op ? mathTextToSpeechUr(step.op) : '';
    const lhsSpoken = step.lhs ? mathTextToSpeechUr(step.lhs) : '';
    const rhsSpoken = step.rhs ? mathTextToSpeechUr(step.rhs) : '';
    const eq = [lhsSpoken, opSpoken, rhsSpoken].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    const urNote = getStepNoteUrdu(step) || step.note;
    const note = urNote ? mathTextToSpeechUr(urNote) : '';
    const parts: string[] = [`مرحلہ ${index + 1}۔`];
    if (eq) parts.push(`${eq}۔`);
    if (note) parts.push(`${note}۔`);
    return parts.join(' ').trim();
  }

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

export function formatQuestionForSpeech(
  problem: MathSolution,
  voiceLang: VoiceLanguage = 'en',
): string {
  if (problem.kind === 'topic') {
    const cleanedExample = problem.question.replace(
      /^(?:for\s+example|example|ex|e\.g\.)\s*[:\-–]?\s*/i,
      '',
    );
    if (voiceLang === 'ur') {
      return `مثال۔ ${mathTextToSpeechUr(cleanedExample)}۔`.replace(/\s+/g, ' ').trim();
    }
    return `Example. ${mathTextToSpeech(cleanedExample)}.`.replace(/\s+/g, ' ').trim();
  }

  const parsed = parseQuestionPartLabel(problem.questionNumber, 0);
  const body = stripLeadingQuestionPartPrefix(problem.questionNumber, problem.question, 0);
  const qNumMatch = parsed.parentLabel.match(/^Q(\d+)$/i);
  const hasExplicitLabel = Boolean(problem.questionNumber?.trim());
  const partToken = parsed.partLabel ? parsed.partLabel.replace(/[()]/g, '').trim() : '';

  if (voiceLang === 'ur') {
    let label = 'سوال';
    if (hasExplicitLabel && qNumMatch && parsed.isPart && partToken) {
      label = `سوال ${qNumMatch[1]} حصہ ${partToken}`;
    } else if (hasExplicitLabel && qNumMatch) {
      label = `سوال ${qNumMatch[1]}`;
    } else if (hasExplicitLabel) {
      label = parsed.displayLabel;
    }
    return `${label}۔ ${mathTextToSpeechUr(body)}۔`.replace(/\s+/g, ' ').trim();
  }

  let label = 'Question';
  if (hasExplicitLabel && qNumMatch && parsed.isPart && partToken) {
    label = `Q${qNumMatch[1]} part ${partToken}`;
  } else if (hasExplicitLabel && qNumMatch) {
    label = `Q${qNumMatch[1]}`;
  } else if (hasExplicitLabel) {
    label = parsed.displayLabel;
  }
  return `${label}. ${mathTextToSpeech(body)}.`.replace(/\s+/g, ' ').trim();
}

export function formatExplanationForSpeech(
  problem: MathSolution,
  voiceLang: VoiceLanguage = 'en',
): string {
  if (voiceLang === 'ur') {
    const chunks: string[] = [];
    const defText = problem.definitionUr?.trim() || problem.definition?.trim();
    const expText = problem.explanationUr?.trim() || problem.explanation?.trim();
    if (defText) {
      chunks.push(`تعریف۔ ${mathTextToSpeechUr(defText)}۔`);
    }
    if (expText) {
      chunks.push(`آسان وضاحت۔ ${mathTextToSpeechUr(expText)}۔`);
    }
    if (problem.keyFormula?.trim()) {
      chunks.push(`اہم فارمولا۔ ${mathTextToSpeechUr(problem.keyFormula)}۔`);
    }
    return chunks.join(' ').replace(/\s+/g, ' ').trim();
  }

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

export function formatAnswerForSpeech(
  problem: MathSolution,
  voiceLang: VoiceLanguage = 'en',
): string {
  if (!problem.answer?.trim()) return '';
  if (voiceLang === 'ur') {
    return `آخری جواب۔ ${mathTextToSpeechUr(problem.answer)}۔`.replace(/\s+/g, ' ').trim();
  }
  return `Final answer. ${mathTextToSpeech(problem.answer)}.`.replace(/\s+/g, ' ').trim();
}

export function buildNarrationSegments(
  problem: MathSolution,
  options?: {
    includeQuestion?: boolean;
    includeExplanation?: boolean;
    visibleStepCount?: number;
    includeAnswer?: boolean;
    voiceLang?: VoiceLanguage;
  },
): NarrationSegment[] {
  const voiceLang: VoiceLanguage = options?.voiceLang ?? 'en';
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
    const expText = formatExplanationForSpeech(problem, voiceLang);
    if (expText) {
      segments.push({ id: 'explanation', kind: 'explanation', text: expText, lang: voiceLang });
    }
  }

  if (includeQuestion && problem.question?.trim()) {
    const qText = formatQuestionForSpeech(problem, voiceLang);
    if (qText) {
      segments.push({ id: 'question', kind: 'question', text: qText, lang: voiceLang });
    }
  }

  for (let i = 0; i < maxSteps; i++) {
    const stepText = formatStepForSpeech(problem.steps[i], i, voiceLang);
    if (stepText) {
      segments.push({
        id: `step-${i}`,
        kind: 'step',
        stepIndex: i,
        text: stepText,
        lang: voiceLang,
      });
    }
  }

  if (includeAnswer) {
    const ansText = formatAnswerForSpeech(problem, voiceLang);
    if (ansText) {
      segments.push({ id: 'answer', kind: 'answer', text: ansText, lang: voiceLang });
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

  const sameBase = voices.filter((v) =>
    base === 'ur'
      ? isUrduVoiceCandidate(v)
      : v.lang.toLowerCase().startsWith(base),
  );
  if (sameBase.length > 0) {
    const natural = sameBase.find((v) => /natural|neural|google|samantha|aria|zira|uzma|asad|salman/i.test(v.name));
    return natural ?? sameBase.find((v) => v.localService) ?? sameBase[0];
  }

  return null;
}
