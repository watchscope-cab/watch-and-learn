import type {
  ReaderChapter,
  ReaderExercise,
  ReaderQuestion,
  ReaderQuestionPart,
} from '../types/bookReader';
import type { MathSolution, SolutionStep } from '../types/math';
import type { ReaderSolveTargetUpdate } from './bookReaderHelpers';
import {
  asksForExampleOrDefinition,
  isTheoreticalExerciseQuestion,
  stripUnrequestedExerciseTheory,
} from './exerciseHelpers';
import { ensureBilingualSolution } from './bilingualStepNote';
import { solveSingleMathLocally } from './localMathSolver';
import {
  isNetworkOfflineError,
  lookupCachedSolution,
  saveCachedSolution,
} from './offlineStorage';

export interface ReaderSolveTarget {
  key: string;
  chapterId: string;
  exerciseId: string;
  questionId: string;
  partId?: string;
  label: string;
  prompt: string;
  classLevel: number;
}

export interface SolveReaderTargetsResult {
  updates: ReaderSolveTargetUpdate[];
  solvedCount: number;
  failedCount: number;
  error?: string;
}

const SOLVE_BATCH_SIZE = 4;
const SOLVE_BATCH_TIMEOUT_MS = 55_000;

export function makeReaderItemKey(
  chapterId: string,
  exerciseId: string,
  questionId: string,
  partId?: string,
): string {
  return partId
    ? `${chapterId}::${exerciseId}::${questionId}::${partId}`
    : `${chapterId}::${exerciseId}::${questionId}`;
}

export function buildReaderSolvePrompt(
  q: ReaderQuestion,
  part?: ReaderQuestionPart,
): string {
  if (part) {
    const cleanStmt = (q.statement || '').trim();
    const cleanPart = (part.text || '').trim();
    if (!cleanStmt || /^(solve|find|evaluate|simplify|calculate|compute|factorize|factorise|prove|verify|determine)\b.*:?\s*$/i.test(cleanStmt)) {
      return cleanStmt ? `${cleanStmt.replace(/:\s*$/, '')}: ${cleanPart}` : cleanPart;
    }
    return `${cleanStmt}\n${part.label} ${cleanPart}`;
  }
  const lines: string[] = [];
  if (q.statement?.trim()) lines.push(q.statement.trim());
  if (q.options && q.options.length > 0) {
    lines.push(...q.options);
  }
  return lines.join('\n').trim();
}

export function buildSingleReaderSolveTarget(
  chapter: ReaderChapter,
  exercise: ReaderExercise,
  question: ReaderQuestion,
  classLevel: number,
  part?: ReaderQuestionPart,
): ReaderSolveTarget | null {
  const prompt = buildReaderSolvePrompt(question, part);
  if (!prompt || /\[text unclear/i.test(prompt) && prompt.replace(/\[text unclear[^\]]*\]/gi, '').trim().length < 2) {
    return null;
  }
  return {
    key: makeReaderItemKey(chapter.id, exercise.id, question.id, part?.id),
    chapterId: chapter.id,
    exerciseId: exercise.id,
    questionId: question.id,
    ...(part ? { partId: part.id } : {}),
    label: part ? `${question.number} ${part.label}` : question.number,
    prompt,
    classLevel,
  };
}

export function collectUnsolvedReaderTargets(
  chapters: ReaderChapter[],
  classLevel: number,
): ReaderSolveTarget[] {
  const targets: ReaderSolveTarget[] = [];
  for (const ch of chapters) {
    for (const ex of ch.exercises || []) {
      for (const q of ex.questions || []) {
        if (Array.isArray(q.parts) && q.parts.length > 0) {
          for (const part of q.parts) {
            if (Array.isArray(part.steps) && part.steps.length > 0) continue;
            const t = buildSingleReaderSolveTarget(ch, ex, q, classLevel, part);
            if (t) targets.push(t);
          }
        } else {
          if (Array.isArray(q.steps) && q.steps.length > 0) continue;
          const t = buildSingleReaderSolveTarget(ch, ex, q, classLevel);
          if (t) targets.push(t);
        }
      }
    }
  }
  return targets;
}

