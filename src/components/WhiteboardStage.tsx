import { useEffect, useRef, useState } from 'react';
import {
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  Trash2,
  BookOpen,
  FileText,
  Loader2,
  List,
  Copy,
  Check,
  EyeOff,
  CheckCircle2,
  Circle,
  Zap,
  Maximize2,
  Minimize2,
  PanelLeft,
} from 'lucide-react';
import { MathText } from './MathText';
import { GeometryFigure } from './GeometryFigure';
import { BoardQuestionSidebar } from './BoardQuestionSidebar';
import { QuestionDropdown } from './QuestionDropdown';
import { inferGeometryDiagram } from '../utils/geometryMatcher';
import {
  formatAnswerKeyList,
  partitionQuestionList,
  filterQuestionList,
  type QuestionListFilter,
} from '../utils/mathEngine';
import type {
  BoardFontSize,
  BoardPattern,
  BoardTheme,
  MathSolution,
} from '../types/math';

interface WhiteboardStageProps {
  problems: MathSolution[];
  activeProblemIndex: number;
  visibleStepCount: number;
  isAutoPlaying: boolean;
  theme: BoardTheme;
  pattern: BoardPattern;
  fontSize: BoardFontSize;
  sourceLabel?: string | null;
  isLoading?: boolean;
  loadingLabel?: string | null;
  defaultShowList?: boolean;
  defaultStartUnsolved?: boolean;
  onSelectProblemIndex: (idx: number, revealAll?: boolean) => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onToggleAutoPlay: () => void;
  onShowAll: () => void;
  onReplay: () => void;
  onClear: () => void;
  onChangeTheme: (theme: BoardTheme) => void;
  onChangePattern: (pattern: BoardPattern) => void;
  onChangeFontSize: (size: BoardFontSize) => void;
  onSolveSingleProblem?: (idx: number, problem: MathSolution) => Promise<boolean>;
  onRightListOpenChange?: (open: boolean) => void;
  onFullscreenChange?: (fullscreen: boolean) => void;
}

