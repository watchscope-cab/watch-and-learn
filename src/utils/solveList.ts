import type { MathSolution } from '../types/math';
import { parseUnsolvedQuestionList } from './mathEngine.ts';
import { solveSingleMathLocally } from './localMathSolver.ts';
import { hasExerciseContent, isTheoreticalExerciseQuestion } from './exerciseHelpers.ts';

export interface PartitionedSolveList {
  items: MathSolution[];
  unresolvedIndices: number[];
  solvedCount: number;
}

/**
 * Parses a block of unsolved questions (one per line, numbered, sub-parts, bullets,
 * or semicolon-separated) and solves every supported question immediately offline.
 * Any question that requires AI reasoning stays in place with empty steps/answer
 * and its index is returned in `unresolvedIndices`.
 */
export function partitionLocalSolveList(
  rawText: string,
  topicLabel?: string,
): PartitionedSolveList {
  const parsed = parseUnsolvedQuestionList(rawText, topicLabel);
  const exerciseMode = hasExerciseContent(rawText);
  const items: MathSolution[] = [];
  const unresolvedIndices: number[] = [];
  let solvedCount = 0;

  parsed.forEach((entry, idx) => {
    const sourceText =
      entry.kind === 'topic' && entry.definition?.trim()
        ? entry.definition.trim()
        : entry.question;
    if (
      exerciseMode &&
      entry.kind !== 'topic' &&
      isTheoreticalExerciseQuestion(sourceText)
    ) {
      items.push(entry);
      unresolvedIndices.push(idx);
      return;
    }
    const solved = solveSingleMathLocally(sourceText);
    if (solved && solved.answer?.trim() && Array.isArray(solved.steps) && solved.steps.length > 0) {
      const hasMergedExample =
        entry.kind === 'topic' &&
        /^Example:\s+/i.test(entry.question) &&
        entry.question !== entry.definition;
      const mergedExampleText = hasMergedExample
        ? entry.question.replace(/^Example:\s+/i, '').trim()
        : '';
      items.push({
        ...solved,
        ...(entry.exercise ? { exercise: entry.exercise } : {}),
        questionNumber: entry.questionNumber || solved.questionNumber || `Q${idx + 1}`,
        ...(hasMergedExample
          ? {
              question: `Example: ${mergedExampleText}`,
              steps: [
                {
                  lhs: 'Example',
                  op: '→',
                  rhs: mergedExampleText,
                  note: 'Easy example from your file',
                },
                ...solved.steps,
              ],
            }
          : {}),
      });
      solvedCount++;
    } else {
      items.push(entry);
      unresolvedIndices.push(idx);
    }
  });

  return { items, unresolvedIndices, solvedCount };
}

/**
 * Merges solutions returned by the server back into their exact original positions
 * inside a parsed list while preserving original question numbers.
 */
export function mergeSolvedOverrides(
  baseItems: MathSolution[],
  unresolvedIndices: number[],
  apiSolved: MathSolution[],
): { merged: MathSolution[]; newlySolvedCount: number; stillUnsolvedCount: number } {
  const merged = baseItems.map((item) => ({ ...item }));
  let newlySolvedCount = 0;

  unresolvedIndices.forEach((targetIdx, pos) => {
    const candidate = apiSolved[pos];
    if (
      candidate &&
      candidate.answer?.trim() &&
      Array.isArray(candidate.steps) &&
      candidate.steps.length > 0
    ) {
      const original = baseItems[targetIdx];
      merged[targetIdx] = {
        ...candidate,
        ...(original?.exercise || candidate.exercise
          ? { exercise: original?.exercise || candidate.exercise }
          : {}),
        questionNumber: original?.questionNumber || candidate.questionNumber || `Q${targetIdx + 1}`,
      };
      newlySolvedCount++;
    }
  });

  const stillUnsolvedCount = merged.filter(
    (p) => !p.answer?.trim() || !Array.isArray(p.steps) || p.steps.length === 0,
  ).length;

  return { merged, newlySolvedCount, stillUnsolvedCount };
}