function normalizeSteps(raw: unknown, fallbackAnswer: string): SolutionStep[] {
  if (Array.isArray(raw)) {
    const cleaned = raw
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const st = item as Partial<SolutionStep>;
        const lhs = typeof st.lhs === 'string' ? st.lhs.trim() : '';
        const op = typeof st.op === 'string' ? st.op.trim() : '';
        const rhs = typeof st.rhs === 'string' ? st.rhs.trim() : '';
        const note = typeof st.note === 'string' ? st.note.trim() : '';
        const noteUr = typeof st.noteUr === 'string' ? st.noteUr.trim() : '';
        if (!lhs && !op && !rhs && !note && !noteUr) return null;
        return { lhs, op, rhs, note, ...(noteUr ? { noteUr } : {}) };
      })
      .filter((s): s is SolutionStep => s !== null);
    if (cleaned.length > 0) return cleaned;
  }
  if (fallbackAnswer.trim()) {
    return [
      {
        lhs: 'Answer',
        op: '=',
        rhs: fallbackAnswer.trim(),
        note: 'Final answer',
        noteUr: 'حتمی جواب',
      },
    ];
  }
  return [];
}

function toTargetUpdate(
  target: ReaderSolveTarget,
  sol: Partial<MathSolution>,
): ReaderSolveTargetUpdate | null {
  const answer = typeof sol.answer === 'string' ? sol.answer.trim() : '';
  const steps = normalizeSteps(sol.steps, answer);
  if (steps.length === 0) return null;
  return {
    chapterId: target.chapterId,
    exerciseId: target.exerciseId,
    questionId: target.questionId,
    ...(target.partId ? { partId: target.partId } : {}),
    steps,
    answer,
  };
}

function toCachedMathSolution(
  target: ReaderSolveTarget,
  update: ReaderSolveTargetUpdate,
): MathSolution {
  return {
    questionNumber: target.label,
    topic: `Class ${target.classLevel} Mathematics`,
    question: target.prompt,
    steps: update.steps,
    answer: update.answer,
  };
}

async function fetchSolveBatch(
  batch: ReaderSolveTarget[],
): Promise<Array<Partial<MathSolution>>> {
  const numberedInput = batch
    .map((item, idx) => `Q${idx + 1}. ${item.prompt.replace(/\n+/g, ' ')}`)
    .join('\n');

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), SOLVE_BATCH_TIMEOUT_MS);

  try {
    const res = await fetch('/api/solve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        query: numberedInput,
        selectedClass: batch[0]?.classLevel,
        exerciseOnly: true,
        includeTheory: false,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      problems?: unknown[];
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error || `Server error (${res.status})`);
    }
    const rawProblems = Array.isArray(data.problems)
      ? (data.problems as Array<Partial<MathSolution>>)
      : [];
    return stripUnrequestedExerciseTheory(rawProblems, { forceExerciseStrict: true }).map((p) =>
      asksForExampleOrDefinition(String(p.question || ''))
        ? p
        : {
            ...p,
            kind: 'problem' as const,
            definition: undefined,
            definitionUr: undefined,
            explanation: undefined,
            explanationUr: undefined,
            keyFormula: undefined,
          },
    );
  } finally {
    window.clearTimeout(timer);
  }
}

