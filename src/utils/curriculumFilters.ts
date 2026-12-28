import type { MathSolution, MathTopic } from '../types/math';

/**
 * Parses a grade band string like "Class 1–3", "Class 5-7", or "Class 11"
 * into the sorted list of integer class numbers it covers.
 */
export function parseGradeBand(gradeBand: string): number[] {
  const rangeMatch = gradeBand.match(/(\d+)\s*[–—-]\s*(\d+)/);
  if (rangeMatch) {
    const start = Number(rangeMatch[1]);
    const end = Number(rangeMatch[2]);
    if (Number.isFinite(start) && Number.isFinite(end) && end >= start) {
      const result: number[] = [];
      for (let g = Math.max(1, start); g <= Math.min(12, end); g++) {
        result.push(g);
      }
      return result;
    }
  }
  const singleMatch = gradeBand.match(/(\d+)/);
  if (singleMatch) {
    const g = Number(singleMatch[1]);
    if (Number.isFinite(g) && g >= 1 && g <= 12) return [g];
  }
  return [];
}

export function topicMatchesClass(topic: MathTopic, classLevel: number | 'All'): boolean {
  if (classLevel === 'All') return true;
  return parseGradeBand(topic.gradeBand).includes(classLevel);
}

export function getTopicStartClass(topic: MathTopic): number {
  const grades = parseGradeBand(topic.gradeBand);
  return grades.length > 0 ? grades[0] : 99;
}

export type TopicSortMode = 'class' | 'az';

export function sortTopics(topics: MathTopic[], mode: TopicSortMode): MathTopic[] {
  const copy = [...topics];
  if (mode === 'az') {
    return copy.sort((a, b) => a.title.localeCompare(b.title));
  }
  return copy.sort((a, b) => {
    const diff = getTopicStartClass(a) - getTopicStartClass(b);
    if (diff !== 0) return diff;
    return a.title.localeCompare(b.title);
  });
}

export const ALL_CLASS_LEVELS: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function formatSelectedClassLabel(selectedClass?: number): string {
  return typeof selectedClass === 'number' &&
    Number.isFinite(selectedClass) &&
    selectedClass >= 1 &&
    selectedClass <= 12
    ? `Class ${Math.floor(selectedClass)}`
    : '';
}

export function resolveDisplayedTopicLabel(
  topic: string | undefined,
  selectedClass?: number,
): string {
  const trimmed = (topic || '').trim();
  const classLabel = formatSelectedClassLabel(selectedClass);
  if (/^Class\s+6\s+Practice$/i.test(trimmed)) {
    return classLabel || 'Question';
  }
  return trimmed || classLabel || 'Question';
}

/**
 * Collects curriculum practice problems for a specific Class (1–12) as numbered
 * MathSolution items with solutions intact so the board can display them initially
 * unsolved on the right-side list and reveal steps instantly on Solve.
 */
export function buildClassUnsolvedQuestions(
  topics: MathTopic[],
  classLevel: number,
): MathSolution[] {
  const matching = sortTopics(
    topics.filter((t) => topicMatchesClass(t, classLevel)),
    'class',
  );
  const list: MathSolution[] = [];
  for (const topic of matching) {
    for (const prob of topic.practiceProblems) {
      list.push({
        ...prob.solution,
        questionNumber: `Q${list.length + 1}`,
        topic: `${topic.title} (Class ${classLevel})`,
      });
    }
  }
  return list;
}
