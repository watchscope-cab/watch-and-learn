import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Play,
  Sparkles,
  Loader2,
  ListChecks,
} from 'lucide-react';
import type {
  MathSolution,
  MathTopic,
  PracticeAttemptState,
  PracticeProblem,
} from '../types/math';
import { checkPracticeAnswer, computeTopicProgress } from '../utils/mathEngine';
import { generateLocalPracticeSet } from '../utils/localPracticeGenerator';
import { GeometryFigure } from './GeometryFigure';
import { MathText } from './MathText';
import { inferGeometryDiagram } from '../utils/geometryMatcher';
import { ALL_CLASS_LEVELS, sortTopics, topicMatchesClass } from '../utils/curriculumFilters';

interface PracticePanelProps {
  topics: MathTopic[];
  selectedTopicId: string;
  customProblemsByTopic: Record<string, PracticeProblem[]>;
  completedProblemIds: string[];
  onSelectTopic: (topicId: string) => void;
  onMarkProblemCompleted: (problemId: string) => void;
  onResetTopicProgress: (problemIds: string[]) => void;
  onLoadSolution: (solution: MathSolution) => void;
  onLoadSolutions?: (solutions: MathSolution[], startIndex?: number, sourceLabel?: string) => void;
  onAddCustomProblems: (topicId: string, newProblems: PracticeProblem[]) => void;
  userSelectedClass?: number;
}

