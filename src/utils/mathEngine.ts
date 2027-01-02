import type { MathSolution, PracticeProblem } from '../types/math';
import { formatBookishExponentsHtml, parseBookishExponents } from './exponentParser';
import { parseBookishFractions } from './fractionParser';
import { parseBookishRadicals } from './radicalParser';
import { parseBookMath, parseBookSubscripts } from './bookMathParser';
import {
  deduplicateExerciseProblems,
  detectExerciseHeading,
  formatFullQuestionText,
  groupByExercise,
  hasExerciseContent,
  hasExerciseGroups,
  isExerciseOnlyText,
  isNonQuestionNoiseLine,
  isParentInstructionOnlyText,
  isPassiveTheoryOrExampleLine,
  sortExerciseProblemsByQuestionAndPart,
  splitInlineSubParts,
} from './exerciseHelpers.ts';
import { looksLikeTheoryLine } from './localTopicExplainer.ts';
import { getStepNoteUrdu } from './bilingualStepNote.ts';

export function escapeHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Normalizes a student's math answer for flexible comparison:
 * - strips spaces, commas in numbers, and leading variable assignment ("x = 5" -> "5")
 * - normalizes unicode operators (× -> *, ÷ -> /, − -> -)
 */
export function normalizeMathAnswer(raw: string): string {
  let cleaned = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/,/g, '')
    .replace(/\s+/g, ' ');

  // Remove trailing period
  cleaned = cleaned.replace(/\.+$/, '').trim();

  // Strip simple single-variable prefix like "x = 5" -> "5"
  const eqMatch = cleaned.match(/^[a-z]\s*=\s*(.+)$/);
  if (eqMatch) {
    cleaned = eqMatch[1].trim();
  }

  // Collapse spaces around arithmetic operators and slashes
  cleaned = cleaned
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s*\*\s*/g, '*')
    .replace(/\s*\+\s*/g, '+')
    .replace(/\s*-\s*/g, '-')
    .replace(/\s*:\s*/g, ':')
    .replace(/\s*=\s*/g, '=');

  return cleaned;
}

/**
 * Evaluates simple numeric / fraction / mixed-number strings into a finite number
 * when possible (e.g. "17/12", "1 5/12", "0.75", "40%", "-3.5").
 */
export function parseNumericValue(expr: string): number | null {
  const s = normalizeMathAnswer(expr);
  if (!s) return null;

  // Percentage like "25%"
  const pctMatch = s.match(/^(-?\d+(?:\.\d+)?)%$/);
  if (pctMatch) {
    return Number(pctMatch[1]);
  }

  // Mixed number like "1 5/12" or "-1 5/12"
  const mixedMatch = s.match(/^(-?\d+)\s+(\d+)\/(\d+)$/);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const num = Number(mixedMatch[2]);
    const den = Number(mixedMatch[3]);
    if (den === 0) return null;
    const sign = whole < 0 ? -1 : 1;
    return whole + sign * (num / den);
  }

  // Simple fraction like "17/12" or "-3/4"
  const fracMatch = s.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (den === 0) return null;
    return num / den;
  }

  // Plain decimal / integer
  if (/^-?\d+(?:\.\d+)?$/.test(s)) {
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  return null;
}

/**
 * Checks whether a student's answer matches any accepted answer
 * via normalized string comparison OR numeric/fraction equivalence.
 */
export function checkPracticeAnswer(
  userAnswer: string,
  acceptedAnswers: string[],
): boolean {
  const normalizedUser = normalizeMathAnswer(userAnswer);
  if (!normalizedUser) return false;

  const userCompact = normalizedUser.replace(/\s+/g, '');

  for (const accepted of acceptedAnswers) {
    const normalizedAccepted = normalizeMathAnswer(accepted);
    if (normalizedUser === normalizedAccepted) {
      return true;
    }
    if (userCompact === normalizedAccepted.replace(/\s+/g, '')) {
      return true;
    }

    const userNum = parseNumericValue(userAnswer);
    const acceptedNum = parseNumericValue(accepted);
    if (
      userNum !== null &&
      acceptedNum !== null &&
      Math.abs(userNum - acceptedNum) < 1e-4
    ) {
      return true;
    }
  }

  return false;
}

export function computeTopicProgress(
  problems: PracticeProblem[],
  completedIds: string[],
): { completed: number; total: number; percent: number } {
  const total = problems.length;
  if (total === 0) return { completed: 0, total: 0, percent: 0 };
  const set = new Set(completedIds);
  const completed = problems.filter((p) => set.has(p.id)).length;
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
  };
}

export function ensureQuestionNumbers(solutions: MathSolution[]): MathSolution[] {
  return solutions.map((sol, idx) => {
    const raw = (sol.questionNumber || '').trim();
    return {
      ...sol,
      questionNumber: raw || `Q${idx + 1}`,
    };
  });
}

