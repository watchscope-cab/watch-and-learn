import { useEffect, useId, useRef } from 'react';
import { ChevronDown, CheckCircle2, Circle, List } from 'lucide-react';
import { MathText } from './MathText';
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

/**
 * Interactive "Question" button that opens a dropdown listing all question numbers
 * (Q1, Q2, ... or Example 1, Example 2, ...), solved/unsolved status, and a preview.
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
  const containerRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const total = problems.length;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onOpenChange(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onOpenChange]);

  const countLabel =
    total === 1
      ? '1'
      : showAllQuestions
        ? `All ${total}`
        : `${activeProblemIndex + 1} / ${total}`;

  return (
    <div ref={containerRef} className="no-print relative inline-block">
      <button
        type="button"
        data-testid="question-dropdown-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Question dropdown (${countLabel})`}
        onClick={() => onOpenChange(!open)}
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

      {open && (
        <div
          id={menuId}
          role="menu"
          data-testid="question-dropdown-menu"
          aria-label="Number of questions"
          className="absolute left-0 top-full mt-1.5 z-40 w-[min(320px,calc(100vw-2.5rem))] rounded-lg border border-slate-300 bg-white text-slate-900 shadow-xl overflow-hidden font-sans"
        >
          <div className="px-3 py-2 bg-[#f3f4f6] border-b border-slate-200 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-900">
              Questions ({total})
            </span>
            <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
              <span className="text-emerald-700">{solvedCount} solved</span>
              {' · '}
              <span className={unsolvedCount > 0 ? 'text-amber-700' : 'text-slate-500'}>
                {unsolvedCount} unsolved
              </span>
            </span>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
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

            {problems.map((prob, idx) => {
              const rawNum = (prob.questionNumber || '').trim();
              const label = /^Q\d+/i.test(rawNum) ? rawNum : `Q${idx + 1}`;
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
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {label}
                  </span>
                  <span className="min-w-0 flex-1 text-xs leading-[2.2] py-1 font-medium text-slate-700 truncate">
                    <MathText text={prob.question} />
                  </span>
                  <span className="shrink-0" title={isSolved ? 'Solved' : 'Unsolved'}>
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
            })}
          </div>
        </div>
      )}
    </div>
  );
}