export async function solveReaderTargets(
  targets: ReaderSolveTarget[],
  options?: {
    onProgress?: (done: number, total: number, statusText: string) => void;
    onBatchResolved?: (updates: ReaderSolveTargetUpdate[]) => void;
  },
): Promise<SolveReaderTargetsResult> {
  const total = targets.length;
  if (total === 0) {
    return { updates: [], solvedCount: 0, failedCount: 0 };
  }

  const allUpdates: ReaderSolveTargetUpdate[] = [];
  const unresolved: ReaderSolveTarget[] = [];
  let done = 0;

  // Phase 1: Instant local solver & offline cache
  const localUpdates: ReaderSolveTargetUpdate[] = [];
  for (const target of targets) {
    if (!isTheoreticalExerciseQuestion(target.prompt)) {
      const local = solveSingleMathLocally(target.prompt);
      if (local) {
        const bilingualLocal = ensureBilingualSolution(local);
        const update = toTargetUpdate(target, bilingualLocal);
        if (update) {
          localUpdates.push(update);
          allUpdates.push(update);
          saveCachedSolution(target.prompt, [toCachedMathSolution(target, update)], undefined, undefined, target.classLevel);
          done++;
          continue;
        }
      }
    }
    const cached = lookupCachedSolution(target.prompt, undefined, undefined, target.classLevel)?.[0];
    if (cached) {
      const update = toTargetUpdate(target, cached);
      if (update) {
        localUpdates.push(update);
        allUpdates.push(update);
        done++;
        continue;
      }
    }
    unresolved.push(target);
  }

  if (localUpdates.length > 0) {
    options?.onBatchResolved?.(localUpdates);
  }
  options?.onProgress?.(
    done,
    total,
    unresolved.length > 0
      ? `Solved ${done} of ${total} locally… preparing remaining ${unresolved.length}`
      : `Solved all ${done} items step-by-step`,
  );

  if (unresolved.length === 0) {
    return { updates: allUpdates, solvedCount: allUpdates.length, failedCount: 0 };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      updates: allUpdates,
      solvedCount: allUpdates.length,
      failedCount: unresolved.length,
      error: `Offline: solved ${allUpdates.length} locally. Connect to the internet to solve the remaining ${unresolved.length}.`,
    };
  }

  // Phase 2: Smaller high-accuracy /api/solve batches (4 items) with single-item retry on any miss
  let failedCount = 0;
  let lastError: string | undefined;
  const totalBatches = Math.ceil(unresolved.length / SOLVE_BATCH_SIZE);

  for (let b = 0; b < unresolved.length; b += SOLVE_BATCH_SIZE) {
    const batch = unresolved.slice(b, b + SOLVE_BATCH_SIZE);
    const batchIndex = Math.floor(b / SOLVE_BATCH_SIZE) + 1;
    options?.onProgress?.(
      done,
      total,
      `Solving batch ${batchIndex}/${totalBatches} (${done} of ${total} done)…`,
    );

    const retryQueue: ReaderSolveTarget[] = [];
    try {
      const problems = await fetchSolveBatch(batch);
      const batchUpdates: ReaderSolveTargetUpdate[] = [];
      const exactCountMatch = problems.length === batch.length;

      for (let i = 0; i < batch.length; i++) {
        const target = batch[i];
        const expectedPrefix = new RegExp(`^\\s*(?:q(?:uestion)?\\s*)?${i + 1}(?:[.)\\s]|$)`, 'i');
        const matched =
          problems.find(
            (p) => typeof p.questionNumber === 'string' && expectedPrefix.test(p.questionNumber.trim()),
          ) || (exactCountMatch ? problems[i] : undefined);

        if (!matched) {
          retryQueue.push(target);
          continue;
        }
        const update = toTargetUpdate(target, matched);
        if (!update) {
          retryQueue.push(target);
          continue;
        }
        batchUpdates.push(update);
        allUpdates.push(update);
        saveCachedSolution(target.prompt, [toCachedMathSolution(target, update)], undefined, undefined, target.classLevel);
        done++;
      }

      if (batchUpdates.length > 0) {
        options?.onBatchResolved?.(batchUpdates);
      }
      options?.onProgress?.(done, total, `Solved ${done} of ${total} items…`);
    } catch (err) {
      if (isNetworkOfflineError(err)) {
        failedCount += batch.length;
        lastError = `Connection lost while solving batch ${batchIndex}/${totalBatches}. Progress was saved.`;
        break;
      }
      lastError =
        err instanceof Error && err.name === 'AbortError'
          ? `Batch ${batchIndex}/${totalBatches} timed out. Retrying individually…`
          : err instanceof Error
            ? err.message
            : `Could not solve batch ${batchIndex}/${totalBatches}.`;
      retryQueue.push(...batch);
    }

    // Retry any missed, mismatched, or timed-out item individually for maximum question/answer accuracy
    for (const singleTarget of retryQueue) {
      options?.onProgress?.(
        done,
        total,
        `Re-checking ${singleTarget.label} for exact accuracy (${done} of ${total} done)…`,
      );
      try {
        const singleProblems = await fetchSolveBatch([singleTarget]);
        const matched = singleProblems[0];
        const update = matched ? toTargetUpdate(singleTarget, matched) : null;
        if (update) {
          allUpdates.push(update);
          saveCachedSolution(
            singleTarget.prompt,
            [toCachedMathSolution(singleTarget, update)],
            undefined,
            undefined,
            singleTarget.classLevel,
          );
          done++;
          options?.onBatchResolved?.([update]);
          options?.onProgress?.(done, total, `Solved ${done} of ${total} items…`);
        } else {
          failedCount++;
        }
      } catch (retryErr) {
        failedCount++;
        if (isNetworkOfflineError(retryErr)) {
          lastError = 'Connection lost while retrying remaining items. Earlier solved items were saved.';
          break;
        }
        lastError = retryErr instanceof Error ? retryErr.message : lastError;
      }
    }
  }

  return {
    updates: allUpdates,
    solvedCount: allUpdates.length,
    failedCount,
    ...(lastError ? { error: lastError } : {}),
  };
}