export function WhiteboardStage({
  problems,
  activeProblemIndex,
  visibleStepCount,
  isAutoPlaying,
  theme,
  pattern,
  fontSize,
  sourceLabel,
  isLoading = false,
  loadingLabel,
  defaultShowList = false,
  defaultStartUnsolved = false,
  onSelectProblemIndex,
  onPrevStep,
  onNextStep,
  onToggleAutoPlay,
  onShowAll,
  onReplay,
  onClear,
  onChangeTheme,
  onChangePattern,
  onChangeFontSize,
  onSolveSingleProblem,
  onRightListOpenChange,
  onFullscreenChange,
}: WhiteboardStageProps) {
  const [showAllQuestions, setShowAllQuestions] = useState(
    Boolean(defaultShowList && problems.length > 1),
  );
  const [copiedList, setCopiedList] = useState(false);
  const [unsolvedIndices, setUnsolvedIndices] = useState<Set<number>>(new Set());
  const [listFilter, setListFilter] = useState<QuestionListFilter>('all');
  const [solvingIdx, setSolvingIdx] = useState<number | null>(null);
  const [solvingProgress, setSolvingProgress] = useState<{ done: number; total: number } | null>(
    null,
  );
  const [solveError, setSolveError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [rightListOpen, setRightListOpen] = useState(false);
  const [questionMenuOpen, setQuestionMenuOpen] = useState(false);
  const questionMenuOpenRef = useRef(false);
  questionMenuOpenRef.current = questionMenuOpen;
  const boardScrollRef = useRef<HTMLDivElement>(null);
  const boardTopRef = useRef<HTMLDivElement>(null);

  const focusQuestion = (idx: number, options?: { revealAll?: boolean }) => {
    if (idx < 0 || idx >= problems.length) return;
    const shouldRevealAll = options?.revealAll ?? false;
    setShowAllQuestions(false);
    setQuestionMenuOpen(false);
    onSelectProblemIndex(idx, shouldRevealAll);
    const activeEl = document.activeElement as HTMLElement | null;
    if (activeEl && activeEl.tagName === 'BUTTON' && !activeEl.matches(':focus-visible')) {
      activeEl.blur();
    }
    requestAnimationFrame(() => {
      if (isFullscreen && boardScrollRef.current) {
        boardScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (boardTopRef.current) {
        const rect = boardTopRef.current.getBoundingClientRect();
        if (rect.top < 0 || rect.top > window.innerHeight * 0.45) {
          boardTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });
  };

  const batchSignature = `${sourceLabel ?? ''}|${defaultShowList ? '1' : '0'}|${defaultStartUnsolved ? '1' : '0'}|${problems
    .map((p) => `${p.questionNumber ?? ''}::${p.question}`)
    .join('||')}`;

  // Automatically reset view, filter, right-side list, and unsolved set when a new file/batch loads
  useEffect(() => {
    setShowAllQuestions(Boolean(defaultShowList && problems.length > 1));
    setQuestionMenuOpen(false);
    setCopiedList(false);
    setSolveError(null);
    setSolvingIdx(null);
    setSolvingProgress(null);
    const initialUnsolved = new Set<number>();
    if (defaultStartUnsolved) {
      problems.forEach((_, i) => initialUnsolved.add(i));
    } else {
      problems.forEach((p, i) => {
        if (!p.answer?.trim() || !Array.isArray(p.steps) || p.steps.length === 0) {
          initialUnsolved.add(i);
        }
      });
    }
    setUnsolvedIndices(initialUnsolved);
    const hasUnsolved = initialUnsolved.size > 0;
    setListFilter(defaultStartUnsolved ? 'unsolved' : 'all');
    setRightListOpen(Boolean(defaultStartUnsolved && hasUnsolved));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchSignature]);

  useEffect(() => {
    onRightListOpenChange?.(rightListOpen && problems.length > 0 && !isFullscreen);
  }, [rightListOpen, problems.length, isFullscreen, onRightListOpenChange]);

  useEffect(() => {
    onFullscreenChange?.(isFullscreen);
  }, [isFullscreen, onFullscreenChange]);

  // Escape key & body scroll lock for Board Full Screen mode
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (questionMenuOpenRef.current) {
          setQuestionMenuOpen(false);
          return;
        }
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  const { total: listTotal, solvedCount, unsolvedCount, items: listItems } =
    partitionQuestionList(problems, unsolvedIndices);
  const visibleListItems = filterQuestionList(listItems, listFilter);
  const showRightSidebar = rightListOpen && problems.length > 0 && !isLoading;

  const handleUnsolveQuestion = (idx: number) => {
    setSolveError(null);
    setRightListOpen(true);
    setUnsolvedIndices((prev) => {
      const next = new Set(prev);
      next.add(idx);
      return next;
    });
  };

  const handleSolveQuestion = async (idx: number) => {
    setSolveError(null);
    const prob = problems[idx];
    if (!prob) return;
    const hasExistingSolution = Boolean(
      prob.answer?.trim() && Array.isArray(prob.steps) && prob.steps.length > 0,
    );
    if (hasExistingSolution) {
      setUnsolvedIndices((prev) => {
        const next = new Set(prev);
        next.delete(idx);
        return next;
      });
      return;
    }
    if (!onSolveSingleProblem) {
      setSolveError('Could not solve this question automatically.');
      return;
    }
    setSolvingIdx(idx);
    try {
      const ok = await onSolveSingleProblem(idx, prob);
      if (ok) {
        setUnsolvedIndices((prev) => {
          const next = new Set(prev);
          next.delete(idx);
          return next;
        });
      } else {
        setSolveError(`Could not solve ${prob.questionNumber || `Q${idx + 1}`}. Please try again.`);
      }
    } finally {
      setSolvingIdx(null);
    }
  };

  const handleUnsolveAll = () => {
    setSolveError(null);
    if (isAutoPlaying) onToggleAutoPlay();
    setRightListOpen(true);
    setUnsolvedIndices(new Set(problems.map((_, idx) => idx)));
    setListFilter((prev) => (prev === 'solved' ? 'unsolved' : prev));
  };

  const handleSolveAll = async () => {
    setSolveError(null);
    const revealable = new Set<number>();
    const missing: number[] = [];
    problems.forEach((p, idx) => {
      if (p.answer?.trim() && Array.isArray(p.steps) && p.steps.length > 0) {
        revealable.add(idx);
      } else {
        missing.push(idx);
      }
    });
    setUnsolvedIndices((prev) => {
      const next = new Set(prev);
      revealable.forEach((i) => next.delete(i));
      return next;
    });
    const failedLabels: string[] = [];
    if (missing.length > 0 && onSolveSingleProblem) {
      setSolvingProgress({ done: 0, total: missing.length });
      for (let i = 0; i < missing.length; i++) {
        const idx = missing[i];
        setSolvingIdx(idx);
        setSolvingProgress({ done: i + 1, total: missing.length });
        const ok = await onSolveSingleProblem(idx, problems[idx]);
        if (ok) {
          setUnsolvedIndices((prev) => {
            const next = new Set(prev);
            next.delete(idx);
            return next;
          });
        } else {
          failedLabels.push(problems[idx]?.questionNumber || `Q${idx + 1}`);
        }
      }
      setSolvingIdx(null);
      setSolvingProgress(null);
    }
    if (failedLabels.length > 0) {
      setSolveError(
        `Could not solve ${failedLabels.join(', ')}. Check wording or try again when online.`,
      );
      setListFilter((prev) => (prev === 'unsolved' ? 'all' : prev));
    } else {
      setListFilter((prev) => (prev === 'unsolved' ? 'solved' : prev));
    }
  };

  const handleCopyList = async () => {
    const text = formatAnswerKeyList(problems, sourceLabel, unsolvedIndices);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(ta);
      }
    }
    setCopiedList(true);
    window.setTimeout(() => setCopiedList(false), 2000);
  };

  const handleRemoveList = () => {
    setSolveError(null);
    setSolvingIdx(null);
    setSolvingProgress(null);
    setShowAllQuestions(false);
    setListFilter('all');
    setUnsolvedIndices(new Set());
    setRightListOpen(false);
    onClear();
  };

  const current = problems[activeProblemIndex] || null;
  const currentIsSolved = current
    ? !unsolvedIndices.has(activeProblemIndex) &&
      Boolean(current.answer?.trim() && current.steps.length > 0)
    : false;
  const totalSteps = current && currentIsSolved ? current.steps.length : 0;
  const visibleSteps = current && currentIsSolved ? current.steps.slice(0, visibleStepCount) : [];
  const isComplete = Boolean(current && currentIsSolved && visibleStepCount >= totalSteps);

  const themeClass =
    theme === 'chalkboard' ? 'board-theme-chalkboard' : 'board-theme-whiteboard';
  const patternClass =
    pattern === 'grid' ? 'bg-grid' : pattern === 'lined' ? 'bg-lined' : '';
  const sizeClass = `board-size-${fontSize}`;

  const docTitle = sourceLabel || current?.topic || 'MathBoard Document';

  return (
    <div
      data-testid="whiteboard-stage"
      data-fullscreen={isFullscreen ? 'true' : 'false'}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#e6e8ec] flex flex-col overflow-hidden'
          : 'flex flex-col rounded-md overflow-hidden border border-slate-300 shadow-sm bg-[#e6e8ec] min-w-0'
      }
    >
      {/* MS Word Full-Screen Title Bar */}
      {isFullscreen && (
        <div className="no-print bg-[#185abd] text-white px-4 h-11 flex items-center justify-between gap-3 shrink-0 shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-4 h-4 shrink-0 text-white/95" aria-hidden="true" />
            <span className="text-sm font-bold truncate">{docTitle}</span>
            <span className="hidden sm:inline text-[11px] font-medium text-blue-100 tabular-nums whitespace-nowrap">
              {problems.length > 0 ? `· ${solvedCount}/${listTotal} solved` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              aria-label="Exit full screen"
              className="px-3 py-1 rounded bg-white hover:bg-blue-50 text-[#185abd] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Exit Full Screen</span>
            </button>
          </div>
        </div>
      )}

      {/* MS Word Ribbon Toolbar */}
      <div className="no-print bg-[#f3f4f6] border-b border-slate-300 px-2.5 sm:px-3 pt-1.5 pb-1 flex flex-wrap items-end justify-between gap-x-2 gap-y-1.5 shrink-0">
        <div className="flex flex-wrap items-end gap-x-2 gap-y-1.5">
          {/* Playback Group */}
          <div className="word-ribbon-group sm:pr-2 sm:border-r sm:border-slate-300">
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={onPrevStep}
                disabled={!current || showAllQuestions || !currentIsSolved || visibleStepCount <= 0}
                className="px-2 py-1 rounded bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap transition-colors"
              >
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Prev</span>
              </button>

              <button
                type="button"
                onClick={onNextStep}
                disabled={!current || showAllQuestions || !currentIsSolved || isComplete}
                className="px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap transition-colors"
              >
                <span>Next Step</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onToggleAutoPlay}
                disabled={!current || showAllQuestions || !currentIsSolved || totalSteps === 0}
                className="px-2 py-1 rounded bg-[#185abd] hover:bg-[#144a9e] text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap transition-colors"
              >
                {isAutoPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden 2xl:inline">Play Lesson</span>
                    <span className="2xl:hidden">Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onShowAll}
                disabled={!current || showAllQuestions || !currentIsSolved || isComplete}
                className="px-2 py-1 rounded bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold disabled:opacity-40 whitespace-nowrap transition-colors"
              >
                Show All
              </button>

              <button
                type="button"
                onClick={onReplay}
                disabled={!current || showAllQuestions || totalSteps === 0 || visibleStepCount <= 0}
                className="px-1.5 py-1 rounded bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap transition-colors"
                title="Replay steps"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span className="hidden 2xl:inline">Replay</span>
              </button>
            </div>
            <span className="word-ribbon-label hidden sm:block">Playback</span>
          </div>

          {/* Theme Group */}
          <div className="word-ribbon-group sm:pr-2 sm:border-r sm:border-slate-300">
            <div className="inline-flex rounded border border-slate-300 overflow-hidden bg-white text-xs font-medium">
              <button
                type="button"
                onClick={() => onChangeTheme('whiteboard')}
                className={`px-2 py-1 transition-colors whitespace-nowrap ${
                  theme === 'whiteboard'
                    ? 'bg-[#185abd] text-white font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                Whiteboard
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('chalkboard')}
                className={`px-2 py-1 border-l border-slate-300 transition-colors whitespace-nowrap ${
                  theme === 'chalkboard'
                    ? 'bg-emerald-900 text-white font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                Chalkboard
              </button>
            </div>
            <span className="word-ribbon-label hidden sm:block">Theme</span>
          </div>

          {/* Page Pattern Group */}
          <div className="word-ribbon-group sm:pr-2 sm:border-r sm:border-slate-300">
            <div className="inline-flex rounded border border-slate-300 overflow-hidden bg-white text-xs font-medium">
              {(
                [
                  { id: 'plain', label: 'Plain' },
                  { id: 'grid', label: 'Grid' },
                  { id: 'lined', label: 'Lined' },
                ] as const
              ).map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onChangePattern(p.id)}
                  className={`px-1.5 sm:px-2 py-1 transition-colors whitespace-nowrap ${
                    idx > 0 ? 'border-l border-slate-300' : ''
                  } ${
                    pattern === p.id
                      ? 'bg-[#185abd] text-white font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <span className="word-ribbon-label hidden sm:block">Page</span>
          </div>

          {/* Font Size Group */}
          <div className="word-ribbon-group">
            <div
              className="inline-flex rounded border border-slate-300 overflow-hidden bg-white text-xs font-semibold"
              role="group"
              aria-label="Board font size"
            >
              {(
                [
                  { id: 'sm', label: 'A-' },
                  { id: 'md', label: 'A' },
                  { id: 'lg', label: 'A+' },
                ] as const
              ).map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onChangeFontSize(s.id)}
                  className={`px-1.5 sm:px-2 py-1 transition-colors whitespace-nowrap ${
                    idx > 0 ? 'border-l border-slate-300' : ''
                  } ${
                    fontSize === s.id
                      ? 'bg-[#185abd] text-white'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <span className="word-ribbon-label hidden sm:block">Text Size</span>
          </div>
        </div>

        {/* View / Board Group */}
        <div className="word-ribbon-group ml-auto">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setRightListOpen((v) => !v)}
              disabled={problems.length === 0}
              aria-pressed={rightListOpen}
              aria-label={rightListOpen ? 'Hide question list' : 'Show question list'}
              className={`px-2 py-1 rounded border text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap transition-colors ${
                rightListOpen
                  ? 'bg-[#185abd] text-white border-[#185abd]'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
              }`}
            >
              <PanelLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                List{problems.length > 0 ? ` (${problems.length})` : ''}
              </span>
            </button>

            {!isFullscreen && (
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                aria-pressed={false}
                aria-label="Full screen board"
                className="px-2 py-1 rounded border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors bg-white hover:bg-blue-50 text-[#185abd] border-[#185abd]/40"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Full Screen</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRemoveList}
              disabled={!current && !isLoading}
              aria-label="Clear whiteboard"
              className="px-2 py-1 rounded bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
          <span className="word-ribbon-label hidden sm:block">Board</span>
        </div>
      </div>

      {/* MS Word Desk Workspace: Navigation Pane (Question List) + Centered White Document Sheet */}
      <div
        ref={boardScrollRef}
        className={`flex-1 ${
          isFullscreen ? 'overflow-y-auto p-3 sm:p-5' : 'p-2.5 sm:p-4'
        }`}
      >
        <div
          className={
            showRightSidebar
              ? isFullscreen
                ? 'grid grid-cols-1 lg:grid-cols-[310px_minmax(0,1fr)] gap-4 items-start'
                : 'grid grid-cols-1 xl:grid-cols-[264px_minmax(0,1fr)] gap-3.5 items-start'
              : 'min-w-0'
          }
        >
        <div
          className={
            showRightSidebar
              ? isFullscreen
                ? 'space-y-4 min-w-0 order-1 lg:order-2'
                : 'space-y-4 min-w-0 order-1 xl:order-2'
              : 'space-y-4 min-w-0'
          }
        >
        <div className={`${themeClass} ${isFullscreen ? 'max-w-[1160px] mx-auto w-full' : 'w-full'}`}>
          <div ref={boardTopRef} className="board-frame overflow-hidden scroll-mt-16">
            {theme === 'whiteboard' && (
              <div className="word-ruler no-print hidden sm:block" aria-hidden="true" />
            )}
            <div
              data-testid="board-surface"
              className={`board-surface ${patternClass} ${sizeClass} px-5 py-6 sm:px-12 sm:py-9 font-hand`}
            >
            {isLoading ? (
              <div className="flex flex-col items-center justify-center text-center py-20 gap-3">
                <Loader2 className="w-10 h-10 animate-spin text-blue-700" aria-hidden="true" />
                <p className="text-xl font-bold">
                  {loadingLabel || 'Reading & solving your uploaded file...'}
                </p>
                {sourceLabel && (
                  <p className="text-xs font-sans font-semibold px-3 py-1 rounded-md border border-slate-300 bg-white/85 text-slate-700 inline-flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                    <span>{sourceLabel}</span>
                  </p>
                )}
              </div>
            ) : !current ? (
              <div className="flex flex-col items-center justify-center text-center py-20 opacity-70">
                <BookOpen className="w-12 h-12 mb-3 opacity-50" aria-hidden="true" />
                <p className="text-xl font-bold">The Whiteboard is Ready</p>
                <p className="text-sm font-sans mt-1 max-w-md">
                  Upload a file or choose a topic on the left to display all questions and parts
                  numbered cleanly on the board.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Current Upload File Indicator */}
                {sourceLabel && (
                  <div
                    data-testid="board-source-file"
                    className="flex flex-wrap items-center justify-between gap-2 text-xs font-sans"
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold opacity-90">
                      <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Current file:</span>
                      <span className="font-bold underline decoration-dotted underline-offset-2">
                        {sourceLabel}
                      </span>
                    </span>
                    <span className="font-semibold opacity-75 tabular-nums">
                      {problems.length} {problems.length === 1 ? 'question' : 'questions & parts'}
                    </span>
                  </div>
                )}

                {/* Numbered Question & Sub-Part Switcher */}
                <div
                  data-testid="board-question-bar"
                  className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-dashed border-current/20"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <QuestionDropdown
                      problems={problems}
                      activeProblemIndex={activeProblemIndex}
                      showAllQuestions={showAllQuestions}
                      unsolvedIndices={unsolvedIndices}
                      solvedCount={solvedCount}
                      unsolvedCount={unsolvedCount}
                      open={questionMenuOpen}
                      onOpenChange={setQuestionMenuOpen}
                      onSelectQuestion={(idx) => focusQuestion(idx)}
                      onSelectAll={() => setShowAllQuestions(true)}
                    />
                    {problems.length === 1 ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1 rounded-md bg-blue-700 text-white text-xs font-sans font-bold tracking-wide whitespace-nowrap">
                          {current.questionNumber || 'Q1'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-sans font-bold border ${
                            currentIsSolved
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : 'bg-amber-50 text-amber-800 border-amber-300'
                          }`}
                        >
                          {currentIsSolved ? 'Solved' : 'Unsolved'}
                        </span>
                        {currentIsSolved ? (
                          <button
                            type="button"
                            onClick={() => handleUnsolveQuestion(0)}
                            className="no-print px-2.5 py-1 rounded-lg text-xs font-sans font-semibold border border-amber-300 bg-white/90 hover:bg-amber-50 text-amber-800 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                          >
                            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Unsolve</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={solvingIdx === 0}
                            onClick={() => void handleSolveQuestion(0)}
                            className="no-print px-2.5 py-1 rounded-lg text-xs font-sans font-semibold bg-emerald-700 hover:bg-emerald-800 text-white inline-flex items-center gap-1 transition-colors disabled:opacity-50 whitespace-nowrap"
                          >
                            {solvingIdx === 0 ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>Solve</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setShowAllQuestions((v) => !v)}
                          aria-pressed={showAllQuestions}
                          className={`no-print px-2.5 py-1 rounded-lg text-xs font-sans font-semibold border inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                            showAllQuestions
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-white/85 text-emerald-800 border-emerald-300 hover:bg-emerald-50'
                          }`}
                        >
                          <List className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>All ({problems.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopyList()}
                          className="no-print px-2.5 py-1 rounded-lg text-xs font-sans font-semibold border border-slate-300 bg-white/90 hover:bg-slate-100 text-slate-800 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                        >
                          {copiedList ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                              <span className="text-emerald-800">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Copy List</span>
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>

                  {problems.length > 1 && !showAllQuestions && (
                    <div className="no-print flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => focusQuestion(Math.max(0, activeProblemIndex - 1))}
                        disabled={activeProblemIndex <= 0}
                        aria-label="Previous question"
                        className="px-2 py-1 rounded-lg bg-white/90 hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-sans font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Prev Q</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          focusQuestion(Math.min(problems.length - 1, activeProblemIndex + 1))
                        }
                        disabled={activeProblemIndex >= problems.length - 1}
                        aria-label="Next question"
                        className="px-2 py-1 rounded-lg bg-white/90 hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-sans font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        <span>Next Q</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                {solveError && (
                  <div className="no-print rounded-lg px-3 py-2 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-sans font-medium">
                    {solveError}
                  </div>
                )}

                {showAllQuestions ? (
                  <div data-testid="all-questions-list" className="space-y-6 pt-1">
                    {visibleListItems.map(({ index: pIdx, problem: prob, solved }) => (
                      <div
                        id={`list-q-${pIdx}`}
                        key={`all-q-${pIdx}`}
                        className="scroll-mt-24 pb-6 border-b border-dashed border-current/25 last:border-b-0 last:pb-0 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-md text-white text-xs font-sans font-bold whitespace-nowrap ${
                                solved ? 'bg-blue-700' : 'bg-amber-600'
                              }`}
                            >
                              {prob.questionNumber || `Q${pIdx + 1}`}
                            </span>
                            <span className="text-xs font-sans font-semibold opacity-75">
                              {prob.topic}
                            </span>
                            <span
                              className={`text-[11px] font-sans font-bold px-2 py-0.5 rounded border ${
                                solved
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {solved ? 'Solved' : 'Unsolved'}
                            </span>
                          </div>
                          {solved ? (
                            <button
                              type="button"
                              onClick={() => handleUnsolveQuestion(pIdx)}
                              className="no-print px-2.5 py-1 rounded-md text-xs font-sans font-semibold border border-amber-300 bg-white/90 hover:bg-amber-50 text-amber-800 inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Unsolve</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={solvingIdx === pIdx}
                              onClick={() => void handleSolveQuestion(pIdx)}
                              className="no-print px-2.5 py-1 rounded-md text-xs font-sans font-semibold bg-emerald-700 hover:bg-emerald-800 text-white inline-flex items-center gap-1 disabled:opacity-50 whitespace-nowrap"
                            >
                              {solvingIdx === pIdx ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              <span>Solve Now</span>
                            </button>
                          )}
                        </div>
                        {(prob.definition || prob.explanation || prob.keyFormula) && (
                          <div
                            className={`rounded-lg px-4 py-3 font-sans text-xs sm:text-sm space-y-2 border-l-4 ${
                              theme === 'chalkboard'
                                ? 'bg-white/10 border-amber-300 text-slate-100'
                                : 'bg-blue-50/90 border-blue-700 text-slate-800'
                            }`}
                          >
                            {prob.definition && (
                              <div className="leading-relaxed">
                                <span className="font-bold">Definition: </span>
                                <MathText text={prob.definition} />
                              </div>
                            )}
                            {prob.explanation && (
                              <div className="leading-relaxed opacity-95">
                                <span className="font-bold">Explanation: </span>
                                <MathText text={prob.explanation} />
                              </div>
                            )}
                            {prob.keyFormula && (
                              <div className="pt-1 leading-loose font-math font-semibold">
                                <span className="font-sans font-bold">Key Formula: </span>
                                <MathText text={prob.keyFormula} />
                              </div>
                            )}
                          </div>
                        )}
                        <div className="flex flex-wrap items-baseline gap-2 leading-loose">
                          <span className="font-bold opacity-85">
                            {prob.kind === 'topic' ? 'Example:' : 'Question:'}
                          </span>
                          <span className="marker-underline font-bold">
                            <MathText text={prob.question} />
                          </span>
                        </div>
                        {(() => {
                          const fig = inferGeometryDiagram(prob);
                          return fig ? (
                            <div
                              className={`my-2 rounded-lg border px-3 py-2 flex justify-center ${
                                theme === 'chalkboard'
                                  ? 'border-white/20 bg-black/15'
                                  : 'border-slate-200 bg-white/80'
                              }`}
                            >
                              <GeometryFigure spec={fig} theme={theme} />
                            </div>
                          ) : null;
                        })()}
                        {solved ? (
                          <>
                            <div className="flex flex-col gap-3 pl-1 sm:pl-4">
                              {prob.steps.map((step, sIdx) => (
                                <div
                                  key={`all-q-${pIdx}-s-${sIdx}`}
                                  className="step-row grid grid-cols-1 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-2 md:gap-6 items-center py-2 px-2.5"
                                >
                                  <div className="flex items-center gap-2 sm:gap-3 font-bold break-words leading-loose">
                                    {step.lhs ? (
                                      <>
                                        <span className="min-w-[2.5rem] sm:min-w-[6.5rem] text-right opacity-95">
                                          <MathText text={step.lhs} />
                                        </span>
                                        {step.op && (
                                          <span
                                            className="w-5 text-center shrink-0"
                                            style={{ color: 'var(--board-accent)' }}
                                          >
                                            {step.op}
                                          </span>
                                        )}
                                        <span className="flex-1">
                                          <MathText text={step.rhs} />
                                        </span>
                                      </>
                                    ) : (
                                      <>
                                        {step.op && (
                                          <span
                                            className="w-5 text-center shrink-0"
                                            style={{ color: 'var(--board-accent)' }}
                                          >
                                            {step.op}
                                          </span>
                                        )}
                                        <span className="flex-1">
                                          <MathText text={step.rhs} />
                                        </span>
                                      </>
                                    )}
                                  </div>
                                  <div
                                    className="font-sans text-xs sm:text-sm py-0.5 leading-relaxed opacity-90"
                                    style={{ color: 'var(--board-note)' }}
                                  >
                                    <MathText text={step.note} />
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="pt-1">
                              <div className="answer-box inline-block px-4 py-2.5 max-w-full leading-loose">
                                <span className="text-xs font-sans font-semibold opacity-80 mr-2">
                                  Answer:
                                </span>
                                <span className="font-bold">
                                  <MathText text={prob.answer} />
                                </span>
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="rounded-lg border border-dashed border-amber-400 bg-amber-50/80 px-4 py-3 font-sans text-xs sm:text-sm text-amber-900 flex flex-wrap items-center justify-between gap-2">
                            <span>Unsolved — steps and answer are hidden for practice.</span>
                            <button
                              type="button"
                              disabled={solvingIdx === pIdx}
                              onClick={() => void handleSolveQuestion(pIdx)}
                              className="no-print px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              {solvingIdx === pIdx ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              <span>Solve Question</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="pb-3 border-b border-dashed border-current/20">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {problems.length > 1 && (
                            <span
                              data-testid="active-question-badge"
                              className="px-2 py-0.5 rounded bg-[#185abd] text-white text-xs font-sans font-bold tracking-wide whitespace-nowrap"
                            >
                              {current.questionNumber || `Q${activeProblemIndex + 1}`}
                            </span>
                          )}
                          <div className="text-xs sm:text-sm font-sans font-semibold opacity-75">
                            {current.topic}
                          </div>
                        </div>
                        {problems.length > 1 && (
                          currentIsSolved ? (
                            <button
                              type="button"
                              onClick={() => handleUnsolveQuestion(activeProblemIndex)}
                              className="no-print px-2.5 py-0.5 rounded-md text-xs font-sans font-semibold border border-amber-300 bg-white/90 hover:bg-amber-50 text-amber-800 inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Unsolve</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={solvingIdx === activeProblemIndex}
                              onClick={() => void handleSolveQuestion(activeProblemIndex)}
                              className="no-print px-2.5 py-0.5 rounded-md text-xs font-sans font-semibold bg-emerald-700 hover:bg-emerald-800 text-white inline-flex items-center gap-1 disabled:opacity-50 whitespace-nowrap"
                            >
                              {solvingIdx === activeProblemIndex ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              <span>Solve</span>
                            </button>
                          )
                        )}
                      </div>
                      {(current.definition || current.explanation || current.keyFormula) && (
                        <div
                          data-testid="topic-guide-card"
                          className={`my-2.5 rounded-lg px-4 py-3.5 font-sans text-xs sm:text-sm space-y-2.5 border-l-4 ${
                            theme === 'chalkboard'
                              ? 'bg-white/10 border-amber-300 text-slate-100'
                              : 'bg-blue-50/90 border-blue-700 text-slate-800'
                          }`}
                        >
                          {current.definition && (
                            <div className="leading-relaxed">
                              <span
                                className={`font-bold ${
                                  theme === 'chalkboard' ? 'text-amber-200' : 'text-blue-900'
                                }`}
                              >
                                Definition:{' '}
                              </span>
                              <MathText text={current.definition} />
                            </div>
                          )}
                          {current.explanation && (
                            <div className="leading-relaxed opacity-95">
                              <span
                                className={`font-bold ${
                                  theme === 'chalkboard' ? 'text-amber-200' : 'text-blue-900'
                                }`}
                              >
                                Explanation:{' '}
                              </span>
                              <MathText text={current.explanation} />
                            </div>
                          )}
                          {current.keyFormula && (
                            <div
                              className={`pt-1.5 border-t border-dashed leading-loose font-math font-semibold ${
                                theme === 'chalkboard' ? 'border-white/25' : 'border-blue-200'
                              }`}
                            >
                              <span
                                className={`font-sans font-bold ${
                                  theme === 'chalkboard' ? 'text-amber-200' : 'text-blue-900'
                                }`}
                              >
                                Key Formula:{' '}
                              </span>
                              <MathText text={current.keyFormula} />
                            </div>
                          )}
                        </div>
                      )}
                      <div className="flex flex-wrap items-baseline gap-2 leading-loose">
                        <span className="font-bold opacity-85">
                          {current.kind === 'topic' ? 'Example:' : 'Question:'}
                        </span>
                        <span className="marker-underline font-bold">
                          <MathText text={current.question} />
                        </span>
                      </div>
                      {(() => {
                        const fig = inferGeometryDiagram(current);
                        return fig ? (
                          <div
                            data-testid="board-geometry-figure"
                            className={`mt-3 rounded-lg border px-4 py-3 flex flex-col items-center gap-1 ${
                              theme === 'chalkboard'
                                ? 'border-white/20 bg-black/15'
                                : 'border-slate-200 bg-white/90'
                            }`}
                          >
                            <span
                              className={`self-start font-sans text-[11px] font-semibold uppercase tracking-wide ${
                                theme === 'chalkboard' ? 'text-yellow-200/90' : 'text-blue-700'
                              }`}
                            >
                              Figure
                            </span>
                            <GeometryFigure spec={fig} theme={theme} />
                          </div>
                        ) : null;
                      })()}
                    </div>

                    {!currentIsSolved ? (
                      <div
                        data-testid="unsolved-card"
                        className="rounded-lg border border-dashed border-amber-400 bg-amber-50/85 px-5 py-6 font-sans text-center space-y-3 text-amber-950"
                      >
                        <div className="text-sm font-bold">This question is marked Unsolved</div>
                        <p className="text-xs text-amber-900 max-w-md mx-auto">
                          Try working it out yourself first, then click Solve to reveal every step
                          and the final answer.
                        </p>
                        <button
                          type="button"
                          disabled={solvingIdx === activeProblemIndex}
                          onClick={() => void handleSolveQuestion(activeProblemIndex)}
                          className="no-print px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          {solvingIdx === activeProblemIndex ? (
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Zap className="w-4 h-4" aria-hidden="true" />
                          )}
                          <span>Solve This Question</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="font-bold underline decoration-2 underline-offset-4 opacity-90 pt-1">
                          Solution:
                        </div>

                        <div
                          data-testid="steps-container"
                          className="flex flex-col gap-3.5 pl-1 sm:pl-4"
                        >
                          {visibleSteps.length === 0 && totalSteps > 0 && (
                            <div
                              data-testid="step-prompt-box"
                              className={`rounded-lg border border-dashed px-4 py-6 text-center font-sans text-xs sm:text-sm ${
                                theme === 'chalkboard'
                                  ? 'border-white/30 bg-white/5 text-slate-200'
                                  : 'border-slate-300 bg-slate-50/85 text-slate-600'
                              }`}
                            >
                              Click{' '}
                              <strong
                                className={
                                  theme === 'chalkboard'
                                    ? 'text-emerald-300'
                                    : 'text-emerald-800'
                                }
                              >
                                Next Step
                              </strong>{' '}
                              or press{' '}
                              <kbd
                                className={`px-1.5 py-0.5 rounded border text-[11px] font-semibold ${
                                  theme === 'chalkboard'
                                    ? 'border-white/40 bg-white/10 text-white'
                                    : 'border-slate-300 bg-white text-slate-800'
                                }`}
                              >
                                Space
                              </kbd>{' '}
                              to reveal Step 1 of {totalSteps}.
                            </div>
                          )}
                          {visibleSteps.map((step, idx) => {
                            const isLatest = idx === visibleSteps.length - 1;
                            return (
                              <div
                                key={`step-${idx}`}
                                className={`step-row grid grid-cols-1 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-2 md:gap-6 items-center py-2 px-2.5 ${
                                  isLatest ? 'active-step-highlight' : ''
                                }`}
                              >
                                <div className="flex items-center gap-2 sm:gap-3 font-bold break-words leading-loose">
                                  {step.lhs ? (
                                    <>
                                      <span className="min-w-[2.5rem] sm:min-w-[6.5rem] text-right opacity-95">
                                        <MathText text={step.lhs} />
                                      </span>
                                      {step.op && (
                                        <span
                                          className="w-5 text-center shrink-0"
                                          style={{ color: 'var(--board-accent)' }}
                                        >
                                          {step.op}
                                        </span>
                                      )}
                                      <span className="flex-1">
                                        <MathText text={step.rhs} />
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      {step.op && (
                                        <span
                                          className="w-5 text-center shrink-0"
                                          style={{ color: 'var(--board-accent)' }}
                                        >
                                          {step.op}
                                        </span>
                                      )}
                                      <span className="flex-1">
                                        <MathText text={step.rhs} />
                                      </span>
                                    </>
                                  )}
                                </div>

                                <div
                                  className="font-sans text-xs sm:text-sm py-0.5 leading-relaxed opacity-90"
                                  style={{ color: 'var(--board-note)' }}
                                >
                                  <MathText text={step.note} />
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {isComplete && (
                          <div className="pt-4" data-testid="final-answer">
                            <div className="answer-box inline-block px-5 py-3 max-w-full leading-loose">
                              <div className="text-xs font-sans font-semibold opacity-80 mb-0.5">
                                Final Answer
                              </div>
                              <div className="font-bold">
                                <MathText text={current.answer} />
                              </div>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="board-tray no-print" aria-hidden="true">
          <div className="tray-marker bg-blue-600" />
          <div className="tray-marker bg-emerald-600" />
          <div className="tray-marker bg-rose-600" />
          <div className="tray-marker bg-slate-800" />
        </div>
        </div>
        </div>

        {showRightSidebar && (
          <div
            className={
              isFullscreen
                ? 'order-2 lg:order-1 min-w-0'
                : 'order-2 xl:order-1 min-w-0'
            }
          >
            <BoardQuestionSidebar
              sourceLabel={sourceLabel}
              total={listTotal}
              solvedCount={solvedCount}
              unsolvedCount={unsolvedCount}
              items={visibleListItems}
              filter={listFilter}
              activeProblemIndex={activeProblemIndex}
              showAllQuestions={showAllQuestions}
              solvingIdx={solvingIdx}
              solvingProgress={solvingProgress}
              copiedList={copiedList}
              isFullscreen={isFullscreen}
              onChangeFilter={setListFilter}
              onSelectQuestion={(idx) => focusQuestion(idx)}
              onSolveQuestion={(idx) => {
                focusQuestion(idx);
                void handleSolveQuestion(idx);
              }}
              onUnsolveQuestion={(idx) => handleUnsolveQuestion(idx)}
              onSolveAll={() => void handleSolveAll()}
              onUnsolveAll={handleUnsolveAll}
              onCopyList={() => void handleCopyList()}
              onRemoveList={handleRemoveList}
              onClose={() => setRightListOpen(false)}
            />
          </div>
        )}
        </div>
      </div>

      {/* MS Word Bottom Status Bar */}
      <div
        data-testid="board-bottom-controls"
        className="no-print bg-[#f3f4f6] border-t border-slate-300 px-3 sm:px-4 py-1.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 text-xs text-slate-700 shrink-0"
      >
        <div className="flex items-center justify-between sm:justify-start gap-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-medium tabular-nums">
            <span>
              {problems.length === 0
                ? 'Ready'
                : showAllQuestions
                ? `All ${problems.length} Questions`
                : `Page ${activeProblemIndex + 1} of ${problems.length}`}
            </span>
            {!isLoading && current && !showAllQuestions && currentIsSolved && totalSteps > 0 && (
              <>
                <span className="text-slate-300" aria-hidden="true">|</span>
                <span>
                  Step {visibleStepCount} of {totalSteps}
                </span>
              </>
            )}
            {listTotal > 0 && (
              <>
                <span className="text-slate-300" aria-hidden="true">|</span>
                <span>
                  {solvedCount}/{listTotal} solved
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className="sm:hidden px-2 py-0.5 rounded hover:bg-slate-200/80 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Normal</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Full</span>
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!isLoading && current && !showAllQuestions && currentIsSolved && totalSteps > 0 && (
            <>
              <button
                type="button"
                onClick={onPrevStep}
                disabled={visibleStepCount <= 0}
                className="px-2 py-1 rounded bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap transition-colors"
              >
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Prev</span>
              </button>

              <button
                type="button"
                onClick={onNextStep}
                disabled={isComplete}
                className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap transition-colors"
              >
                <span>Next Step</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              {!isComplete ? (
                <button
                  type="button"
                  onClick={onShowAll}
                  className="px-2 py-1 rounded bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold whitespace-nowrap transition-colors"
                >
                  Show All
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onReplay}
                  className="px-2 py-1 rounded bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Replay</span>
                </button>
              )}

              {problems.length > 1 && activeProblemIndex < problems.length - 1 && (
                <button
                  type="button"
                  onClick={() => focusQuestion(activeProblemIndex + 1)}
                  className="px-2.5 py-1 rounded bg-[#185abd] hover:bg-[#144a9e] text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                >
                  <span>Next Q</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className="hidden sm:inline-flex px-2 py-1 rounded hover:bg-slate-200/80 text-slate-700 text-xs font-semibold items-center gap-1 whitespace-nowrap transition-colors"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Normal View</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Full Screen</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Print-only full packet so multi-question worksheets export every question to PDF */}
      {problems.length > 1 && !showAllQuestions && (
        <div className="hidden print:block space-y-6 pt-4">
          {problems.map((prob, pIdx) => {
            if (pIdx === activeProblemIndex) return null;
            const isUnsolved = unsolvedIndices.has(pIdx);
            return (
              <div
                key={`print-${pIdx}`}
                className="border border-slate-300 rounded-lg p-6 space-y-3 break-inside-avoid"
              >
                <div className="text-xs font-bold text-blue-700 uppercase tracking-wide">
                  {prob.questionNumber || `Q${pIdx + 1}`} · {prob.topic}
                </div>
                {!isUnsolved && (prob.definition || prob.explanation || prob.keyFormula) && (
                  <div className="rounded bg-blue-50 border-l-4 border-blue-700 px-3 py-2 text-sm text-slate-800 space-y-1">
                    {prob.definition && (
                      <div>
                        <strong>Definition:</strong> <MathText text={prob.definition} />
                      </div>
                    )}
                    {prob.explanation && (
                      <div>
                        <strong>Explanation:</strong> <MathText text={prob.explanation} />
                      </div>
                    )}
                    {prob.keyFormula && (
                      <div className="font-semibold">
                        <strong>Key Formula:</strong> <MathText text={prob.keyFormula} />
                      </div>
                    )}
                  </div>
                )}
                <div className="text-lg font-bold border-b border-dashed border-slate-300 pb-2 leading-loose">
                  {prob.kind === 'topic' ? 'Example' : 'Question'}: <MathText text={prob.question} />
                </div>
                {(() => {
                  const fig = inferGeometryDiagram(prob);
                  return fig ? (
                    <div className="flex justify-center py-2">
                      <GeometryFigure spec={fig} theme="whiteboard" />
                    </div>
                  ) : null;
                })()}
                {isUnsolved ? (
                  <div className="rounded-lg border border-dashed border-slate-400 p-6 space-y-3">
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Unsolved — Practice space
                    </div>
                    <div className="border-b border-slate-200 pt-5" />
                    <div className="border-b border-slate-200 pt-5" />
                    <div className="border-b border-slate-200 pt-5" />
                    <div className="text-xs font-semibold text-slate-600 pt-1">
                      Answer: ___________________________
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      {prob.steps.map((step, sIdx) => (
                        <div key={`p-${pIdx}-s-${sIdx}`} className="flex justify-between items-center gap-4 text-sm leading-loose">
                          <span className="font-semibold">
                            <MathText text={[step.lhs, step.op, step.rhs].filter(Boolean).join(' ')} />
                          </span>
                          <span className="text-slate-600">
                            <MathText text={step.note} />
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="pt-2 font-bold text-emerald-800 leading-loose">
                      Final Answer: <MathText text={prob.answer} />
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