export function formatSolutionPlainText(solutions: MathSolution[]): string {
  const lines: string[] = [];
  let lastExercise = '';
  solutions.forEach((prob, idx) => {
    const exercise = (prob.exercise || '').trim();
    if (exercise && exercise !== lastExercise) {
      if (lines.length > 0) lines.push('');
      lines.push(`=== ${exercise} ===`);
      lines.push('');
      lastExercise = exercise;
    } else if (idx > 0) {
      lines.push('');
      lines.push('----------------------------------------');
      lines.push('');
    }
    const qLabel = prob.questionNumber ? `${prob.questionNumber} · ` : '';
    if (prob.topic) lines.push(`${qLabel}${prob.topic}`);
    if (prob.definition) {
      lines.push(`Definition: ${prob.definition}`);
    }
    if (prob.explanation) {
      lines.push(`Explanation: ${prob.explanation}`);
    }
    if (prob.keyFormula) {
      lines.push(`Key Formula: ${prob.keyFormula}`);
    }
    lines.push(
      prob.kind === 'topic'
        ? `Example: ${prob.question}`
        : formatFullQuestionText(prob.questionNumber, prob.question, idx),
    );
    lines.push('');
    lines.push('Solution:');
    (prob.steps || []).forEach((step) => {
      const eq = [step.lhs, step.op, step.rhs].filter(Boolean).join(' ');
      const noteUr = getStepNoteUrdu(step);
      const noteParts = [step.note, noteUr && noteUr !== step.note ? noteUr : ''].filter(Boolean);
      const note = noteParts.length > 0 ? `   (${noteParts.join(' | ')})` : '';
      lines.push(`  ${eq}${note}`);
    });
    lines.push('');
    lines.push(`Final Answer: ${prob.answer}`);
  });
  return lines.join('\n');
}

export type QuestionListFilter = 'all' | 'unsolved' | 'solved';

export interface QuestionListItem {
  index: number;
  problem: MathSolution;
  solved: boolean;
}

export function isSolutionSolved(
  prob: MathSolution,
  unsolvedIndices?: ReadonlySet<number>,
  index?: number,
): boolean {
  if (unsolvedIndices && index !== undefined && unsolvedIndices.has(index)) {
    return false;
  }
  return Boolean(prob.answer?.trim() && Array.isArray(prob.steps) && prob.steps.length > 0);
}

export function partitionQuestionList(
  problems: MathSolution[],
  unsolvedIndices?: ReadonlySet<number>,
): {
  total: number;
  solvedCount: number;
  unsolvedCount: number;
  items: QuestionListItem[];
} {
  let solvedCount = 0;
  let unsolvedCount = 0;
  const items = problems.map((problem, index) => {
    const solved = isSolutionSolved(problem, unsolvedIndices, index);
    if (solved) solvedCount++;
    else unsolvedCount++;
    return { index, problem, solved };
  });
  return {
    total: problems.length,
    solvedCount,
    unsolvedCount,
    items,
  };
}

export function filterQuestionList(
  items: QuestionListItem[],
  filter: QuestionListFilter,
): QuestionListItem[] {
  if (filter === 'solved') return items.filter((item) => item.solved);
  if (filter === 'unsolved') return items.filter((item) => !item.solved);
  return items;
}

export function getSolvedProblems(
  problems: MathSolution[],
  unsolvedIndices?: ReadonlySet<number>,
): MathSolution[] {
  return problems.filter((problem, index) =>
    isSolutionSolved(problem, unsolvedIndices, index),
  );
}

export function formatAnswerKeyList(
  solutions: MathSolution[],
  sourceLabel?: string | null,
  unsolvedIndices?: Set<number>,
): string {
  const { solvedCount, unsolvedCount, items } = partitionQuestionList(solutions, unsolvedIndices);
  const lines: string[] = [];
  const baseTitle = sourceLabel?.trim()
    ? `Question List — ${sourceLabel.trim()}`
    : 'Question List';
  lines.push(`${baseTitle} (${solutions.length} total · ${solvedCount} solved · ${unsolvedCount} unsolved)`);
  lines.push('');
  if (hasExerciseGroups(solutions)) {
    const grouped = groupByExercise(items, (entry) => entry.problem.exercise);
    grouped.forEach((group, gIdx) => {
      if (gIdx > 0) lines.push('');
      if (group.exercise) {
        lines.push(`[${group.exercise}]`);
      }
      group.entries.forEach(({ index, problem: prob, solved }) => {
        const label = (prob.questionNumber || `Q${index + 1}`).trim();
        const qText = (prob.question || '').replace(/\s+/g, ' ').trim();
        const ans = solved ? (prob.answer || '').trim() : '[Unsolved]';
        lines.push(`  ${label}: ${qText}  ->  ${ans}`);
      });
    });
    return lines.join('\n');
  }
  items.forEach(({ index, problem: prob, solved }) => {
    const label = (prob.questionNumber || `Q${index + 1}`).trim();
    const qText = (prob.question || '').replace(/\s+/g, ' ').trim();
    const ans = solved ? (prob.answer || '').trim() : '[Unsolved]';
    lines.push(`${index + 1}. ${label}: ${qText}  ->  ${ans}`);
  });
  return lines.join('\n');
}

