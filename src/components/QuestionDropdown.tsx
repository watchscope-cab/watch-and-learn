import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  List,
  BookOpen,
  Zap,
} from 'lucide-react';
import { MathText } from './MathText';
import {
  groupByExercise,
  groupByQuestionParent,
  hasExerciseGroups,
  parseQuestionPartLabel,
} from '../utils/exerciseHelpers';
import type { MathSolution } from '../types/math';

interface QuestionDropdownProps {
  problems: MathSolution[];
  activeProblemIndex: number;
  showAllQuestions: boolean;
  unsolvedIndices: Set<number>;
  solvedCount: number;
  unsolvedCount: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectQuestion: (idx: number) => void;
  onSelectAll: () => void;
  onSolveGroup?: (indices: number[]) => void;
  onSolveAll?: () => void;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

interface IndexedProblem {
  prob: MathSolution;
  idx: number;
}

/**
 * Interactive "Question List" button that opens a portal-mounted dropdown menu
 * (never clipped by board/scroll overflow) organized exercise-wise and question-wise:
 * Q1, Q2, ... with nested sub-parts like Q1(a), Q1(b), Q1(c) shown underneath.
 */
export function QuestionDropdown({
  problems,
  activeProblemIndex,
  showAllQuestions,
  unsolvedIndices,
  solvedCount,
  unsolvedCount,
  open,
  onOpenChange,
  onSelectQuestion,
  onSelectAll,
  onSolveGroup,
  onSolveAll,
}: QuestionDropdownProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const [collapsedParents, setCollapsedParents] = useState<Set<string>>(() => new Set());

  const total = problems.length;
  const groupedMode = hasExerciseGroups(problems);

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(368, Math.max(264, vw - 24));
    const left = Math.max(12, Math.min(rect.left, vw - width - 12));
    const spaceBelow = vh - rect.bottom - 16;
    const spaceAbove = rect.top - 16;
    const openUpward = spaceBelow < 240 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(200, Math.min(440, openUpward ? spaceAbove : spaceBelow));
    const estimatedHeight = Math.min(maxHeight, 320);
    const top = openUpward ? Math.max(12, rect.top - estimatedHeight - 6) : rect.bottom + 6;
    setCoords({ top, left, width, maxHeight });
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    updatePosition();
  }, [open, updatePosition, problems.length]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        buttonRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      onOpenChange(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
      }
    };

    const handleReposition = () => updatePosition();

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, onOpenChange, updatePosition]);

  const toggleParent = (collapseKey: string) => {
    setCollapsedParents((prev) => {
      const next = new Set(prev);
      if (next.has(collapseKey)) next.delete(collapseKey);
      else next.add(collapseKey);
      return next;
    });
  };

  const isItemSolved = (prob: MathSolution, idx: number) =>
    !unsolvedIndices.has(idx) &&
    Boolean(prob.answer?.trim() && Array.isArray(prob.steps) && prob.steps.length > 0);

  const activeParsed = problems[activeProblemIndex]
    ? parseQuestionPartLabel(problems[activeProblemIndex].questionNumber, activeProblemIndex)
    : null;

  const countLabel =
    total === 1
      ? activeParsed?.displayLabel || 'Q1'
      : showAllQuestions
        ? `All ${total}`
        : activeParsed?.displayLabel
          ? `${activeParsed.displayLabel} · ${activeProblemIndex + 1}/${total}`
          : `${activeProblemIndex + 1}/${total}`;

  const renderSingleItem = (
    prob: MathSolution,
    idx: number,
    displayLabel: string,
    isNestedPart = false,
  ) => {
    const isTopic = prob.kind === 'topic';
    const badgeLabel = isTopic ? (displayLabel.toLowerCase().startsWith('def') ? displayLabel : 'Def') : displayLabel;
    const isActive = !showAllQuestions && idx === activeProblemIndex;
    const isSolved = isItemSolved(prob, idx);

    // Trim repeated parent prompt prefix for nested part preview so the part expression stands out clearly
    const previewRaw = isTopic ? prob.topic || prob.question : prob.question;
    const previewText =
      isNestedPart && previewRaw.includes('\n')
        ? previewRaw.split('\n').slice(1).join(' ').trim() || previewRaw
        : previewRaw;

    return (
      <button
        key={`qdd-${idx}`}
        type="button"
        role="menuitem"
        data-testid={`question-dropdown-item-${idx}`}
        aria-current={isActive ? 'true' : undefined}
        onClick={() => {
          onSelectQuestion(idx);
          onOpenChange(false);
        }}
        className={`w-full ${isNestedPart ? 'pl-3 pr-3 py-1.5' : 'px-3 py-1.5'} text-left flex items-center gap-2 transition-colors ${
          isActive
            ? 'bg-blue-50 text-[#185abd]'
            : 'hover:bg-slate-50 text-slate-800'
        }`}
      >
        <span
          className={`px-1.5 py-0.5 rounded text-[11px] font-bold shrink-0 tabular-nums leading-none ${
            isActive
              ? 'bg-[#185abd] text-white'
              : isTopic
                ? 'bg-indigo-100 text-indigo-800'
                : isNestedPart
                  ? 'bg-blue-50 text-[#185abd] border border-blue-200/80'
                  : 'bg-slate-100 text-slate-700'
          }`}
        >
          {badgeLabel}
        </span>
        <span className="min-w-0 flex-1 text-xs leading-[1.85] py-0.5 font-medium text-slate-700 truncate">
          {isTopic ? previewText : <MathText text={previewText} />}
        </span>
        <span className="shrink-0" title={isTopic ? 'Definition & Example' : isSolved ? 'Solved' : 'Unsolved'}>
          {isSolved ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
          ) : (
            <Circle
              className="w-3 h-3 fill-amber-400 text-amber-600"
              aria-hidden="true"
            />
          )}
          <span className="sr-only">{isSolved ? 'Solved' : 'Unsolved'}</span>
        </span>
      </button>
    );
  };

  const renderParentGroupedList = (entries: IndexedProblem[], scopeKey: string) => {
    const parentGroups = groupByQuestionParent(
      entries,
      (entry) => entry.prob.questionNumber,
      (entry) => entry.idx,
    );

    return parentGroups.map((pg) => {
      if (!pg.hasParts) {
        const only = pg.entries[0];
        return renderSingleItem(only.item.prob, only.item.idx, only.parsed.displayLabel, false);
      }

      const collapseKey = `${scopeKey}::${pg.key}`;
      const isExpanded = !collapsedParents.has(collapseKey);
      const groupIndices = pg.entries.map((e) => e.item.idx);
      const groupSolvedCount = pg.entries.filter((e) =>
        isItemSolved(e.item.prob, e.item.idx),
      ).length;
      const groupAllSolved = groupSolvedCount === pg.entries.length;
      const hasActiveChild =
        !showAllQuestions && groupIndices.includes(activeProblemIndex);
      const firstJumpIdx =
        groupIndices.find((i) => !isItemSolved(problems[i], i)) ?? groupIndices[0];

      return (
        <div
          key={collapseKey}
          data-testid={`question-dropdown-group-${pg.parentLabel}`}
          className="divide-y divide-slate-100/80"
        >
          <div
            className={`px-2.5 py-1.5 flex items-center gap-1.5 transition-colors ${
              hasActiveChild ? 'bg-blue-50/70' : 'bg-slate-50/70 hover:bg-slate-100/70'
            }`}
          >
            <button
              type="button"
              onClick={() => toggleParent(collapseKey)}
              aria-expanded={isExpanded}
              aria-label={`${isExpanded ? 'Hide' : 'Show'} parts of ${pg.parentLabel}`}
              className="p-0.5 rounded hover:bg-slate-200/80 text-slate-600 shrink-0"
            >
              {isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onSelectQuestion(firstJumpIdx);
                onOpenChange(false);
              }}
              className="min-w-0 flex-1 flex items-center gap-2 text-left"
            >
              <span
                className={`px-1.5 py-0.5 rounded text-[11px] font-bold shrink-0 tabular-nums leading-none ${
                  hasActiveChild
                    ? 'bg-[#185abd] text-white'
                    : 'bg-slate-800 text-white'
                }`}
              >
                {pg.parentLabel}
              </span>
              <span className="text-[11px] font-semibold text-slate-600 tabular-nums truncate">
                {pg.entries.length} {pg.entries.length === 1 ? 'part' : 'parts'} ·{' '}
                <span className={groupAllSolved ? 'text-emerald-700' : 'text-amber-700'}>
                  {groupSolvedCount}/{pg.entries.length} solved
                </span>
              </span>
            </button>
            {onSolveGroup && !groupAllSolved && (
              <button
                type="button"
                data-testid={`dropdown-solve-group-${pg.parentLabel}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSolveGroup(groupIndices);
                  onOpenChange(false);
                }}
                title={`Solve all parts of ${pg.parentLabel}`}
                className="px-2 py-0.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
              >
                <Zap className="w-2.5 h-2.5" aria-hidden="true" />
                <span>Solve</span>
              </button>
            )}
            {groupAllSolved && (
              <CheckCircle2
                className="w-3.5 h-3.5 text-emerald-600 shrink-0 mr-0.5"
                aria-hidden="true"
              />
            )}
          </div>

          {isExpanded && (
            <div className="ml-5 border-l-2 border-blue-200/90 divide-y divide-slate-100 bg-white">
              {pg.entries.map((entry) =>
                renderSingleItem(
                  entry.item.prob,
                  entry.item.idx,
                  entry.parsed.displayLabel,
                  true,
                ),
              )}
            </div>
          )}
        </div>
      );
    });
  };

  const indexed: IndexedProblem[] = problems.map((prob, idx) => ({ prob, idx }));
  const groups = groupedMode ? groupByExercise(indexed, (entry) => entry.prob.exercise) : [];
  const parentQuestionTotal = groupedMode
    ? groups.reduce(
        (sum, group) =>
          sum +
          groupByQuestionParent(
            group.entries,
            (entry) => entry.prob.questionNumber,
            (entry) => entry.idx,
          ).length,
        0,
      )
    : groupByQuestionParent(
        indexed,
        (entry) => entry.prob.questionNumber,
        (entry) => entry.idx,
      ).length;
  const hasAnyParts = parentQuestionTotal < total;

  const menuNode =
    open && coords && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            data-testid="question-dropdown-menu"
            aria-label="Question list menu"
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              maxHeight: `${coords.maxHeight}px`,
              zIndex: 120,
            }}
            className="no-print flex flex-col rounded-lg border border-slate-300 bg-white text-slate-900 shadow-2xl overflow-hidden font-sans"
          >
            <div className="px-3 py-2 bg-[#f3f4f6] border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <span className="text-xs font-bold text-slate-900 truncate">
                {groupedMode
                  ? `${groups.length} ${groups.length === 1 ? 'Exercise' : 'Exercises'} · ${parentQuestionTotal} Q`
                  : hasAnyParts
                    ? `${parentQuestionTotal} Q · ${total} items`
                    : `Question List (${total})`}
              </span>
              <span className="text-[11px] font-semibold text-slate-600 tabular-nums shrink-0">
                <span className="text-emerald-700">{solvedCount} solved</span>
                {' · '}
                <span className={unsolvedCount > 0 ? 'text-amber-700' : 'text-slate-500'}>
                  {unsolvedCount} unsolved
                </span>
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100">
              {total > 1 && (
                <button
                  type="button"
                  role="menuitem"
                  data-testid="question-dropdown-all"
                  onClick={() => {
                    onSelectAll();
                    onOpenChange(false);
                  }}
                  className={`w-full px-3 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                    showAllQuestions
                      ? 'bg-emerald-50 text-emerald-900'
                      : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <List className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                    <span>
                      All Questions ({hasAnyParts ? `${parentQuestionTotal} Q · ${total} parts` : total})
                    </span>
                  </span>
                  {showAllQuestions && (
                    <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                      Viewing
                    </span>
                  )}
                </button>
              )}

              {groupedMode
                ? groups.map((group) => (
                    <div key={group.key} className="divide-y divide-slate-100">
                      {group.exercise && (
                        <div
                          data-testid="question-dropdown-exercise-header"
                          className="px-3 py-1.5 bg-blue-50/95 border-y border-blue-100 flex items-center justify-between gap-2 text-[11px] font-bold text-[#185abd] sticky top-0 z-10"
                        >
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <BookOpen className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{group.exercise}</span>
                          </span>
                          <span className="text-[10px] font-semibold text-blue-700/80 tabular-nums shrink-0">
                            {groupByQuestionParent(
                              group.entries,
                              (e) => e.prob.questionNumber,
                              (e) => e.idx,
                            ).length}{' '}
                            Q
                          </span>
                        </div>
                      )}
                      {renderParentGroupedList(group.entries, group.key)}
                    </div>
                  ))
                : renderParentGroupedList(indexed, 'all')}
            </div>

            {onSolveAll && unsolvedCount > 0 && (
              <div className="px-3 py-2 border-t border-slate-200 bg-slate-50 shrink-0">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSolveAll();
                    onOpenChange(false);
                  }}
                  className="w-full py-1.5 px-3 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Solve All Unsolved ({unsolvedCount})</span>
                </button>
              </div>
            )}
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="no-print relative inline-block">
      <button
        ref={buttonRef}
        type="button"
        data-testid="question-dropdown-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Question List dropdown (${countLabel})`}
        onClick={(e) => {
          e.stopPropagation();
          onOpenChange(!open);
        }}
        className="px-2.5 py-1 rounded-lg bg-[#185abd] hover:bg-[#144a9e] text-white border border-[#185abd] text-xs font-sans font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
      >
        <span>Question List</span>
        <span className="px-1.5 py-0.5 rounded bg-white/20 text-[11px] font-bold leading-none tabular-nums">
          {countLabel}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {menuNode}
    </div>
  );
}
