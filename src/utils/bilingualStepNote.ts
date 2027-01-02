import type { MathSolution, SolutionStep } from '../types/math.ts';

const URDU_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

export function hasUrduScript(text: string): boolean {
  return URDU_SCRIPT_RE.test(String(text ?? ''));
}

const EXACT_STEP_NOTE_URDU: Record<string, string> = {
  'given percentage': 'دیا گیا فیصد',
  'given percentage expression': 'دیا گیا فیصد کا جملہ',
  'given percentage change problem': 'دیا گیا فیصد میں تبدیلی کا سوال',
  'given expression': 'دیا گیا ریاضیاتی جملہ',
  'given fraction': 'دی گئی کسر',
  'given fraction expression': 'دی گئی کسر کا جملہ',
  'given decimal': 'دیا گیا اعشاریہ',
  'given radical expression': 'دیا گیا جذر کا جملہ',
  'given equation': 'دی گئی مساوات',
  'given quadratic equation': 'دی گئی دو درجی مساوات',
  'given problem': 'دیا گیا سوال',
  'given': 'معلوم (دیا گیا)',
  'write % as a fraction over 100': '٪ کو 100 کے بٹے میں کسر کی صورت میں لکھیں',
  'write percentage as a fraction over 100': 'فیصد کو 100 کے بٹے میں کسر کی صورت میں لکھیں',
  'multiply the top numbers together': 'اوپر والے نمبروں کو آپس میں ضرب دیں',
  'work out the top number': 'اوپر والا نمبر حل کریں',
  'work out the change amount': 'تبدیلی کی مقدار معلوم کریں',
  'find the percentage amount': 'فیصد کی مقدار معلوم کریں',
  'final answer': 'حتمی جواب',
  'final result': 'آخری نتیجہ',
  'final solution': 'حتمی حل',
  'final square root': 'آخری جذر المربع',
  'divide by 100 (move decimal 2 places left)': '100 پر تقسیم کریں (اعشاریہ 2 درجے بائیں طرف لے جائیں)',
  'multiply by 100% to change into percentage': 'فیصد میں بدلنے کے لیے 100٪ سے ضرب دیں',
  'multiply the top number by 100': 'اوپر والے نمبر کو 100 سے ضرب دیں',
  'move decimal point 2 places right': 'اعشاریہ کو 2 درجے دائیں طرف لے جائیں',
  'put part over whole and multiply by 100%': 'حصہ کو کل کے بٹے میں رکھ کر 100٪ سے ضرب دیں',
  'negative numbers have no real square root': 'منفی نمبروں کا حقیقی جذر المربع نہیں ہوتا',
  'multiply top with top and bottom with bottom': 'اوپر کو اوپر سے اور نیچے کو نیچے سے ضرب دیں',
  'multiply the top and bottom numbers': 'اوپر اور نیچے والے نمبروں کو ضرب دیں',
  'keep, change, flip (flip the second fraction)': 'پہلی ویسے ہی، علامت بدلیں اور دوسری کسر الٹ دیں',
  'make the fraction as small as possible': 'کسر کو مختصر ترین شکل میں لکھیں',
  'do brackets first': 'پہلے قوسین (بریکٹ) حل کریں',
  'do this step': 'یہ مرحلہ حل کریں',
  'work out the power': 'قوت نما (طاقت) حل کریں',
  'multiply before adding or subtracting': 'جمع یا تفریق سے پہلے ضرب دیں',
  'divide before adding or subtracting': 'جمع یا تفریق سے پہلے تقسیم کریں',
  'add from left to right': 'بائیں سے دائیں جمع کریں',
  'subtract from left to right': 'بائیں سے دائیں تفریق کریں',
  'open brackets and tidy up both sides': 'بریکٹ کھولیں اور دونوں طرف مختصر کریں',
  'tidy up both sides': 'دونوں طرف کو مختصر کریں',
  'write in standard form ax² + bx + c = 0': 'معیاری صورت ax² + bx + c = 0 میں لکھیں',
  'calculate discriminant d = b² - 4ac': 'ممیز D = b² - 4ac معلوم کریں',
  'negative discriminant gives complex roots only': 'ممیز منفی ہونے کی وجہ سے صرف خیالی جذر ملتے ہیں',
  'equal roots since d = 0': 'D = 0 ہونے کی وجہ سے دونوں جذر برابر ہیں',
  'apply quadratic formula x = (-b ± √d) / 2a': 'دو درجی فارمولا x = (-b ± √D) / 2a لگائیں',
  'find both answers': 'دونوں جواب معلوم کریں',
  'easy example from your file': 'آپ کی فائل سے آسان مثال',
  'put in the numbers': 'فارمولے میں قدریں رکھیں',
  'substitute values': 'قدریں درج کریں',
  'add both sides': 'دونوں طرف جمع کریں',
  'subtract both sides': 'دونوں طرف تفریق کریں',
  'multiply both sides': 'دونوں طرف ضرب دیں',
  'divide both sides': 'دونوں طرف تقسیم کریں',
  'simplify': 'مختصر کریں',
  'simplify the fraction': 'کسر کو مختصر کریں',
  'simplify both sides': 'دونوں طرف مختصر کریں',
  'combine like terms': 'ایک جیسی رقوم کو اکٹھا کریں',
  'flip the second fraction': 'دوسری کسر کو الٹ دیں',
  'cancel the same numbers': 'ایک جیسے نمبر کاٹ دیں',
  'check the answer': 'جواب کی تصدیق کریں',
  'verify': 'تصدیق کریں',
  'take square root': 'جذر المربع لیں',
  'factorize': 'تجزی کریں',
  'use the formula': 'فارمولا استعمال کریں',
  'write the formula': 'فارمولا لکھیں',
  'write down given values': 'دی گئی قدریں لکھیں',
};