function renderWordFractionHtml(num: string, den: string, nested = false, depth = 0): string {
  const numHtml = formatBookishRadicalsAndExponentsHtml(num, depth + 1);
  const denHtml = formatBookishRadicalsAndExponentsHtml(den, depth + 1);
  const fontSize = nested ? '80%' : '86%';
  const pad = nested ? '0 2px' : '0 4px';
  return `<span style="display:inline-table; vertical-align:middle; text-align:center; border-collapse:collapse; margin:0 2px; font-size:${fontSize}; line-height:1.05;"><span style="display:table-row;"><span style="display:table-cell; border-bottom:1.25px solid currentColor; padding:${pad} 1px ${pad}; white-space:nowrap;">${numHtml}</span></span><span style="display:table-row;"><span style="display:table-cell; padding:1px ${pad} 0 ${pad}; white-space:nowrap;">${denHtml}</span></span></span>`;
}

function renderWordRadicalHtml(index: string | null, radicand: string, depth: number): string {
  const innerHtml =
    depth >= 3
      ? formatBookishExponentsHtml(escapeHtml(radicand))
      : formatBookishMathHtmlInternal(radicand, depth + 1);
  const prefix = index
    ? `<sup style="font-size:65%; vertical-align:super; line-height:0; margin-right:-1px;">${escapeHtml(index)}</sup>`
    : '';
  return `<span style="white-space:nowrap;">${prefix}<span style="font-size:108%; vertical-align:baseline;">&#8730;</span><span style="border-top:1.25px solid currentColor; padding:0 2px; display:inline-block; line-height:1.12;">${innerHtml}</span></span>`;
}

function formatBookishExponentsSegmentHtml(value: string, depth: number): string {
  const expParts = parseBookishExponents(value);
  if (!expParts.some((ep) => ep.type === 'sup')) {
    return escapeHtml(value);
  }
  return expParts
    .map((ep) => {
      if (ep.type === 'text') return escapeHtml(ep.value);
      if (ep.value.includes('/')) {
        const inner = parseBookishFractions(ep.value);
        if (inner.some((ip) => ip.type === 'fraction')) {
          const innerHtml = inner
            .map((ip) =>
              ip.type === 'text'
                ? escapeHtml(ip.value)
                : renderWordFractionHtml(ip.num, ip.den, true, depth + 1),
            )
            .join('');
          return `<sup style="font-size:70%; vertical-align:super; line-height:0;">${innerHtml}</sup>`;
        }
      }
      return `<sup style="font-size:70%; vertical-align:super; line-height:0;">${escapeHtml(ep.value)}</sup>`;
    })
    .join('');
}

function formatBookishSubscriptsAndExponentsHtml(value: string, depth: number): string {
  const subParts = parseBookSubscripts(value);
  if (!subParts.some((sp) => sp.type === 'sub' || sp.type === 'scriptPair')) {
    return formatBookishExponentsSegmentHtml(value, depth);
  }
  return subParts
    .map((sp) => {
      if (sp.type === 'text') return formatBookishExponentsSegmentHtml(sp.value, depth);
      if (sp.type === 'sub') {
        return `<sub style="font-size:68%; vertical-align:sub; line-height:0;">${escapeHtml(sp.value)}</sub>`;
      }
      if (sp.type === 'scriptPair') {
        return `<span style="display:inline-table; vertical-align:middle; text-align:left; font-size:68%; line-height:0.95; margin:0 1px;"><span style="display:table-row;"><span style="display:table-cell;">${escapeHtml(sp.sup)}</span></span><span style="display:table-row;"><span style="display:table-cell;">${escapeHtml(sp.sub)}</span></span></span>`;
      }
      return '';
    })
    .join('');
}

