import {
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  EyeOff,
  Loader2,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { MathText } from './MathText';
import {
  groupByExercise,
  groupByQuestionParent,
  hasExerciseGroups,
  stripLeadingQuestionPartPrefix,
} from '../utils/exerciseHelpers';
import { resolveDisplayedTopicLabel } from '../utils/curriculumFilters';
import type { QuestionListFilter, QuestionListItem } from '../utils/mathEngine';

interface BoardQuestionSidebarProps {
  sourceLabel?: string | null;
  total: number;
  solvedCount: number;
  unsolvedCount: number;
  items: QuestionListItem[];
  filter: QuestionListFilter;
  activeProblemIndex: number;
  showAllQuestions: boolean;
  solvingIdx: number | null;
  solvingProgress?: { done: number; total: number } | null;
  copiedList: boolean;
  isFullscreen?: boolean;
  selectedClass?: number;
  onChangeFilter: (filter: QuestionListFilter) => void;
  onSelectQuestion: (idx: number) => void;
  onSolveQuestion: (idx: number) => void;
  onSolveGroup?: (indices: number[]) => void;
  onUnsolveQuestion: (idx: number) => void;
  onDeleteQuestion?: (idx: number) => void;
  onSolveAll: () => void;
  onUnsolveAll: () => void;
  onCopyList: () => void;
  onRemoveList: () => void;
  onClose: () => void;
}

export function BoardQuestionSidebar({
  sourceLabel,
  total,
  solvedCount,
  unsolvedCount,
  items,
  filter,
  activeProblemIndex,
  showAllQuestions,
  solvingIdx,
  solvingProgress = null,
  copiedList,
  isFullscreen = false,
  selectedClass,
  onChangeFilter,
  onSelectQuestion,
  onSolveQuestion,
  onSolveGroup,
  onUnsolveQuestion,
  onDeleteQuestion,
  onSolveAll,
  onUnsolveAll,
  onCopyList,
  onRemoveList,
  onClose,
}: BoardQuestionSidebarProps) {
  return (
    <aside
      data-testid="board-left-question-list"
      aria-label="Question list"
      className={`no-print bg-white rounded-xl border border-slate-200 flex flex-col overflow-hidden min-w-0 ${
        isFullscreen ? 'lg:max-h-[calc(100vh-110px)]' : 'lg:max-h-[calc(100vh-120px)]'
      }`}
    >
      {/* Header */}
      <div className="px-3.5 py-3 border-b border-slate-200 bg-slate-50 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-900">
            Question List
          </h2>
          {sourceLabel && (
            <p className="text-[11px] font-medium text-slate-600 truncate mt-0.5">
              {sourceLabel}
            </p>
          )}
          <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
            {total} total · <span className="text-amber-700 font-semibold">{unsolvedCount} unsolved</span> ·{' '}
            <span className="text-emerald-700 font-semibold">{solvedCount} solved</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Hide question list"
          className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter left-side question list"
        className="px-3 py-2 border-b border-slate-200 flex items-center gap-1.5"
      >
        {(
          [
            { id: 'all', label: `All (${total})` },
            { id: 'unsolved', label: `Unsolved (${unsolvedCount})` },
            { id: 'solved', label: `Solved (${solvedCount})` },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeFilter(tab.id)}
              className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                active
                  ? tab.id === 'unsolved'
                    ? 'bg-amber-600 text-white border-amber-600'
                    : tab.id === 'solved'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Scrollable Items */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[360px] lg:max-h-none">
        {items.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-slate-500 font-medium">
            {filter === 'unsolved'
              ? 'No unsolved questions left. Click Unsolve on any question to practice.'
              : filter === 'solved'
                ? 'No solved questions yet. Click Solve on any item below.'
                : 'No questions on the board yet.'}
          </div>
        ) : (
          (() => {
            const groupedMode = hasExerciseGroups(items.map((it) => it.problem));
            const renderRow = (
              { index, problem: prob, solved }: QuestionListItem,
              displayLabel: string,
              isNestedPart = false,
            ) => {
              const isActive = !showAllQuestions && index === activeProblemIndex;
              const label = displayLabel;
              return (
                <div
                  key={`side-q-${index}`}
                  data-testid={`sidebar-q-${index}`}
                  className={`${isNestedPart ? 'p-2 pl-2.5' : 'p-2.5'} transition-colors space-y-1.5 ${
                    isActive
                      ? 'bg-blue-50/80 border-l-4 border-l-blue-700'
                      : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                  }`}
                >
                <button
                  type="button"
                  onClick={() => onSelectQuestion(index)}
                  className="w-full text-left space-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold text-white whitespace-nowrap ${
                        prob.kind === 'topic'
                          ? 'bg-indigo-700'
                          : solved
                            ? 'bg-blue-700'
                            : 'bg-amber-600'
                      }`}
                    >
                      {prob.kind === 'topic' ? `Def · ${label}` : label}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                        solved ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {solved ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          <span>Solved</span>
                        </>
                      ) : (
                        <>
                          <Circle className="w-2.5 h-2.5 fill-amber-400 text-amber-600" aria-hidden="true" />
                          <span>Unsolved</span>
                        </>
                      )}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-slate-800 leading-relaxed py-0.5 break-words">
                    <MathText
                      text={
                        prob.kind === 'topic'
                          ? prob.question
                          : stripLeadingQuestionPartPrefix(prob.questionNumber, prob.question, index)
                      }
                    />
                  </div>
                  {solved && prob.answer && (
                    <div
                      data-testid={`sidebar-answer-${index}`}
                      className="text-[11px] font-semibold text-emerald-800 leading-relaxed pt-0.5 flex items-baseline gap-1 flex-wrap"
                    >
                      <span className="text-emerald-700 font-bold">Ans:</span>
                      <MathText text={prob.answer} />
                    </div>
                  )}
                </button>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[10px] text-slate-500 truncate">
                    {resolveDisplayedTopicLabel(prob.topic, selectedClass)}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {solved ? (
                      <button
                        type="button"
                        onClick={() => onUnsolveQuestion(index)}
                        className="px-2 py-0.5 rounded border border-amber-300 bg-white hover:bg-amber-50 text-amber-800 text-[10px] font-semibold whitespace-nowrap shrink-0"
                      >
                        Unsolve
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={solvingIdx === index}
                        onClick={() => onSolveQuestion(index)}
                        className="px-2 py-0.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-semibold inline-flex items-center gap-1 disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        {solvingIdx === index ? (
                          <Loader2 className="w-2.5 h-2.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Zap className="w-2.5 h-2.5" aria-hidden="true" />
                        )}
                        <span>Solve</span>
                      </button>
                    )}
                    {onDeleteQuestion && (
                      <button
                        type="button"
                        data-testid={`delete-sidebar-q-${index}`}
                        onClick={() => onDeleteQuestion(index)}
                        aria-label={`Delete ${label}`}
                        title={`Delete ${label}`}
                        className="p-1 rounded border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 transition-colors shrink-0"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              );
            };

            const renderParentGroups = (entries: QuestionListItem[], scopeKey: string) => {
              const pGroups = groupByQuestionParent(
                entries,
                (entry) => entry.problem.questionNumber,
                (entry) => entry.index,
              );
              return pGroups.map((pg) => {
                if (!pg.hasParts) {
                  const only = pg.entries[0];
                  return renderRow(only.item, only.parsed.displayLabel, false);
                }
                const groupIndices = pg.entries.map((e) => e.item.index);
                const groupSolved = pg.entries.filter((e) => e.item.solved).length;
                const allGroupSolved = groupSolved === pg.entries.length;
                return (
                  <div
                    key={`${scopeKey}-${pg.key}`}
                    data-testid={`sidebar-parent-group-${pg.parentLabel}`}
                    className="bg-slate-50/40"
                  >
                    <div className="px-2.5 py-1.5 bg-slate-100/90 border-y border-slate-200/80 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const jumpIdx =
                            pg.entries.find((e) => !e.item.solved)?.item.index ??
                            groupIndices[0];
                          onSelectQuestion(jumpIdx);
                        }}
                        title={`Show ${pg.parentLabel} on board`}
                        className="flex items-center gap-1.5 min-w-0 flex-1 text-left hover:opacity-85 transition-opacity"
                      >
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-white text-[10px] font-bold shrink-0">
                          {pg.parentLabel}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-600 tabular-nums truncate">
                          {pg.entries.length} parts · {groupSolved}/{pg.entries.length} solved
                        </span>
                      </button>
                      {onSolveGroup && !allGroupSolved && (
                        <button
                          type="button"
                          disabled={solvingIdx !== null || solvingProgress !== null}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSolveGroup(groupIndices);
                          }}
                          className="px-2 py-0.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-bold inline-flex items-center gap-1 disabled:opacity-45 whitespace-nowrap shrink-0"
                        >
                          <Zap className="w-2.5 h-2.5" aria-hidden="true" />
                          <span>Solve {pg.parentLabel}</span>
                        </button>
                      )}
                    </div>
                    <div className="ml-2.5 border-l-2 border-blue-200 divide-y divide-slate-100 bg-white">
                      {pg.entries.map((e) =>
                        renderRow(e.item, e.parsed.displayLabel, true),
                      )}
                    </div>
                  </div>
                );
              });
            };

            if (!groupedMode) {
              return renderParentGroups(items, 'all');
            }
            const groups = groupByExercise(items, (entry) => entry.problem.exercise);
            return groups.map((group) => (
              <div key={group.key} className="divide-y divide-slate-100">
                {group.exercise && (
                  <div
                    data-testid="sidebar-exercise-header"
                    className="px-3 py-1.5 bg-blue-50 border-y border-blue-100 flex items-center justify-between gap-2 text-[11px] font-bold text-[#185abd] sticky top-0 z-10"
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <BookOpen className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{group.exercise}</span>
                    </span>
                    <span className="text-[10px] font-semibold text-blue-700/80 tabular-nums shrink-0">
                      {groupByQuestionParent(
                        group.entries,
                        (e) => e.problem.questionNumber,
                        (e) => e.index,
                      ).length}{' '}
                      Q
                    </span>
                  </div>
                )}
                {renderParentGroups(group.entries, group.key)}
              </div>
            ));
          })()
        )}
      </div>

      {/* Footer Actions */}
      <div className="p-2.5 border-t border-slate-200 bg-slate-50 space-y-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onSolveAll}
            disabled={total === 0 || (unsolvedCount === 0 && showAllQuestions) || solvingIdx !== null || solvingProgress !== null}
            className="flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40 whitespace-nowrap"
          >
            {solvingProgress ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                <span>
                  Solving {solvingProgress.done}/{solvingProgress.total}...
                </span>
              </>
            ) : (
              <>
                <Zap className="w-3 h-3" aria-hidden="true" />
                <span>Solve All Qs</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onUnsolveAll}
            disabled={solvedCount === 0}
            className="flex-1 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40 whitespace-nowrap"
          >
            <EyeOff className="w-3 h-3" aria-hidden="true" />
            <span>Unsolve All</span>
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCopyList}
            aria-label="Copy question list"
            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap"
          >
            {copiedList ? (
              <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
            ) : (
              <Copy className="w-3 h-3" aria-hidden="true" />
            )}
            <span>{copiedList ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            data-testid="remove-list-btn"
            onClick={onRemoveList}
            disabled={total === 0}
            aria-label="Remove all questions from list"
            className="flex-1 px-2.5 py-1.5 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-[11px] font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40 whitespace-nowrap transition-colors"
          >
            <Trash2 className="w-3 h-3" aria-hidden="true" />
            <span>Remove List</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