const PATTERN_TRANSLATORS: Array<{ re: RegExp; toUrdu: (m: RegExpMatchArray) => string }> = [
  {
    re: /^multiply top and bottom by\s+(.+?)\s+to clear the decimal$/i,
    toUrdu: (m) => `اعشاریہ ختم کرنے کے لیے اوپر اور نیچے ${m[1]} سے ضرب دیں`,
  },
  {
    re: /^divide top and bottom by\s+(.+)$/i,
    toUrdu: (m) => `اوپر اور نیچے ${m[1]} پر تقسیم کریں`,
  },
  {
    re: /^cancel\s+(.+?)\s+with\s+(.+)$/i,
    toUrdu: (m) => `${m[1]} کو ${m[2]} سے کاٹ دیں`,
  },
  {
    re: /^divide both sides by\s+(.+)$/i,
    toUrdu: (m) => `دونوں طرف کو ${m[1]} پر تقسیم کریں`,
  },
  {
    re: /^multiply both sides by\s+(.+)$/i,
    toUrdu: (m) => `دونوں طرف کو ${m[1]} سے ضرب دیں`,
  },
  {
    re: /^divide\s+(.+?)\s+by\s+(.+)$/i,
    toUrdu: (m) => `${m[1]} کو ${m[2]} پر تقسیم کریں`,
  },
  {
    re: /^multiply\s+(.+?)\s+by\s+(.+)$/i,
    toUrdu: (m) => `${m[1]} کو ${m[2]} سے ضرب دیں`,
  },
  {
    re: /^make both bottom numbers match\s*\((.+?)\)$/i,
    toUrdu: (m) => `دونوں نیچے والے نمبر برابر کریں (${m[1]})`,
  },
  {
    re: /^(add|subtract) the top numbers over\s+(.+)$/i,
    toUrdu: (m) =>
      `${m[1].toLowerCase() === 'add' ? 'اوپر والے نمبر جمع کریں' : 'اوپر والے نمبر تفریق کریں'} (${m[2]} پر)`,
  },
  {
    re: /^collect\s+(.+?)\s+terms on the left and numbers on the right$/i,
    toUrdu: (m) => `${m[1]} والی رقوم بائیں طرف اور نمبر دائیں طرف اکٹھے کریں`,
  },
  {
    re: /^add\s+(.+?)\s+to both sides$/i,
    toUrdu: (m) => `دونوں طرف ${m[1]} جمع کریں`,
  },
  {
    re: /^subtract\s+(.+?)\s+from both sides$/i,
    toUrdu: (m) => `دونوں طرف سے ${m[1]} تفریق کریں`,
  },
  {
    re: /^add\s+(.+?)\s+and\s+(.+)$/i,
    toUrdu: (m) => `${m[1]} اور ${m[2]} کو جمع کریں`,
  },
  {
    re: /^subtract\s+(.+?)\s+from\s+(.+)$/i,
    toUrdu: (m) => `${m[2]} میں سے ${m[1]} تفریق کریں`,
  },
  {
    re: /^find\s+(.+)$/i,
    toUrdu: (m) => `${m[1]} معلوم کریں`,
  },
  {
    re: /^calculate\s+(.+)$/i,
    toUrdu: (m) => `${m[1]} کا حساب لگائیں`,
  },
  {
    re: /^put\s+(.+?)\s+into the formula$/i,
    toUrdu: (m) => `فارمولے میں ${m[1]} رکھیں`,
  },
  {
    re: /^substitute\s+(.+)$/i,
    toUrdu: (m) => `${m[1]} درج کریں`,
  },
  {
    re: /^convert\s+(.+?)\s+to\s+(.+)$/i,
    toUrdu: (m) => `${m[1]} کو ${m[2]} میں تبدیل کریں`,
  },
  {
    re: /^round\s+(?:to\s+)?(.+)$/i,
    toUrdu: (m) => `${m[1]} تک گول کریں`,
  },
  {
    re: /^step\s+(\d+)\s*[:.\-]\s*(.+)$/i,
    toUrdu: (m) => `مرحلہ ${m[1]}: ${translateStepNoteToUrdu(m[2])}`,
  },
  {
    re: /^take\s+square\s+root\s+of\s+(?:both\s+sides|(.+))$/i,
    toUrdu: (m) => (m[1] ? `${m[1]} کا جذر المربع لیں` : 'دونوں طرف کا جذر المربع لیں'),
  },
  {
    re: /^expand\s+(.+)$/i,
    toUrdu: (m) => `${m[1]} کو کھولیں`,
  },
  {
    re: /^solve\s+for\s+(.+)$/i,
    toUrdu: (m) => `${m[1]} کے لیے حل کریں`,
  },
  {
    re: /^write\s+(.+?)\s+as\s+(.+)$/i,
    toUrdu: (m) => `${m[1]} کو ${m[2]} کی صورت میں لکھیں`,
  },
  {
    re: /^replace\s+(.+?)\s+with\s+(.+)$/i,
    toUrdu: (m) => `${m[1]} کی جگہ ${m[2]} لکھیں`,
  },
  {
    re: /^move\s+(.+?)\s+to the (left|right)(?: side)?$/i,
    toUrdu: (m) => `${m[1]} کو ${m[2].toLowerCase() === 'left' ? 'بائیں' : 'دائیں'} طرف لے جائیں`,
  },
  {
    re: /^compare\s+(.+)$/i,
    toUrdu: (m) => `${m[1]} کا موازنہ کریں`,
  },
  {
    re: /^check(?:\s+by)?\s+(.+)$/i,
    toUrdu: (m) => `${m[1]} سے تصدیق کریں`,
  },
];

