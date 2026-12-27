import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, CheckCircle2, Circle, List, BookOpen } from 'lucide-react';
import { MathText } from './MathText';
import { groupByExercise, hasExerciseGroups } from '../utils/exerciseHelpers';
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
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

/**
 * Interactive "Question" button that opens a portal-mounted dropdown menu
 * (never clipped by board/scroll overflow) listing all question numbers,
 * grouped exercise-wise when exercises are present, plus Definition badges.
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
}: QuestionDropdownProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const total = problems.length;
  const groupedMode = hasExerciseGroups(problems);

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(350, Math.max(260, vw - 24));
    const left = Math.max(12, Math.min(rect.left, vw - width - 12));
    const spaceBelow = vh - rect.bottom - 16;
    const spaceAbove = rect.top - 16;
    const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(180, Math.min(380, openUpward ? spaceAbove : spaceBelow));
    const estimatedHeight = Math.min(maxHeight, 260);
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

  const countLabel =
    total === 1
      ? '1'
      : showAllQuestions
        ? `All ${total}`
        : `${activeProblemIndex + 1} / ${total}`;

  const renderItem = (prob: MathSolution, idx: number) => {
    const isTopic = prob.kind === 'topic';
    const rawNum = (prob.questionNumber || '').trim();
    const label = /^Q\d+/i.test(rawNum) ? rawNum : isTopic ? 'Def' : `Q${idx + 1}`;
    const isActive = !showAllQuestions && idx === activeProblemIndex;
    const isSolved =
      !unsolvedIndices.has(idx) &&
      Boolean(prob.answer?.trim() && Array.isArray(prob.steps) && prob.steps.length > 0);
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
        className={`w-full px-3 py-1.5 text-left flex items-center gap-2 transition-colors ${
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
                : 'bg-slate-100 text-slate-700'
          }`}
        >
          {label}
        </span>
        <span className="min-w-0 flex-1 text-xs leading-[2] py-0.5 font-medium text-slate-700 truncate">
          {isTopic ? prob.topic || prob.question : <MathText text={prob.question} />}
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

  const indexed = problems.map((prob, idx) => ({ prob, idx }));
  const groups = groupedMode ? groupByExercise(indexed, (entry) => entry.prob.exercise) : [];

  const menuNode =
    open && coords && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            data-testid="question-dropdown-menu"
            aria-label="Number of questions"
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
              <span className="text-xs font-bold text-slate-900">
                {groupedMode
                  ? `${groups.length} ${groups.length === 1 ? 'Exercise' : 'Exercises'} · ${total} Q`
                  : `Questions (${total})`}
              </span>
              <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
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
                    <span>All Questions ({total})</span>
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
                          className="px-3 py-1.5 bg-blue-50/90 border-y border-blue-100 flex items-center justify-between gap-2 text-[11px] font-bold text-[#185abd] sticky top-0 z-10"
                        >
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <BookOpen className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{group.exercise}</span>
                          </span>
                          <span className="text-[10px] font-semibold text-blue-700/80 tabular-nums shrink-0">
                            {group.entries.length} Q
                          </span>
                        </div>
                      )}
                      {group.entries.map(({ prob, idx }) => renderItem(prob, idx))}
                    </div>
                  ))
                : problems.map((prob, idx) => renderItem(prob, idx))}
            </div>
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
        aria-label={`Question dropdown (${countLabel})`}
        onClick={(e) => {
          e.stopPropagation();
          onOpenChange(!open);
        }}
        className="px-2.5 py-1 rounded-lg bg-[#185abd] hover:bg-[#144a9e] text-white border border-[#185abd] text-xs font-sans font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
      >
        <span>Question</span>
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