function formatBookishRadicalsAndExponentsHtml(value: string, depth: number): string {
  if (depth < 4 && /[√∛∜]|(?:sqrt|cbrt)\s*\(/i.test(value)) {
    const radParts = parseBookishRadicals(value);
    if (radParts.some((rp) => rp.type === 'radical')) {
      return radParts
        .map((rp) =>
          rp.type === 'text'
            ? formatBookishSubscriptsAndExponentsHtml(rp.value, depth)
            : renderWordRadicalHtml(rp.index, rp.radicand, depth),
        )
        .join('');
    }
  }
  return formatBookishSubscriptsAndExponentsHtml(value, depth);
}

function formatWordFractionsAndBelow(raw: string, depth: number): string {
  const parts = parseBookishFractions(raw);
  if (parts.length === 0) return '';

  return parts
    .map((part) => {
      if (part.type === 'fraction') {
        return renderWordFractionHtml(part.num, part.den, depth > 0, depth);
      }
      return formatBookishRadicalsAndExponentsHtml(part.value, depth);
    })
    .join('');
}

function formatBookishMathHtmlInternal(raw: string, depth: number): string {
  if (!raw) return '';
  if (depth >= 4) return formatWordFractionsAndBelow(raw, depth);

  const nodes = parseBookMath(raw);
  if (nodes.length === 0) return '';

  return nodes
    .map((node) => {
      switch (node.type) {
        case 'text':
          return formatWordFractionsAndBelow(node.value, depth);
        case 'fraction':
          return renderWordFractionHtml(node.num, node.den, depth > 0, depth);
        case 'radical':
          return renderWordRadicalHtml(node.index, node.radicand, depth);
        case 'limit':
          return `<span style="display:inline-table; vertical-align:middle; text-align:center; border-collapse:collapse; margin:0 3px; line-height:1.05; font-family:Cambria Math, Georgia, serif;"><span style="display:table-row;"><span style="display:table-cell; font-size:100%;">${escapeHtml(node.operator)}</span></span><span style="display:table-row;"><span style="display:table-cell; font-size:66%; white-space:nowrap;">${formatBookishMathHtmlInternal(node.sub, depth + 1)}</span></span></span>`;
        case 'integral': {
          const sym =
            node.kind === 'oint'
              ? '&#8750;'
              : node.kind === 'iiint'
                ? '&#8749;'
                : node.kind === 'iint'
                  ? '&#8748;'
                  : '&#8747;';
          if (!node.lower && !node.upper) {
            return `<span style="font-size:150%; vertical-align:middle; margin:0 2px; font-family:Cambria Math, Georgia, serif;">${sym}</span>`;
          }
          return `<span style="display:inline-table; vertical-align:middle; margin:0 2px; line-height:1; font-family:Cambria Math, Georgia, serif;"><span style="display:table-row;"><span style="display:table-cell; vertical-align:middle; font-size:165%; padding-right:1px;" rowspan="2">${sym}</span><span style="display:table-cell; font-size:64%; vertical-align:top; white-space:nowrap;">${node.upper ? formatBookishMathHtmlInternal(node.upper, depth + 1) : '&nbsp;'}</span></span><span style="display:table-row;"><span style="display:table-cell; font-size:64%; vertical-align:bottom; white-space:nowrap;">${node.lower ? formatBookishMathHtmlInternal(node.lower, depth + 1) : '&nbsp;'}</span></span></span>`;
        }
        case 'bigop':
          return `<span style="display:inline-table; vertical-align:middle; text-align:center; border-collapse:collapse; margin:0 3px; line-height:1; font-family:Cambria Math, Georgia, serif;">${node.upper ? `<span style="display:table-row;"><span style="display:table-cell; font-size:64%; white-space:nowrap;">${formatBookishMathHtmlInternal(node.upper, depth + 1)}</span></span>` : ''}<span style="display:table-row;"><span style="display:table-cell; font-size:145%;">${escapeHtml(node.symbol)}</span></span>${node.lower ? `<span style="display:table-row;"><span style="display:table-cell; font-size:64%; white-space:nowrap;">${formatBookishMathHtmlInternal(node.lower, depth + 1)}</span></span>` : ''}</span>`;
        case 'evalBracket':
          return `<span style="white-space:nowrap; font-family:Cambria Math, Georgia, serif;">[${formatBookishMathHtmlInternal(node.inner, depth + 1)}]<span style="display:inline-table; vertical-align:middle; font-size:64%; line-height:0.95; margin-left:1px;"><span style="display:table-row;"><span style="display:table-cell;">${node.upper ? formatBookishMathHtmlInternal(node.upper, depth + 1) : '&nbsp;'}</span></span><span style="display:table-row;"><span style="display:table-cell;">${node.lower ? formatBookishMathHtmlInternal(node.lower, depth + 1) : '&nbsp;'}</span></span></span></span>`;
        case 'over': {
          const inner = formatBookishMathHtmlInternal(node.content, depth + 1);
          if (node.style === 'bar') {
            return `<span style="border-top:1.2px solid currentColor; padding:0 1px; display:inline-block; line-height:1.08;">${inner}</span>`;
          }
          if (node.style === 'hat') {
            return `<span style="display:inline-table; vertical-align:baseline; text-align:center; line-height:0.75;"><span style="display:table-row;"><span style="display:table-cell; font-size:70%;">&#770;</span></span><span style="display:table-row;"><span style="display:table-cell;">${inner}</span></span></span>`;
          }
          const arrow = node.style === 'line' ? '&harr;' : '&rarr;';
          return `<span style="display:inline-table; vertical-align:baseline; text-align:center; line-height:0.75;"><span style="display:table-row;"><span style="display:table-cell; font-size:65%;">${arrow}</span></span><span style="display:table-row;"><span style="display:table-cell;">${inner}</span></span></span>`;
        }
        case 'sup':
          return `<sup style="font-size:70%; vertical-align:super; line-height:0;">${escapeHtml(node.value)}</sup>`;
        case 'sub':
          return `<sub style="font-size:68%; vertical-align:sub; line-height:0;">${escapeHtml(node.value)}</sub>`;
        case 'scriptPair':
          return `<span style="display:inline-table; vertical-align:middle; text-align:left; font-size:68%; line-height:0.95;"><span style="display:table-row;"><span style="display:table-cell;">${escapeHtml(node.sup)}</span></span><span style="display:table-row;"><span style="display:table-cell;">${escapeHtml(node.sub)}</span></span></span>`;
      }
    })
    .join('');
}

/**
 * Converts raw math text into HTML with safe escaping, textbook stacked fractions,
 * limits, integrals, summations, evaluation brackets, overbars/vectors, subscripts,
 * superscript exponents, and radical signs with overbars for exported MS Word documents.
 */
export function formatBookishMathHtml(value: unknown): string {
  return formatBookishMathHtmlInternal(String(value ?? ''), 0);
}

export function buildWordDocumentHtml(solutions: MathSolution[]): string {
  const fmt = (value: unknown) => formatBookishMathHtml(value);

  let lastExercise = '';
  const body = solutions
    .map((prob, idx) => {
      const exercise = (prob.exercise || '').trim();
      const isNewExercise = Boolean(exercise && exercise !== lastExercise);
      if (isNewExercise) lastExercise = exercise;

      const exerciseHeader = isNewExercise
        ? `<div style="margin:${idx > 0 ? '28px' : '6px'} 0 14px 0; padding:8px 14px; background:#185abd; color:#ffffff; border-radius:6px; font-family:Calibri, Cambria, Arial, sans-serif; font-size:13pt; font-weight:700; letter-spacing:0.02em;">${escapeHtml(exercise)}</div>`
        : '';

      const stepsHtml = (prob.steps || [])
        .map((step) => {
          const eq = [step.lhs, step.op, step.rhs].filter(Boolean).join(' ');
          const noteUr = getStepNoteUrdu(step);
          const noteEnHtml = step.note
            ? `<div style="color:#1e3a8a; font-size:10.5pt; margin-left:14px;">${fmt(step.note)}</div>`
            : '';
          const noteUrHtml =
            noteUr && noteUr !== step.note
              ? `<div dir="rtl" lang="ur" style="color:#1e3a8a; font-family:'Noto Nastaliq Urdu','Jameel Noori Nastaleeq',serif; font-size:11pt; line-height:2; text-align:right; margin-right:14px;">${escapeHtml(noteUr)}</div>`
              : '';
          return `<div style="margin:8px 0 8px 18px; font-size:12.5pt; font-weight:600; color:#0b3a82;">${fmt(eq)}${noteEnHtml}${noteUrHtml}</div>`;
        })
        .join('');

      const separator =
        idx > 0 && !isNewExercise
          ? `<div style="margin:26px 0 18px 0; border-top:2px dashed #cbd5e1;"></div>`
          : '';

      const topicBlock =
        prob.definition || prob.explanation || prob.keyFormula
          ? `
          <div style="margin:8px 0 12px 0; padding:10px 14px; background:#eff6ff; border-left:4px solid #1d4ed8; border-radius:4px; font-size:11pt; color:#0f172a;">
            ${prob.definition ? `<div style="margin-bottom:4px;"><strong>Definition:</strong> ${fmt(prob.definition)}</div>` : ''}
            ${prob.explanation ? `<div style="margin-bottom:4px;"><strong>Explanation:</strong> ${fmt(prob.explanation)}</div>` : ''}
            ${prob.keyFormula ? `<div><strong>Key Formula:</strong> ${fmt(prob.keyFormula)}</div>` : ''}
          </div>`
          : '';

      return `
        ${exerciseHeader}
        ${separator}
        <div style="font-family:Calibri, Cambria, Arial, sans-serif; color:#0b3a82; line-height:1.6;">
          <div style="font-size:10pt; text-transform:uppercase; letter-spacing:0.06em; color:#64748b; font-weight:700; margin-bottom:4px;">
            ${escapeHtml(
              prob.questionNumber
                ? `${prob.questionNumber} · ${prob.topic || ''}`
                : prob.topic || `Question ${idx + 1}`,
            )}
          </div>
          ${topicBlock}
          <div style="font-size:13pt; font-weight:700; color:#c81e1e; margin-bottom:12px; padding-bottom:8px; border-bottom:2px solid #c81e1e;">
            ${
              prob.kind === 'topic'
                ? `Worked Example: ${fmt(prob.question)}`
                : fmt(formatFullQuestionText(prob.questionNumber, prob.question, idx))
            }
          </div>
          <div style="font-size:12pt; font-weight:700; color:#0b3a82; text-decoration:underline; margin-bottom:8px;">
            Solution:
          </div>
          ${stepsHtml}
          <div style="margin-top:16px; padding:10px 14px; border:2px solid #14532d; background:#f0fdf4; color:#14532d; border-radius:6px; font-size:12.5pt; font-weight:700;">
            Final Answer: ${fmt(prob.answer)}
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8" />
      <title>Math Solution</title>
      <style>
        @page { margin: 0.75in; }
        body { font-family: Calibri, Cambria, Arial, sans-serif; color: #0f172a; }
      </style>
    </head>
    <body>
      ${body}
    </body>
    </html>
  `;
}

export function validateSolveInput(query: string, hasAttachment: boolean): string | null {
  if (!query.trim() && !hasAttachment) {
    return 'Please type a math problem or attach an image, PDF, or Word document.';
  }
  if (query.trim().length > 16000) {
    return 'Please keep the problem text under 16,000 characters.';
  }
  return null;
}

/**
 * Parses pasted or typed unsolved questions into numbered MathSolution items
 * with empty steps/answer so the board tracks them as Unsolved on the right-side list.
 */
export function parseUnsolvedQuestionList(
  rawText: string,
  topicLabel?: string,
): MathSolution[] {
  const cleaned = String(rawText ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/^---\s+.+?\s+---\s*$/gm, '')
    .trim();
  if (!cleaned) return [];

  const rawLines = cleaned
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  // Split short semicolon-separated lists (e.g. "2x + 4 = 10; 3/4 + 1/2; 24 + 6")
  // while keeping prose sentences with semicolons intact.
  const lines: string[] = [];
  for (const rawLine of rawLines) {
    if (rawLine.includes(';')) {
      const parts = rawLine
        .split(';')
        .map((p) => p.trim())
        .filter(Boolean);
      const looksLikeShortMathList =
        parts.length >= 2 &&
        parts.every((p) => p.length <= 60 && /\d|[xyz]/i.test(p) && !/[.?!]\s+[A-Z]/.test(p));
      if (looksLikeShortMathList) {
        lines.push(...parts);
        continue;
      }
    }
    lines.push(rawLine);
  }

  const items: MathSolution[] = [];
  const exerciseMode = hasExerciseContent(cleaned);
  const exerciseOnlyStrict = isExerciseOnlyText(cleaned);
  const hasNumberedQuestions = lines.some((l) =>
    /^(?:Q(?:uestion)?\.?\s*\d+[.):]?\s+|\d+[.):]\s+)/i.test(l),
  );
  let currentExercise: string | undefined;
  let currentParentQ = '';
  let currentParentInstruction = '';
  let lastWasNumberedOrSub = false;
  let exercisePlainIdx = 1;
  let defIdx = 1;

  const fallbackTopic = (topicLabel || '').trim() || 'Unsolved Question';
  const isGenericParentVerb = (inst: string): boolean =>
    /^(?:solve|evaluate|calculate|compute|simplify|find|answer)(?:\s+the\s+following)?\s*[:.\-]?$/i.test(
      inst.trim(),
    );

  for (const line of lines) {
    const exerciseHeading = detectExerciseHeading(line);
    if (exerciseHeading) {
      currentExercise = exerciseHeading;
      currentParentQ = '';
      currentParentInstruction = '';
      lastWasNumberedOrSub = false;
      exercisePlainIdx = 1;
      defIdx = 1;
      continue;
    }

    // Drop standalone page numbers, running headers/footers, copyright lines, and bare instructions
    if (isNonQuestionNoiseLine(line)) {
      continue;
    }

    // In exercise-only mode, skip passive textbook definitions/examples/notes
    if (exerciseOnlyStrict && isPassiveTheoryOrExampleLine(line)) {
      continue;
    }

    // Attach standalone "Example: ..." lines directly onto the preceding definition/theory item
    const followExMatch = line.match(/^(?:example|ex\.?|e\.?\s*g\.?)\s*[:\-–—]\s*(.+)$/i);
    if (followExMatch) {
      if (exerciseOnlyStrict) {
        continue;
      }
      if (items.length > 0 && items[items.length - 1].kind === 'topic') {
        const prev = items[items.length - 1];
        const exText = followExMatch[1].trim();
        items[items.length - 1] = {
          ...prev,
          definition: prev.definition || prev.question,
          question: `Example: ${exText}`,
        };
        continue;
      }
    }

    // Handle standalone parent heading lines like "Q3." or "Question 3:"
    const bareParentMatch = line.match(/^(?:Q(?:uestion)?\.?\s*(\d+)[.):]?|(\d+)[.)])\s*$/i);
    if (bareParentMatch) {
      currentParentQ = `Q${bareParentMatch[1] || bareParentMatch[2]}`;
      currentParentInstruction = '';
      lastWasNumberedOrSub = false;
      continue;
    }

    // Require either a "Q"/"Question" prefix OR an explicit delimiter (., ), :)
    // so plain numeric expressions like "24 + 12 ÷ 3" stay intact.
    const parentMatch = line.match(
      /^(?:Q(?:uestion)?\.?\s*(\d+)[.):]?\s+|(\d+)[.):]\s+)(.+)$/i,
    );
    const subMatch = line.match(/^\(?([a-z]|[ivxlc]{1,6})[).:]\s+(.+)$/i);
    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);

    if (parentMatch) {
      const qNum = parentMatch[1] || parentMatch[2];
      const body = parentMatch[3].trim();
      const inlineParts = splitInlineSubParts(body);
      if (inlineParts && inlineParts.parts.length >= 2) {
        currentParentQ = `Q${qNum}`;
        const cleanedStem = inlineParts.stem;
        currentParentInstruction =
          cleanedStem && !isGenericParentVerb(cleanedStem)
            ? cleanedStem.replace(/\s+/g, ' ').trim()
            : '';
        lastWasNumberedOrSub = true;
        for (const part of inlineParts.parts) {
          const fullSubQuestion = currentParentInstruction
            ? `${currentParentInstruction.endsWith(':') ? currentParentInstruction : `${currentParentInstruction}:`} ${part.body}`
            : part.body;
          items.push({
            ...(currentExercise ? { exercise: currentExercise } : {}),
            questionNumber: `Q${qNum} ${part.partLabel}`,
            topic: fallbackTopic,
            question: fullSubQuestion,
            steps: [],
            answer: '',
          });
        }
        continue;
      }
      const looksLikeNumericInstructionHeading =
        /^(?:round|give|express|write|estimate|approximate|correct|convert|state|show|find|solve|evaluate|simplify|calculate|factor(?:is|iz)e|expand|divide|multiply)\b.{0,100}:\s*$/i.test(
          body,
        ) && !/[=+×÷*/^√<>≤≥]/.test(body);
      if ((isParentInstructionOnlyText(body) || looksLikeNumericInstructionHeading) && lines.length > 1) {
        currentParentQ = `Q${qNum}`;
        currentParentInstruction = isGenericParentVerb(body)
          ? ''
          : body.replace(/\s+/g, ' ').trim();
        lastWasNumberedOrSub = false;
        continue;
      }
      const singleSubMatch = body.match(/^\(([a-z]|[ivxlc]{1,6})\)\s+(.+)$/i);
      if (singleSubMatch) {
        const subToken = singleSubMatch[1].toLowerCase();
        const subBody = singleSubMatch[2].trim();
        if (subBody && !/^[+\-*/×÷^=]/.test(subBody)) {
          currentParentQ = `Q${qNum}`;
          currentParentInstruction = '';
          lastWasNumberedOrSub = true;
          items.push({
            ...(currentExercise ? { exercise: currentExercise } : {}),
            questionNumber: `Q${qNum} (${subToken})`,
            topic: fallbackTopic,
            question: subBody,
            steps: [],
            answer: '',
          });
          continue;
        }
      }
      currentParentQ = `Q${qNum}`;
      currentParentInstruction = '';
      lastWasNumberedOrSub = true;
      items.push({
        ...(currentExercise ? { exercise: currentExercise } : {}),
        questionNumber: `Q${qNum}`,
        topic: fallbackTopic,
        question: body,
        steps: [],
        answer: '',
      });
      continue;
    }

    const standaloneInline = splitInlineSubParts(line);
    if (standaloneInline && standaloneInline.parts.length >= 2) {
      const targetParent = currentParentQ || `Q${currentExercise ? exercisePlainIdx++ : items.length + 1}`;
      currentParentQ = targetParent;
      const cleanedStem = standaloneInline.stem;
      const activeInst =
        cleanedStem && !isGenericParentVerb(cleanedStem)
          ? cleanedStem.replace(/\s+/g, ' ').trim()
          : currentParentInstruction;
      if (cleanedStem && !isGenericParentVerb(cleanedStem)) {
        currentParentInstruction = activeInst;
      }
      lastWasNumberedOrSub = true;
      for (const part of standaloneInline.parts) {
        const fullSubQuestion = activeInst
          ? `${activeInst.endsWith(':') ? activeInst : `${activeInst}:`} ${part.body}`
          : part.body;
        items.push({
          ...(currentExercise ? { exercise: currentExercise } : {}),
          questionNumber: `${targetParent} ${part.partLabel}`,
          topic: fallbackTopic,
          question: fullSubQuestion,
          steps: [],
          answer: '',
        });
      }
      continue;
    }

    if (subMatch) {
      const subLabel = subMatch[1].toLowerCase();
      const body = subMatch[2].trim();
      const fullSubQuestion = currentParentInstruction
        ? `${currentParentInstruction.endsWith(':') ? currentParentInstruction : `${currentParentInstruction}:`} ${body}`
        : body;
      const numLabel = currentParentQ ? `${currentParentQ} (${subLabel})` : `(${subLabel})`;
      lastWasNumberedOrSub = true;
      items.push({
        ...(currentExercise ? { exercise: currentExercise } : {}),
        questionNumber: numLabel,
        topic: fallbackTopic,
        question: fullSubQuestion,
        steps: [],
        answer: '',
      });
      continue;
    }

    if (bulletMatch) {
      const text = bulletMatch[1].trim();
      if (!text || isNonQuestionNoiseLine(text)) continue;
      lastWasNumberedOrSub = false;
      items.push({
        ...(currentExercise ? { exercise: currentExercise } : {}),
        questionNumber: `Q${currentExercise ? exercisePlainIdx : items.length + 1}`,
        topic: fallbackTopic,
        question: text,
        steps: [],
        answer: '',
      });
      exercisePlainIdx++;
      continue;
    }

    const text = line;
    if (!text) continue;

    if (looksLikeTheoryLine(text)) {
      if (exerciseOnlyStrict) {
        continue;
      }
      lastWasNumberedOrSub = false;
      items.push({
        ...(currentExercise ? { exercise: currentExercise } : {}),
        kind: 'topic',
        questionNumber: `Def ${defIdx++}`,
        topic: 'Definition / Theory',
        definition: text,
        question: text,
        steps: [],
        answer: '',
      });
      continue;
    }

    // In a numbered exercise, merge wrapped prose continuation lines back onto the preceding
    // question instead of counting them as phantom extra questions.
    // Keep standalone math expressions (e.g. "24 + 12 ÷ 3 × 2 - 4") as separate questions.
    const looksLikeStandaloneMath =
      /^[−-]?\d/.test(text) ||
      /[=+×÷*/^√<>≤≥]/.test(text) ||
      /^\(?[−-]?[\d(]/.test(text);
    if (
      (exerciseMode || hasNumberedQuestions) &&
      hasNumberedQuestions &&
      lastWasNumberedOrSub &&
      items.length > 0 &&
      !looksLikeStandaloneMath
    ) {
      const prev = items[items.length - 1];
      if (!/[=+×÷*/^√<>≤≥]/.test(prev.question) || /\?/.test(text) || /^[a-z]/.test(text)) {
        prev.question = `${prev.question} ${text}`.replace(/\s+/g, ' ').trim();
        continue;
      }
    }

    // Skip unnumbered prose intro line that appears before Q1 in a numbered exercise
    if (
      hasNumberedQuestions &&
      items.length === 0 &&
      !looksLikeStandaloneMath &&
      !/\?/.test(text)
    ) {
      continue;
    }

    lastWasNumberedOrSub = false;
    items.push({
      ...(currentExercise ? { exercise: currentExercise } : {}),
      questionNumber: `Q${currentExercise ? exercisePlainIdx : items.length + 1}`,
      topic: fallbackTopic,
      question: text,
      steps: [],
      answer: '',
    });
    exercisePlainIdx++;
  }

  const deduped = deduplicateExerciseProblems(items);
  const seenParentByEx = new Map<string, string>();
  const finishedParentsByEx = new Set<string>();
  let hasInterleavedParent = false;
  for (let i = 0; i < deduped.length; i++) {
    const p = deduped[i];
    const exKey = (p.exercise || '').trim().toLowerCase();
    const match = (p.questionNumber || '').match(/^(Q\d+)\s*\(/i);
    if (!match) {
      const prev = seenParentByEx.get(exKey);
      if (prev) finishedParentsByEx.add(`${exKey}||${prev}`);
      seenParentByEx.delete(exKey);
      continue;
    }
    const parentKey = match[1].toUpperCase();
    if (finishedParentsByEx.has(`${exKey}||${parentKey}`)) {
      hasInterleavedParent = true;
      break;
    }
    const prev = seenParentByEx.get(exKey);
    if (prev && prev !== parentKey) {
      finishedParentsByEx.add(`${exKey}||${prev}`);
    }
    seenParentByEx.set(exKey, parentKey);
  }
  const hasExplicitExercise = deduped.some((p) => Boolean(p.exercise));
  if (hasExplicitExercise || hasInterleavedParent) {
    return sortExerciseProblemsByQuestionAndPart(
      deduped,
      (p) => p.exercise,
      (p) => p.questionNumber,
    );
  }
  return deduped;
}