export function PracticePanel({
  topics,
  selectedTopicId,
  customProblemsByTopic,
  completedProblemIds,
  onSelectTopic,
  onMarkProblemCompleted,
  onResetTopicProgress,
  onLoadSolution,
  onLoadSolutions,
  onAddCustomProblems,
  userSelectedClass = 0,
}: PracticePanelProps) {
  const [selectedClass, setSelectedClass] = useState<'All' | number>(() =>
    userSelectedClass >= 1 && userSelectedClass <= 12 ? userSelectedClass : 'All',
  );
  useEffect(() => {
    if (userSelectedClass >= 1 && userSelectedClass <= 12) {
      setSelectedClass(userSelectedClass);
    }
  }, [userSelectedClass]);
  const filteredTopics = sortTopics(
    topics.filter((t) => topicMatchesClass(t, selectedClass)),
    'class',
  );
  const activeTopic =
    filteredTopics.find((t) => t.id === selectedTopicId) || filteredTopics[0] || topics[0];
  const allProblems = [
    ...activeTopic.practiceProblems,
    ...(customProblemsByTopic[activeTopic.id] || []),
  ];

  const [attempts, setAttempts] = useState<Record<string, PracticeAttemptState>>({});
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const progress = computeTopicProgress(allProblems, completedProblemIds);
  const completedSet = new Set(completedProblemIds);

  const getAttempt = (id: string): PracticeAttemptState =>
    attempts[id] || { input: '', status: 'idle', hintOpen: false };

  const handleCheck = (problem: PracticeProblem) => {
    const current = getAttempt(problem.id);
    if (!current.input.trim()) {
      setAttempts((prev) => ({
        ...prev,
        [problem.id]: { ...current, status: 'incorrect' },
      }));
      return;
    }

    const isCorrect = checkPracticeAnswer(current.input, problem.acceptedAnswers);
    setAttempts((prev) => ({
      ...prev,
      [problem.id]: {
        ...current,
        status: isCorrect ? 'correct' : 'incorrect',
      },
    }));

    if (isCorrect) {
      onMarkProblemCompleted(problem.id);
    }
  };

  const handleGenerateMore = async () => {
    setGenerating(true);
    setGenError(null);
    try {
      const localProblems = generateLocalPracticeSet(activeTopic.id, activeTopic.title);
      onAddCustomProblems(activeTopic.id, localProblems);
    } catch (err) {
      setGenError(
        err instanceof Error ? err.message : 'Unable to create practice problems.',
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Topic Selector & Progress Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="practice-topic-select" className="text-sm font-semibold text-slate-900">
            Practice Topic
          </label>
          <span className="text-xs font-semibold text-slate-600 tabular-nums">
            {progress.completed} / {progress.total} mastered ({progress.percent}%)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-2">
          <select
            aria-label="Filter practice topics by class"
            value={selectedClass}
            onChange={(e) => {
              const v = e.target.value;
              const nextClass = v === 'All' ? 'All' : Number(v);
              setSelectedClass(nextClass);
              const nextList = sortTopics(
                topics.filter((t) => topicMatchesClass(t, nextClass)),
                'class',
              );
              if (nextList.length > 0 && !nextList.some((t) => t.id === activeTopic.id)) {
                setGenError(null);
                setConfirmReset(false);
                onSelectTopic(nextList[0].id);
              }
            }}
            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">All Classes</option>
            {ALL_CLASS_LEVELS.map((cls) => (
              <option key={cls} value={cls}>
                Class {cls}
              </option>
            ))}
          </select>

          <select
            id="practice-topic-select"
            value={activeTopic.id}
            onChange={(e) => {
              setGenError(null);
              setConfirmReset(false);
              onSelectTopic(e.target.value);
            }}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {(filteredTopics.some((t) => t.id === activeTopic.id)
              ? filteredTopics
              : [activeTopic, ...filteredTopics]
            ).map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} ({t.gradeBand})
              </option>
            ))}
          </select>
        </div>

        {/* Clean Progress Bar */}
        <div
          className="w-full h-2 rounded-full bg-slate-100 overflow-hidden"
          role="progressbar"
          aria-valuenow={progress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Topic practice mastery"
        >
          <div
            className="h-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${progress.percent}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-start gap-3 pt-0.5">
          {onLoadSolutions && allProblems.length > 1 ? (
            <button
              type="button"
              onClick={() =>
                onLoadSolutions(
                  allProblems.map((p, idx) => ({
                    ...p.solution,
                    questionNumber: `Problem ${idx + 1}`,
                  })),
                  0,
                  `${activeTopic.title} Practice`,
                )
              }
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1.5 py-0.5"
            >
              <ListChecks className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Show All on Board ({allProblems.length})</span>
            </button>
          ) : (
            <span />
          )}

          {progress.completed > 0 && (
            <div className="flex items-center justify-start gap-2">
              {confirmReset ? (
                <>
                  <span className="text-[11px] text-slate-600">Reset topic progress?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetTopicProgress(allProblems.map((p) => p.id));
                      setAttempts((prev) => {
                        const next = { ...prev };
                        for (const p of allProblems) delete next[p.id];
                        return next;
                      });
                      setConfirmReset(false);
                    }}
                    className="text-[11px] font-semibold text-rose-700 hover:underline"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-rose-700"
                >
                  Reset Topic Progress
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Practice Problem Cards */}
      <div className="space-y-3">
        {allProblems.map((problem, index) => {
          const attempt = getAttempt(problem.id);
          const alreadySolved = completedSet.has(problem.id);
          const isCorrect = attempt.status === 'correct';
          const isIncorrect = attempt.status === 'incorrect';

          return (
            <div
              key={problem.id}
              className="bg-white rounded-xl border border-slate-200 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex items-center gap-1.5 font-medium">
                  <span className="tabular-nums">Problem {index + 1}</span>
                  <span aria-hidden="true">·</span>
                  <span>{problem.difficulty}</span>
                </div>
                {alreadySolved && (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Completed</span>
                  </span>
                )}
              </div>

              <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                <MathText text={problem.prompt} />
              </p>

              {(() => {
                const fig = inferGeometryDiagram({
                  topic: problem.solution.topic,
                  question: `${problem.prompt} ${problem.solution.question}`,
                  diagram: problem.solution.diagram,
                });
                return fig ? (
                  <div
                    data-testid="practice-geometry-figure"
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 flex justify-center"
                  >
                    <GeometryFigure spec={fig} theme="whiteboard" />
                  </div>
                ) : null;
              })()}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleCheck(problem);
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <label htmlFor={`ans-${problem.id}`} className="sr-only">
                  Your answer for Problem {index + 1}
                </label>
                <input
                  id={`ans-${problem.id}`}
                  type="text"
                  value={attempt.input}
                  onChange={(e) =>
                    setAttempts((prev) => ({
                      ...prev,
                      [problem.id]: {
                        ...attempt,
                        input: e.target.value,
                        status: 'idle',
                      },
                    }))
                  }
                  placeholder={problem.placeholder}
                  className="flex-1 min-w-0 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-math text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  Check Answer
                </button>
              </form>

              {/* Explicit Feedback (Icon + Text, never hue alone) */}
              {isCorrect && (
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Correct! Answer: <MathText text={problem.solution.answer} />
                  </span>
                </div>
              )}

              {isIncorrect && (
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {attempt.input.trim()
                      ? 'Not quite — check the hint or view the step-by-step board solution.'
                      : 'Please enter an answer before checking.'}
                  </span>
                </div>
              )}

              {/* Hint Box */}
              {attempt.hintOpen && (
                <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 leading-relaxed">
                  <span className="font-semibold text-slate-900">Hint: </span>
                  <MathText text={problem.hint} />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-start gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setAttempts((prev) => ({
                      ...prev,
                      [problem.id]: { ...attempt, hintOpen: !attempt.hintOpen },
                    }))
                  }
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 py-1"
                >
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{attempt.hintOpen ? 'Hide Hint' : 'Show Hint'}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onLoadSolution({
                      ...problem.solution,
                      questionNumber:
                        problem.solution.questionNumber || `Problem ${index + 1}`,
                    })
                  }
                  className="text-xs font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1.5 py-1"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Solve on Board</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Generate Fresh Practice Problems */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5">
        <button
          type="button"
          onClick={handleGenerateMore}
          disabled={generating}
          className="w-full px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
        >
          {generating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Creating New Practice Set...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Generate 3 More Practice Problems</span>
            </>
          )}
        </button>
        {genError && (
          <p className="text-xs text-rose-700 font-medium" role="alert">
            {genError}
          </p>
        )}
      </div>
    </div>
  );
}