/**
 * Translates common English step notes into clear, everyday Urdu script (اردو)
 * when an AI-provided noteUr is not already present (e.g. local solver or saved history).
 */
export function translateStepNoteToUrdu(note: string): string {
  const trimmed = String(note ?? '').trim();
  if (!trimmed) return '';
  if (hasUrduScript(trimmed)) return trimmed;

  const key = trimmed
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.!]+$/, '');

  const exact = EXACT_STEP_NOTE_URDU[key];
  if (exact) return exact;

  const cleaned = trimmed.replace(/[.!]+$/, '').trim();
  for (const { re, toUrdu } of PATTERN_TRANSLATORS) {
    const match = cleaned.match(re);
    if (match) {
      return toUrdu(match);
    }
  }

  return '';
}

/**
 * Returns the Urdu explanation for a step, preferring an explicit step.noteUr
 * and falling back to local translation of step.note when available.
 */
export function getStepNoteUrdu(step: Pick<SolutionStep, 'note' | 'noteUr'>): string {
  const explicit = String(step.noteUr ?? '').trim();
  if (explicit) return explicit;
  return translateStepNoteToUrdu(step.note);
}

/**
 * Ensures a step carries both English and Urdu notes when a translation is available.
 */
export function ensureBilingualStep(step: SolutionStep): SolutionStep {
  const note = String(step.note ?? '').trim();
  const noteUr = getStepNoteUrdu(step);
  if (!noteUr) return step;
  if (step.noteUr === noteUr) return step;
  return {
    ...step,
    note,
    noteUr,
  };
}

/**
 * Attaches Urdu explanations to every step of a MathSolution when missing.
 */
export function ensureBilingualSolution(solution: MathSolution): MathSolution {
  if (!Array.isArray(solution.steps) || solution.steps.length === 0) return solution;
  return {
    ...solution,
    steps: solution.steps.map(ensureBilingualStep),
  };
}
