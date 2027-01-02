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
  RotateCw,
  Volume2,
  VolumeX,
  Square,
  SlidersHorizontal,
  Upload,
  Camera,
  Calculator,
  FolderOpen,
  BookmarkPlus,
  CheckSquare,
  HelpCircle,
} from 'lucide-react';
import { MathText } from './MathText';
import StepNoteBilingual from './StepNoteBilingual';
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
import {
  formatFullQuestionText,
  groupByQuestionParent,
  hasExerciseGroups,
  parseQuestionPartLabel,
  stripLeadingQuestionPartPrefix,
} from '../utils/exerciseHelpers';
import { resolveDisplayedTopicLabel } from '../utils/curriculumFilters';
import { remapUnsolvedIndicesAfterDelete } from '../utils/inputQuality';
import {
  buildNarrationSegments,
  formatAnswerForSpeech,
  formatExplanationForSpeech,
  formatQuestionForSpeech,
  formatStepForSpeech,
  type NarrationSegment,
} from '../utils/mathSpeech';
import { useSpeechNarration } from '../hooks/useSpeechNarration';
import { VoiceLangToggle } from './VoiceLangToggle';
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
  selectedClass?: number;
  landscapeMode?: boolean;
  onToggleLandscape?: () => void;
  onSelectProblemIndex: (idx: number, revealAll?: boolean) => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onToggleAutoPlay: () => void;
  onShowAll: () => void;
  onReplay: () => void;
  onClear: () => void;
  onDeleteAll?: () => void;
  canDeleteAll?: boolean;
  onDeleteProblem?: (idx: number) => void;
  onChangeTheme: (theme: BoardTheme) => void;
  onChangePattern: (pattern: BoardPattern) => void;
  onChangeFontSize: (size: BoardFontSize) => void;
  onSolveSingleProblem?: (idx: number, problem: MathSolution) => Promise<boolean>;
  isSolvingStep?: boolean;
  exitListSignal?: number;
  onRightListOpenChange?: (open: boolean) => void;
  onFullscreenChange?: (fullscreen: boolean) => void;
  onUnsolvedIndicesChange?: (unsolved: Set<number>) => void;
  myDocsCount?: number;
  onSaveToMyDocuments?: () => boolean;
  onQuickAction?: (
    action: 'upload' | 'camera' | 'solver' | 'reader' | 'topics' | 'practice' | 'docs' | 'guide',
  ) => void;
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
  selectedClass,
  landscapeMode = false,
  onToggleLandscape,
  onSelectProblemIndex,
  onPrevStep,
  onNextStep,
  onToggleAutoPlay,
  onShowAll,
  onReplay,
  onClear,
  onDeleteAll,
  canDeleteAll = false,
  onDeleteProblem,
  onChangeTheme,
  onChangePattern,
  onChangeFontSize,
  onSolveSingleProblem,
  isSolvingStep = false,
  exitListSignal = 0,
  onRightListOpenChange,
  onFullscreenChange,
  onUnsolvedIndicesChange,
  myDocsCount = 0,
  onSaveToMyDocuments,
  onQuickAction,
}: WhiteboardStageProps) {
  const [showAllQuestions, setShowAllQuestions] = useState(
    Boolean(defaultShowList && problems.length > 1),
  );
  const [copiedList, setCopiedList] = useState(false);
  const [savedToDocs, setSavedToDocs] = useState(false);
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
  const skipNextResetRef = useRef(false);
  const voicePopoverRef = useRef<HTMLDivElement>(null);
  const [voiceSettingsOpen, setVoiceSettingsOpen] = useState(false);

  const narration = useSpeechNarration();
  const prevNarrateRef = useRef<{ sig: string; stepCount: number }>({
    sig: '',
    stepCount: 0,
  });
  const [urduCache, setUrduCache] = useState<
    Record<string, { definitionUr: string; explanationUr: string; loading?: boolean; error?: boolean }>
  >({});
  const urduRequestedRef = useRef<Set<string>>(new Set());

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
    if (skipNextResetRef.current) {
      skipNextResetRef.current = false;
      return;
    }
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
    if (exitListSignal > 0) {
      setShowAllQuestions(false);
    }
  }, [exitListSignal]);

  // Keep unsolvedIndices synchronized when a question is solved externally (e.g. Space / Next Step)
  useEffect(() => {
    setUnsolvedIndices((prev) => {
      if (prev.size === 0) return prev;
      let changed = false;
      const next = new Set(prev);
      prev.forEach((idx) => {
        const p = problems[idx];
        if (p && p.answer?.trim() && Array.isArray(p.steps) && p.steps.length > 0) {
          next.delete(idx);
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [problems]);

  const prevBatchSigRef = useRef<string>(batchSignature);

  useEffect(() => {
    if (prevBatchSigRef.current !== batchSignature) {
      prevBatchSigRef.current = batchSignature;
      return;
    }
    setShowAllQuestions(false);
    setQuestionMenuOpen(false);
  }, [activeProblemIndex, batchSignature]);

  useEffect(() => {
    onRightListOpenChange?.(rightListOpen && problems.length > 0 && !isFullscreen);
  }, [rightListOpen, problems.length, isFullscreen, onRightListOpenChange]);

  useEffect(() => {
    onUnsolvedIndicesChange?.(unsolvedIndices);
  }, [unsolvedIndices, onUnsolvedIndicesChange]);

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

  const handleSolveGroup = async (indices: number[]) => {
    setSolveError(null);
    if (isAutoPlaying) onToggleAutoPlay();
    const targetIndices = indices.filter((i) => i >= 0 && i < problems.length);
    if (targetIndices.length === 0) return;

    // Focus the first unsolved part in the group so the user watches it solve question-wise
    const firstUnsolved =
      targetIndices.find(
        (i) =>
          unsolvedIndices.has(i) ||
          !problems[i].answer?.trim() ||
          !Array.isArray(problems[i].steps) ||
          problems[i].steps.length === 0,
      ) ?? targetIndices[0];
    focusQuestion(firstUnsolved);

    const missing: number[] = [];
    const revealable: number[] = [];
    for (const idx of targetIndices) {
      const p = problems[idx];
      if (p && p.answer?.trim() && Array.isArray(p.steps) && p.steps.length > 0) {
        revealable.push(idx);
      } else {
        missing.push(idx);
      }
    }
    if (revealable.length > 0) {
      setUnsolvedIndices((prev) => {
        const next = new Set(prev);
        revealable.forEach((i) => next.delete(i));
        return next;
      });
    }
    if (missing.length > 0 && onSolveSingleProblem) {
      const failedLabels: string[] = [];
      setSolvingProgress({ done: 0, total: missing.length });
      for (let k = 0; k < missing.length; k++) {
        const idx = missing[k];
        setSolvingIdx(idx);
        setSolvingProgress({ done: k + 1, total: missing.length });
        const ok = await onSolveSingleProblem(idx, problems[idx]);
        if (ok) {
          setUnsolvedIndices((prev) => {
            const next = new Set(prev);
            next.delete(idx);
            return next;
          });
        } else {
          failedLabels.push(parseQuestionPartLabel(problems[idx]?.questionNumber, idx).displayLabel);
        }
      }
      setSolvingIdx(null);
      setSolvingProgress(null);
      if (failedLabels.length > 0) {
        setSolveError(
          `Could not solve ${failedLabels.join(', ')}. Check wording or try again when online.`,
        );
      }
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
    if (isAutoPlaying) onToggleAutoPlay();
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
    onShowAll();
    setListFilter('all');
    if (problems.length > 1) {
      setShowAllQuestions(true);
    }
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
    }
    requestAnimationFrame(() => {
      if (isFullscreen && boardScrollRef.current) {
        boardScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (boardTopRef.current) {
        boardTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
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

  const handleDeleteQuestion = (idx: number) => {
    if (problems.length <= 1 || !onDeleteProblem) {
      handleRemoveList();
      return;
    }
    skipNextResetRef.current = true;
    setSolveError(null);
    setSolvingIdx((prev) => (prev === idx ? null : prev !== null && prev > idx ? prev - 1 : prev));
    setUnsolvedIndices((prev) => remapUnsolvedIndicesAfterDelete(prev, idx));
    onDeleteProblem(idx);
  };

  const current = problems[activeProblemIndex] || null;
  const currentIsSolved = current
    ? !unsolvedIndices.has(activeProblemIndex) &&
      Boolean(current.answer?.trim() && current.steps.length > 0)
    : false;
  const totalSteps = current && currentIsSolved ? current.steps.length : 0;
  const visibleSteps = current && currentIsSolved ? current.steps.slice(0, visibleStepCount) : [];
  const isComplete = Boolean(current && currentIsSolved && visibleStepCount >= totalSteps);

  // Close voice settings popover on outside click
  useEffect(() => {
    if (!voiceSettingsOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (voicePopoverRef.current && !voicePopoverRef.current.contains(e.target as Node)) {
        setVoiceSettingsOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [voiceSettingsOpen]);

  // Stop speech when switching questions, clearing board, or entering All view
  const activeNarrationSig = current
    ? `${activeProblemIndex}::${current.questionNumber ?? ''}::${current.question}`
    : '';
  useEffect(() => {
    if (showAllQuestions || !current) {
      narration.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAllQuestions, activeNarrationSig]);

  // Helper to key per-problem Urdu explainer translations locally (no cross-user cache)
  const getUrduCacheKey = (prob: MathSolution) =>
    `${prob.topic ?? ''}::${prob.definition ?? ''}::${prob.explanation ?? ''}`;

  const mergeUrduExplainer = (prob: MathSolution): MathSolution => {
    const key = getUrduCacheKey(prob);
    const cached = urduCache[key];
    if (!cached) return prob;
    const defUr = prob.definitionUr?.trim() || cached.definitionUr;
    const expUr = prob.explanationUr?.trim() || cached.explanationUr;
    if (!defUr && !expUr) return prob;
    return {
      ...prob,
      ...(defUr ? { definitionUr: defUr } : {}),
      ...(expUr ? { explanationUr: expUr } : {}),
    };
  };

  // Automatically fetch simple Urdu explainer whenever a topic card has English definition/explanation without Urdu text.
  // Never fires on exercise-only problems (since their definition/explanation fields are empty).
  useEffect(() => {
    if (!current) return;
    const hasEnglishExplainer = Boolean(current.definition?.trim() || current.explanation?.trim());
    if (!hasEnglishExplainer) return;
    const hasUrduAlready = Boolean(
      (current.definition?.trim() ? current.definitionUr?.trim() : true) &&
        (current.explanation?.trim() ? current.explanationUr?.trim() : true),
    );
    if (hasUrduAlready) return;

    const key = getUrduCacheKey(current);
    if (urduRequestedRef.current.has(key)) return;
    urduRequestedRef.current.add(key);

    let cancelled = false;
    setUrduCache((prev) => ({
      ...prev,
      [key]: { definitionUr: prev[key]?.definitionUr || '', explanationUr: prev[key]?.explanationUr || '', loading: true },
    }));

    fetch('/api/translate-explainer-ur', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: current.topic,
        definition: current.definition || '',
        explanation: current.explanation || '',
        keyFormula: current.keyFormula || '',
      }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Translation unavailable');
        return (await res.json()) as { definitionUr?: string; explanationUr?: string };
      })
      .then((data) => {
        if (cancelled) return;
        setUrduCache((prev) => ({
          ...prev,
          [key]: {
            definitionUr: (data.definitionUr || '').trim(),
            explanationUr: (data.explanationUr || '').trim(),
            loading: false,
            error: false,
          },
        }));
      })
      .catch(() => {
        if (cancelled) return;
        setUrduCache((prev) => ({
          ...prev,
          [key]: {
            definitionUr: '',
            explanationUr: '',
            loading: false,
            error: true,
          },
        }));
      });

    return () => {
      cancelled = true;
    };
  }, [current]);

  // Auto-narrate newly revealed steps (and Final Answer when complete) when Auto Voice is enabled
  useEffect(() => {
    const prev = prevNarrateRef.current;
    prevNarrateRef.current = { sig: activeNarrationSig, stepCount: visibleStepCount };

    if (!narration.supported || !narration.autoNarrate || showAllQuestions || !current || !currentIsSolved) {
      return;
    }
    if (prev.sig !== activeNarrationSig) {
      // Question changed while Auto Voice is on — keep quiet on step 0 unless user taps Read,
      // or speak newly revealed step immediately if opened with steps already showing.
      return;
    }
    if (visibleStepCount > prev.stepCount && visibleStepCount > 0) {
      const stepIdx = visibleStepCount - 1;
      const step = current.steps[stepIdx];
      if (!step) return;
      const segs: NarrationSegment[] = [
        {
          id: `step-${stepIdx}`,
          kind: 'step',
          stepIndex: stepIdx,
          lang: narration.voiceLang,
          text: formatStepForSpeech(step, stepIdx, narration.voiceLang),
        },
      ];
      if (visibleStepCount >= current.steps.length && current.answer?.trim()) {
        segs.push({
          id: 'answer',
          kind: 'answer',
          lang: narration.voiceLang,
          text: formatAnswerForSpeech(current, narration.voiceLang),
        });
      }
      narration.speakSequence(segs);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeNarrationSig, visibleStepCount, narration.autoNarrate, narration.voiceLang, currentIsSolved, showAllQuestions]);

  const handleToggleReadBoard = () => {
    if (!current) return;
    if (narration.isSpeaking) {
      narration.stop();
      return;
    }
    const enriched = mergeUrduExplainer(current);
    const segs = buildNarrationSegments(enriched, {
      includeQuestion: true,
      includeExplanation: true,
      visibleStepCount: currentIsSolved ? current.steps.length : 0,
      includeAnswer: Boolean(currentIsSolved && current.answer?.trim()),
      voiceLang: narration.voiceLang,
    });
    narration.speakSequence(segs);
  };

  const themeClass =
    theme === 'chalkboard' ? 'board-theme-chalkboard' : 'board-theme-whiteboard';
  const patternClass =
    pattern === 'grid' ? 'bg-grid' : pattern === 'lined' ? 'bg-lined' : '';
  const sizeClass = `board-size-${fontSize}`;

  const docTitle =
    sourceLabel ||
    (current ? resolveDisplayedTopicLabel(current.topic, selectedClass) : '') ||
    'Digi-MBS Document';

  return (
    <div
      data-testid="whiteboard-stage"
      data-fullscreen={isFullscreen ? 'true' : 'false'}
      className={
        isFullscreen
          ? `fixed inset-0 z-50 flex flex-col overflow-hidden ${theme === 'chalkboard' ? 'bg-[#1c3a2b]' : 'bg-white'}`
          : `mobile-landscape-min-h-0 flex flex-col flex-1 lg:min-h-0 min-w-0 ${theme === 'chalkboard' ? 'bg-[#1c3a2b]' : 'bg-white'}`
      }
    >
      {/* MS Word Full-Screen Title Bar */}
      {isFullscreen && (
        <div className="no-print bg-[#185abd] text-white px-3 sm:px-4 min-h-11 pt-[env(safe-area-inset-top)] flex items-center justify-between gap-2 sm:gap-3 shrink-0 shadow-sm">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 shrink-0 text-white/95" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-bold truncate">{docTitle}</span>
            <span className="hidden sm:inline text-[11px] font-medium text-blue-100 tabular-nums whitespace-nowrap">
              {problems.length > 0 ? `· ${solvedCount}/${listTotal} solved` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onToggleLandscape && (
              <button
                type="button"
                onClick={onToggleLandscape}
                aria-pressed={landscapeMode}
                aria-label={landscapeMode ? 'Exit landscape view' : 'Landscape view'}
                className="lg:hidden px-2 py-1.5 sm:py-1 rounded bg-white/15 hover:bg-white/25 text-white border border-white/30 text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{landscapeMode ? 'Portrait' : 'Landscape'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              aria-label="Exit full screen"
              className="px-2.5 sm:px-3 py-1.5 sm:py-1 rounded bg-white hover:bg-blue-50 text-[#185abd] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="sm:hidden">Exit</span>
              <span className="hidden sm:inline">Exit Full Screen</span>
            </button>
          </div>
        </div>
      )}

      {/* Authentic MS Word Ribbon Bar with Labeled Vertical Groups */}
      <div
        data-testid="board-toolbar"
        className="mobile-landscape-toolbar no-print bg-[#f3f2f1] border-b border-[#d2d0ce] px-1.5 sm:px-2 py-1.5 sm:py-1 flex flex-nowrap sm:flex-wrap items-center sm:items-stretch justify-start gap-y-1 overflow-x-auto sm:overflow-visible no-scrollbar shrink-0"
      >
        {/* Group 1: Steps */}
        <div className="word-ribbon-group !pl-0.5 shrink-0">
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={onPrevStep}
              disabled={!current || showAllQuestions || !currentIsSolved || visibleStepCount <= 0}
              className="px-2 py-1.5 sm:py-1 rounded-sm bg-white hover:bg-[#edebe9] text-[#323130] border border-[#c8c6c4] text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap transition-colors"
            >
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Prev</span>
            </button>

            <button
              type="button"
              onClick={onNextStep}
              disabled={
                !current ||
                isSolvingStep ||
                (currentIsSolved && isComplete && activeProblemIndex >= problems.length - 1)
              }
              title="Next step or solve next question (Space)"
              className="px-2.5 py-1.5 sm:py-1 rounded-sm bg-[#107c41] hover:bg-[#0b6a35] text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap transition-colors"
            >
              {isSolvingStep ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Solving…</span>
                </>
              ) : (
                <>
                  <span>
                    {currentIsSolved && isComplete && activeProblemIndex < problems.length - 1
                      ? 'Next Q'
                      : 'Next Step'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleAutoPlay}
              disabled={!current || showAllQuestions || !currentIsSolved || totalSteps === 0}
              className="px-2 py-1.5 sm:py-1 rounded-sm bg-[#185abd] hover:bg-[#144a9e] text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap transition-colors"
            >
              {isAutoPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onShowAll}
              disabled={!current || showAllQuestions || !currentIsSolved || isComplete}
              className="px-2 py-1.5 sm:py-1 rounded-sm bg-white hover:bg-[#edebe9] text-[#323130] border border-[#c8c6c4] text-xs font-semibold disabled:opacity-40 whitespace-nowrap transition-colors"
            >
              Show All
            </button>

            <button
              type="button"
              onClick={onReplay}
              disabled={!current || showAllQuestions || totalSteps === 0 || visibleStepCount <= 0}
              className="px-2 sm:px-1.5 py-1.5 sm:py-1 rounded-sm bg-white hover:bg-[#edebe9] text-[#323130] border border-[#c8c6c4] text-xs font-semibold inline-flex items-center disabled:opacity-40 whitespace-nowrap transition-colors"
              title="Replay steps"
              aria-label="Replay steps"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <span className="word-ribbon-label hidden sm:block">Steps</span>
        </div>

        {/* Group 2: Page Style */}
        <div className="word-ribbon-group shrink-0">
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1">
            <div className="inline-flex rounded-sm border border-[#c8c6c4] overflow-hidden bg-white text-xs font-medium">
              <button
                type="button"
                onClick={() => onChangeTheme('whiteboard')}
                aria-label="Whiteboard theme"
                title="Word Page"
                className={`px-2 py-1.5 sm:py-1 transition-colors whitespace-nowrap ${
                  theme === 'whiteboard'
                    ? 'bg-[#c7e0f4] text-[#0f4799] font-semibold'
                    : 'text-[#323130] hover:bg-[#f3f2f1]'
                }`}
              >
                White
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('chalkboard')}
                aria-label="Chalkboard theme"
                title="Chalkboard"
                className={`px-2 py-1.5 sm:py-1 border-l border-[#c8c6c4] transition-colors whitespace-nowrap ${
                  theme === 'chalkboard'
                    ? 'bg-emerald-900 text-white font-semibold'
                    : 'text-[#323130] hover:bg-[#f3f2f1]'
                }`}
              >
                Chalk
              </button>
            </div>

            <div className="inline-flex rounded-sm border border-[#c8c6c4] overflow-hidden bg-white text-xs font-medium">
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
                  className={`px-2 sm:px-1.5 py-1.5 sm:py-1 transition-colors whitespace-nowrap ${
                    idx > 0 ? 'border-l border-[#c8c6c4]' : ''
                  } ${
                    pattern === p.id
                      ? 'bg-[#c7e0f4] text-[#0f4799] font-semibold'
                      : 'text-[#323130] hover:bg-[#f3f2f1]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <span className="word-ribbon-label hidden sm:block">Page</span>
        </div>

        {/* Group 3: Font */}
        <div className="word-ribbon-group shrink-0">
          <div
            className="inline-flex rounded-sm border border-[#c8c6c4] overflow-hidden bg-white text-xs font-semibold"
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
                className={`px-2 py-1.5 sm:py-1 transition-colors whitespace-nowrap ${
                  idx > 0 ? 'border-l border-[#c8c6c4]' : ''
                } ${
                  fontSize === s.id
                    ? 'bg-[#c7e0f4] text-[#0f4799]'
                    : 'text-[#323130] hover:bg-[#f3f2f1]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <span className="word-ribbon-label hidden sm:block">Font</span>
        </div>

        {/* Group 3b: Voice Narration */}
        <div className="word-ribbon-group shrink-0 relative" ref={voicePopoverRef}>
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1">
            <button
              type="button"
              data-testid="voice-read-btn"
              onClick={handleToggleReadBoard}
              disabled={!current || showAllQuestions}
              aria-label={narration.isSpeaking ? 'Stop voice' : 'Voice — speak aloud'}
              title={narration.isSpeaking ? 'Stop voice narration' : 'Click Voice to speak aloud'}
              className={`px-2.5 py-1.5 sm:py-1 rounded-sm border text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap transition-colors ${
                narration.isSpeaking
                  ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700'
                  : 'bg-[#185abd] hover:bg-[#144a9e] text-white border-[#144a9e]'
              }`}
            >
              {narration.isSpeaking ? (
                <>
                  <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Voice</span>
                </>
              )}
            </button>

            <VoiceLangToggle
              voiceLang={narration.voiceLang}
              onChange={narration.setVoiceLang}
              testId="voice-lang-selector"
            />

              {narration.isSpeaking && (
                <button
                  type="button"
                  data-testid="voice-pause-btn"
                  onClick={narration.isPaused ? narration.resume : narration.pause}
                  aria-label={narration.isPaused ? 'Resume narration' : 'Pause narration'}
                  className="px-2 py-1.5 sm:py-1 rounded-sm bg-white hover:bg-[#edebe9] text-[#323130] border border-[#c8c6c4] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                >
                  {narration.isPaused ? (
                    <>
                      <Play className="w-3 h-3" aria-hidden="true" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3 h-3" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                data-testid="voice-auto-btn"
                onClick={() => narration.setAutoNarrate(!narration.autoNarrate)}
                aria-pressed={narration.autoNarrate}
                title={
                  narration.autoNarrate
                    ? 'Auto-play speech is allowed — click to turn off'
                    : 'Auto-play speech is off until you allow it'
                }
                className={`px-2 py-1.5 sm:py-1 rounded-sm border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                  narration.autoNarrate
                    ? 'bg-[#c7e0f4] text-[#0f4799] border-[#185abd]/60'
                    : 'bg-white hover:bg-[#edebe9] text-[#323130] border-[#c8c6c4]'
                }`}
              >
                {narration.autoNarrate ? (
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
                )}
                <span>{narration.autoNarrate ? 'Auto On' : 'Allow Auto'}</span>
              </button>

              <button
                type="button"
                data-testid="voice-settings-btn"
                onClick={() => setVoiceSettingsOpen((v) => !v)}
                aria-expanded={voiceSettingsOpen}
                aria-label="Voice narration settings"
                title="Narration speed & voice"
                className={`px-1.5 py-1.5 sm:py-1 rounded-sm border text-xs font-semibold inline-flex items-center whitespace-nowrap transition-colors ${
                  voiceSettingsOpen
                    ? 'bg-[#c7e0f4] text-[#0f4799] border-[#185abd]/60'
                    : 'bg-white hover:bg-[#edebe9] text-[#323130] border-[#c8c6c4]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <span className="word-ribbon-label hidden sm:block">Voice</span>

            {voiceSettingsOpen && (
              <div
                data-testid="voice-settings-popover"
                className="fixed sm:absolute left-2 right-2 sm:left-auto sm:right-0 top-14 sm:top-full sm:mt-1.5 z-[90] sm:w-64 rounded-md border border-slate-300 bg-white shadow-xl p-3 space-y-2.5 text-xs font-sans text-slate-800"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                  <span className="font-bold text-slate-900">Voice Narration</span>
                  <span className="text-[11px] font-semibold text-[#0f4799] tabular-nums">
                    {narration.rate}×
                  </span>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 block">Voice Language</span>
                  <VoiceLangToggle
                    voiceLang={narration.voiceLang}
                    onChange={narration.setVoiceLang}
                    testId="voice-settings-lang-selector"
                  />
                  {narration.voiceLang === 'ur' && !narration.urduVoiceAvailable && (
                    <p className="text-[10.5px] text-amber-700 leading-snug pt-0.5">
                      No Urdu voice is installed on this browser yet; your device may read Urdu using its default voice.
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600">Speaking Speed</span>
                  <div className="grid grid-cols-5 gap-1">
                    {[0.75, 0.9, 1, 1.15, 1.35].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => narration.setRate(spd)}
                        className={`py-1 rounded text-[11px] font-semibold border transition-colors ${
                          Math.abs(narration.rate - spd) < 0.06
                            ? 'bg-[#185abd] text-white border-[#185abd]'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {spd}×
                      </button>
                    ))}
                  </div>
                </div>

                {narration.voices.length > 0 && (
                  <div className="space-y-1">
                    <label htmlFor="board-voice-select" className="text-[11px] font-semibold text-slate-600 block">
                      Voice
                    </label>
                    <select
                      id="board-voice-select"
                      value={narration.voiceURI || ''}
                      onChange={(e) => narration.setVoiceURI(e.target.value || null)}
                      className="w-full h-8 px-2 rounded border border-slate-300 bg-white text-[11px] text-slate-800 focus:outline-none focus:border-[#185abd]"
                    >
                      <option value="">Auto (English / Urdu)</option>
                      {narration.voices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <p className="text-[10.5px] text-slate-500 leading-snug">
                  Turn on <strong>Auto</strong> to speak each step as you press Space or Next Step.
                </p>
              </div>
            )}
          </div>

        {/* Group 4: View & Document */}
        <div className="word-ribbon-group shrink-0">
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setRightListOpen((v) => !v)}
              disabled={problems.length === 0}
              aria-pressed={rightListOpen}
              aria-label={rightListOpen ? 'Hide question list' : 'Show question list'}
              className={`px-2 py-1.5 sm:py-1 rounded-sm border text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap transition-colors ${
                rightListOpen
                  ? 'bg-[#c7e0f4] text-[#0f4799] border-[#185abd]/50'
                  : 'bg-white hover:bg-[#edebe9] text-[#323130] border-[#c8c6c4]'
              }`}
            >
              <PanelLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                List{problems.length > 0 ? ` (${problems.length})` : ''}
              </span>
            </button>

            {onToggleLandscape && (
              <button
                type="button"
                data-testid="board-landscape-btn"
                onClick={onToggleLandscape}
                aria-pressed={landscapeMode}
                aria-label={landscapeMode ? 'Exit landscape view' : 'Mobile landscape view'}
                title={landscapeMode ? 'Exit landscape view' : 'Mobile landscape view'}
                className={`lg:hidden px-2 py-1.5 sm:py-1 rounded-sm border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                  landscapeMode
                    ? 'bg-[#185abd] text-white border-[#185abd]'
                    : 'bg-white hover:bg-[#edebe9] text-[#185abd] border-[#c8c6c4]'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{landscapeMode ? 'Portrait' : 'Landscape'}</span>
              </button>
            )}

            {!isFullscreen && (
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                aria-pressed={false}
                aria-label="Full screen board"
                title="Full screen board"
                className="px-2 py-1.5 sm:py-1 rounded-sm border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors bg-white hover:bg-[#edebe9] text-[#185abd] border-[#c8c6c4]"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Full</span>
              </button>
            )}

            {onSaveToMyDocuments && problems.length > 0 && (
              <button
                type="button"
                data-testid="save-to-my-docs-btn"
                onClick={() => {
                  const ok = onSaveToMyDocuments();
                  if (ok) {
                    setSavedToDocs(true);
                    window.setTimeout(() => setSavedToDocs(false), 2200);
                  }
                }}
                aria-label="Save current questions to My Documents"
                title="Save to My Documents"
                className={`px-2 py-1.5 sm:py-1 rounded-sm border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                  savedToDocs
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : 'bg-white hover:bg-[#edebe9] text-[#185abd] border-[#c8c6c4]'
                }`}
              >
                {savedToDocs ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{savedToDocs ? 'Saved' : 'Save'}</span>
              </button>
            )}

            <button
              type="button"
              data-testid="delete-all-data-btn"
              onClick={() => {
                handleRemoveList();
                onDeleteAll?.();
              }}
              disabled={!current && !isLoading && !canDeleteAll}
              aria-label="Delete input and output data"
              title="Delete input and output data"
              className="px-2.5 py-1.5 sm:py-1 rounded-sm bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>
          </div>
          <span className="word-ribbon-label mobile-landscape-ribbon-label hidden sm:block">View</span>
        </div>
      </div>

      {/* Open Borderless Full-Width Board Canvas */}
      <div
        ref={boardScrollRef}
        className={`mobile-landscape-min-h-0 flex-1 lg:min-h-0 overflow-y-auto p-0 ${
          theme === 'chalkboard' ? 'bg-[#1c3a2b]' : 'bg-white'
        }`}
      >
        <div
          className={
            showRightSidebar
              ? isFullscreen
                ? 'mobile-landscape-board-split grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)] items-stretch min-h-full'
                : 'mobile-landscape-board-split grid grid-cols-1 xl:grid-cols-[260px_minmax(0,1fr)] items-stretch min-h-full'
              : 'min-w-0 min-h-full flex flex-col'
          }
        >
        <div
          className={
            showRightSidebar
              ? isFullscreen
                ? 'mobile-landscape-board-col min-w-0 order-1 lg:order-2 flex flex-col'
                : 'mobile-landscape-board-col min-w-0 order-1 xl:order-2 flex flex-col'
              : 'min-w-0 flex-1 flex flex-col'
          }
        >
        <div
          className={`${themeClass} ${!showAllQuestions && current && !currentIsSolved ? 'print:hidden' : ''} w-full flex-1 flex flex-col`}
        >
          {/* Flush Borderless Horizontal Ruler */}
          {theme === 'whiteboard' && (
            <div
              className="word-ruler-bar no-print hidden md:flex border-b border-[#e5e7eb] border-t-0 border-x-0 rounded-none"
              aria-hidden="true"
            >
              <div className="w-6 md:w-8 shrink-0 h-full bg-[#f3f2f1] flex items-center justify-center">
                <span className="w-1.5 h-1.5 border-l border-b border-[#605e5c] -rotate-45 translate-y-[-1px]" />
              </div>
              <div className="word-ruler-track flex-1 flex items-center text-[10px] font-sans text-[#605e5c] tabular-nums !border-y-0">
                {[1, 2, 3, 4, 5, 6].map((inch) => (
                  <div
                    key={inch}
                    className="relative flex-1 h-full flex items-center justify-end"
                  >
                    <span className="absolute left-1/4 top-1/2 -translate-y-1/2 w-px h-1.5 bg-[#a19f9d]" />
                    <span className="absolute left-1/2 top-1/2 -translate-y-1/2 w-px h-2.5 bg-[#8a8886]" />
                    <span className="absolute left-3/4 top-1/2 -translate-y-1/2 w-px h-1.5 bg-[#a19f9d]" />
                    {inch < 6 && (
                      <span className="pr-1 leading-none bg-white z-[1] relative translate-x-1.5">
                        {inch}
                      </span>
                    )}
                    {inch < 6 && (
                      <span className="absolute right-0 bottom-0 w-px h-2 bg-[#605e5c]" />
                    )}
                  </div>
                ))}
              </div>
              <div className="w-6 md:w-8 shrink-0 h-full bg-[#f3f2f1]" />
            </div>
          )}

          <div ref={boardTopRef} className="board-frame flex-1 scroll-mt-16">
            <div
              data-testid="board-surface"
              className={`board-surface ${patternClass} ${sizeClass} px-4 py-4 sm:px-8 sm:py-5 md:px-10 md:py-6 font-hand`}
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
              <div
                data-testid="empty-board-quickstart"
                className="flex flex-col items-center justify-center text-center py-8 sm:py-14 px-2 font-sans max-w-2xl mx-auto"
              >
                <span className="w-12 h-12 rounded-2xl bg-[#185abd]/10 text-[#185abd] inline-flex items-center justify-center mb-3">
                  <BookOpen className="w-6 h-6" aria-hidden="true" />
                </span>
                <h2 className="font-display text-lg sm:text-2xl font-bold tracking-tight">
                  Ready to Solve &amp; Learn
                </h2>
                <p className="text-xs sm:text-sm opacity-75 mt-1 max-w-md leading-relaxed">
                  Upload any PDF, MS Word file, image, or camera scan — or jump straight into a topic, formula sheet, or practice set.
                </p>

                {onQuickAction && (
                  <div className="mt-5 w-full grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-left">
                    <button
                      type="button"
                      data-testid="quickstart-upload-btn"
                      onClick={() => onQuickAction('upload')}
                      className="min-h-[68px] p-3 rounded-xl border border-blue-200 bg-white/95 hover:bg-blue-50 active:scale-[0.99] text-slate-900 shadow-xs transition flex flex-col justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#185abd]"
                    >
                      <span className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#185abd]">
                        <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Upload File</span>
                      </span>
                      <span className="text-[11px] text-slate-500 leading-snug">
                        PDF, Word, Text, Photo
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid="quickstart-camera-btn"
                      onClick={() => onQuickAction('camera')}
                      className="min-h-[68px] p-3 rounded-xl border border-emerald-200 bg-white/95 hover:bg-emerald-50 active:scale-[0.99] text-slate-900 shadow-xs transition flex flex-col justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                    >
                      <span className="flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-700">
                        <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Scan Camera</span>
                      </span>
                      <span className="text-[11px] text-slate-500 leading-snug">
                        Snap a textbook page
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid="quickstart-solver-btn"
                      onClick={() => onQuickAction('solver')}
                      className="min-h-[68px] p-3 rounded-xl border border-slate-200 bg-white/95 hover:bg-slate-50 active:scale-[0.99] text-slate-900 shadow-xs transition flex flex-col justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#185abd]"
                    >
                      <span className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-800">
                        <Calculator className="w-4 h-4 shrink-0 text-[#185abd]" aria-hidden="true" />
                        <span>Type &amp; Solve</span>
                      </span>
                      <span className="text-[11px] text-slate-500 leading-snug">
                        Step-by-step solver
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid="quickstart-reader-btn"
                      onClick={() => onQuickAction('reader')}
                      className="min-h-[68px] p-3 rounded-xl border border-slate-200 bg-white/95 hover:bg-indigo-50/70 active:scale-[0.99] text-slate-900 shadow-xs transition flex flex-col justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    >
                      <span className="flex items-center gap-2 text-xs sm:text-sm font-bold text-indigo-700">
                        <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Book Reader</span>
                      </span>
                      <span className="text-[11px] text-slate-500 leading-snug">
                        Chapters &amp; exercises
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid="quickstart-topics-btn"
                      onClick={() => onQuickAction('topics')}
                      className="min-h-[68px] p-3 rounded-xl border border-slate-200 bg-white/95 hover:bg-blue-50/70 active:scale-[0.99] text-slate-900 shadow-xs transition flex flex-col justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#185abd]"
                    >
                      <span className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#185abd]">
                        <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Topics &amp; Theory</span>
                      </span>
                      <span className="text-[11px] text-slate-500 leading-snug">
                        Formulas &amp; Q&amp;A notes
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid="quickstart-practice-btn"
                      onClick={() => onQuickAction('practice')}
                      className="min-h-[68px] p-3 rounded-xl border border-slate-200 bg-white/95 hover:bg-amber-50/70 active:scale-[0.99] text-slate-900 shadow-xs transition flex flex-col justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
                    >
                      <span className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-800">
                        <CheckSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Practice Sets</span>
                      </span>
                      <span className="text-[11px] text-slate-500 leading-snug">
                        Quiz &amp; verify answers
                      </span>
                    </button>
                  </div>
                )}

                {onQuickAction && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      data-testid="quickstart-docs-btn"
                      onClick={() => onQuickAction('docs')}
                      className="px-3 py-1.5 rounded-lg border border-slate-300/80 bg-white/90 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                      <span>My Documents{myDocsCount > 0 ? ` (${myDocsCount})` : ''}</span>
                    </button>

                    <button
                      type="button"
                      data-testid="quickstart-guide-btn"
                      onClick={() => onQuickAction('guide')}
                      className="px-3 py-1.5 rounded-lg border border-slate-300/80 bg-white/90 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <HelpCircle className="w-3.5 h-3.5 text-[#185abd]" aria-hidden="true" />
                      <span>Quick Guide &amp; Shortcuts</span>
                    </button>
                  </div>
                )}

                <p className="hidden lg:block mt-3 text-[11px] opacity-65">
                  Windows tip: Drag &amp; drop files anywhere on this window, or press <kbd className="px-1 py-0.5 rounded border border-current/25 font-mono text-[10px]">?</kbd> for keyboard shortcuts.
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
                  className="flex flex-wrap items-center justify-start gap-2 pb-3 border-b border-dashed border-current/20"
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
                      onSolveGroup={(indices) => void handleSolveGroup(indices)}
                      onSolveAll={() => void handleSolveAll()}
                    />
                    {problems.length === 1 ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1 rounded-md bg-blue-700 text-white text-xs font-sans font-bold tracking-wide whitespace-nowrap">
                          {parseQuestionPartLabel(current.questionNumber, 0).displayLabel}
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
                        <button
                          type="button"
                          data-testid="solve-all-qs-btn"
                          onClick={() => void handleSolveAll()}
                          disabled={solvingIdx !== null || solvingProgress !== null}
                          className="no-print px-2.5 py-1 rounded-lg text-xs font-sans font-bold bg-[#107c41] hover:bg-[#0b6a35] text-white inline-flex items-center gap-1 transition-colors disabled:opacity-50 whitespace-nowrap"
                        >
                          <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Solve All Qs</span>
                        </button>
                        <button
                          type="button"
                          data-testid="delete-active-q-btn"
                          onClick={handleRemoveList}
                          aria-label="Delete question from output"
                          title="Delete question"
                          className="no-print px-2.5 py-1 rounded-lg text-xs font-sans font-semibold border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          data-testid="solve-all-qs-btn"
                          onClick={() => void handleSolveAll()}
                          disabled={solvingIdx !== null || solvingProgress !== null}
                          className="no-print px-2.5 py-1 rounded-lg text-xs font-sans font-bold bg-[#107c41] hover:bg-[#0b6a35] text-white inline-flex items-center gap-1 transition-colors disabled:opacity-50 whitespace-nowrap"
                        >
                          {solvingProgress ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                              <span>
                                Solving {solvingProgress.done}/{solvingProgress.total}...
                              </span>
                            </>
                          ) : (
                            <>
                              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Solve All Qs</span>
                            </>
                          )}
                        </button>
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
                        {!showAllQuestions && onDeleteProblem && (
                          <button
                            type="button"
                            data-testid="delete-active-q-btn"
                            onClick={() => handleDeleteQuestion(activeProblemIndex)}
                            aria-label="Delete current question"
                            title="Delete current question"
                            className="no-print px-2.5 py-1 rounded-lg text-xs font-sans font-semibold border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Delete Q</span>
                          </button>
                        )}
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
                        title="Previous question (←)"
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
                        title="Next question (→)"
                        className="px-2 py-1 rounded-lg bg-white/90 hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-sans font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        <span>Next Q</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                {narration.error && (
                  <div className="no-print rounded-lg px-3 py-2 bg-amber-50 border border-amber-200 text-amber-900 text-xs font-sans font-medium flex items-center justify-between gap-2">
                    <span>{narration.error}</span>
                    <button
                      type="button"
                      onClick={narration.clearError}
                      className="text-[11px] font-bold hover:underline shrink-0"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {solveError && (
                  <div className="no-print rounded-lg px-3 py-2 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-sans font-medium">
                    {solveError}
                  </div>
                )}

                {showAllQuestions ? (
                  <div data-testid="all-questions-list" className="space-y-6 pt-1">
                    {visibleListItems.map(({ index: pIdx, problem: prob, solved }, pos) => {
                      const prevExercise = pos > 0 ? (visibleListItems[pos - 1].problem.exercise || '').trim() : '';
                      const thisExercise = (prob.exercise || '').trim();
                      const showExerciseHeader = Boolean(thisExercise && thisExercise !== prevExercise);
                      const parsedCur = parseQuestionPartLabel(prob.questionNumber, pIdx);
                      const prevItem = pos > 0 ? visibleListItems[pos - 1] : null;
                      const prevParsed = prevItem
                        ? parseQuestionPartLabel(prevItem.problem.questionNumber, prevItem.index)
                        : null;
                      const startsParentGroup =
                        parsedCur.isPart &&
                        (showExerciseHeader ||
                          !prevParsed ||
                          prevParsed.parentKey !== parsedCur.parentKey);
                      const parentSiblings = startsParentGroup
                        ? visibleListItems.filter((it) => {
                            if ((it.problem.exercise || '').trim() !== thisExercise) return false;
                            return (
                              parseQuestionPartLabel(it.problem.questionNumber, it.index)
                                .parentKey === parsedCur.parentKey
                            );
                          })
                        : [];
                      const parentSolvedCount = parentSiblings.filter((it) => it.solved).length;
                      return (
                      <div key={`all-q-wrap-${pIdx}`} className="space-y-4">
                        {showExerciseHeader && (
                          <div
                            data-testid="board-exercise-section-header"
                            className={`px-3.5 py-2 rounded-lg font-sans font-bold text-sm flex items-center gap-2 ${
                              theme === 'chalkboard'
                                ? 'bg-amber-400/20 text-amber-200 border border-amber-300/40'
                                : 'bg-[#185abd] text-white'
                            }`}
                          >
                            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{thisExercise}</span>
                          </div>
                        )}
                        {startsParentGroup && parentSiblings.length > 0 && (
                          <div
                            data-testid={`board-parent-header-${parsedCur.parentLabel}`}
                            className={`px-3 py-1.5 rounded-md font-sans text-xs flex flex-wrap items-center justify-between gap-2 border ${
                              theme === 'chalkboard'
                                ? 'bg-white/10 border-white/20 text-white'
                                : 'bg-slate-100 border-slate-200 text-slate-900'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                const firstTarget =
                                  parentSiblings.find((it) => !it.solved)?.index ??
                                  parentSiblings[0].index;
                                focusQuestion(firstTarget);
                              }}
                              title={`Show ${parsedCur.parentLabel} on board`}
                              className="flex items-center gap-2 text-left hover:opacity-85 transition-opacity"
                            >
                              <span className="px-2 py-0.5 rounded bg-slate-800 text-white font-bold">
                                {parsedCur.parentLabel}
                              </span>
                              <span className="font-semibold opacity-80 tabular-nums">
                                {parentSiblings.length} {parentSiblings.length === 1 ? 'part' : 'parts'} · {parentSolvedCount}/{parentSiblings.length} solved
                              </span>
                            </button>
                            {parentSolvedCount < parentSiblings.length && (
                              <button
                                type="button"
                                disabled={solvingIdx !== null || solvingProgress !== null}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleSolveGroup(parentSiblings.map((it) => it.index));
                                }}
                                className="no-print px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-45 whitespace-nowrap"
                              >
                                <Zap className="w-3 h-3" aria-hidden="true" />
                                <span>Solve {parsedCur.parentLabel}</span>
                              </button>
                            )}
                          </div>
                        )}
                      <div
                        id={`list-q-${pIdx}`}
                        className={`scroll-mt-24 pb-6 border-b border-dashed border-current/25 last:border-b-0 last:pb-0 space-y-3 ${solved ? '' : 'print:hidden'} ${parsedCur.isPart ? 'pl-3 sm:pl-5 border-l-2 border-l-blue-200/80' : ''}`}
                      >
                        <div className="flex flex-wrap items-center justify-start gap-2">
                          <button
                            type="button"
                            onClick={() => focusQuestion(pIdx)}
                            title={`Show ${parsedCur.displayLabel} on board`}
                            className="flex flex-wrap items-baseline gap-2 text-left hover:opacity-85 transition-opacity cursor-pointer"
                          >
                            <span
                              className={`px-2.5 py-0.5 rounded-md text-white text-xs font-sans font-bold whitespace-nowrap ${
                                solved ? 'bg-blue-700' : 'bg-amber-600'
                              }`}
                            >
                              {parsedCur.displayLabel}
                            </span>
                            {!(thisExercise && prob.kind !== 'topic') && (
                              <span className="text-xs font-sans font-semibold opacity-75">
                                {resolveDisplayedTopicLabel(prob.topic, selectedClass)}
                              </span>
                            )}
                            <span
                              className={`text-[11px] font-sans font-bold px-2 py-0.5 rounded border ${
                                solved
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {solved ? 'Solved' : 'Unsolved'}
                            </span>
                          </button>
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
                          {onDeleteProblem && (
                            <button
                              type="button"
                              data-testid={`delete-all-q-${pIdx}`}
                              onClick={() => handleDeleteQuestion(pIdx)}
                              aria-label={`Delete ${prob.questionNumber || `Q${pIdx + 1}`}`}
                              title="Delete question"
                              className="no-print px-2 py-1 rounded-md text-xs font-sans font-semibold border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                        {(prob.definition || prob.explanation || prob.definitionUr || prob.explanationUr || prob.keyFormula) && (() => {
                          const enrichedProb = mergeUrduExplainer(prob);
                          const probDefUr = enrichedProb.definitionUr?.trim() || '';
                          const probExpUr = enrichedProb.explanationUr?.trim() || '';
                          return (
                          <div
                            className={`rounded-sm px-4 py-3 font-sans text-xs sm:text-sm space-y-2 border ${
                              theme === 'chalkboard'
                                ? 'bg-white/10 border-amber-300/40 text-slate-100'
                                : 'bg-[#f3f6fb] border-[#c7d7ef] text-[#201f1e]'
                            }`}
                          >
                            {narration.supported && (
                              <div className="no-print flex items-center justify-end gap-1.5 flex-wrap">
                                <VoiceLangToggle
                                  voiceLang={narration.voiceLang}
                                  onChange={narration.setVoiceLang}
                                  compact
                                  dark={theme === 'chalkboard'}
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const key = `all-exp-${pIdx}`;
                                    if (narration.activeTargetKey === key && narration.isSpeaking) {
                                      narration.stop();
                                    } else {
                                      narration.speakText(
                                        formatExplanationForSpeech(enrichedProb, narration.voiceLang),
                                        key,
                                        narration.voiceLang,
                                      );
                                    }
                                  }}
                                  className="px-2 py-0.5 rounded border border-blue-200 bg-white/90 hover:bg-blue-50 text-[#0f4799] text-[11px] font-semibold inline-flex items-center gap-1"
                                >
                                  {narration.activeTargetKey === `all-exp-${pIdx}` && narration.isSpeaking ? (
                                    <>
                                      <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                                      <span>Stop</span>
                                    </>
                                  ) : (
                                    <>
                                      <Volume2 className="w-3 h-3" aria-hidden="true" />
                                      <span>Listen</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                            {prob.definition && (
                              <div className="leading-relaxed">
                                <span className="font-bold">Definition: </span>
                                <MathText text={prob.definition} />
                              </div>
                            )}
                            {prob.explanation && (
                              <div className="leading-relaxed opacity-95">
                                <span className="font-bold">Easy Way to Understand: </span>
                                <MathText text={prob.explanation} />
                              </div>
                            )}
                            {(probDefUr || probExpUr) && (
                              <div
                                dir="rtl"
                                lang="ur"
                                className={`font-urdu rounded px-3 py-2 space-y-1.5 border ${
                                  theme === 'chalkboard'
                                    ? 'bg-emerald-950/35 border-emerald-400/30 text-emerald-50'
                                    : 'bg-emerald-50/75 border-emerald-200/80 text-slate-900'
                                }`}
                              >
                                {probDefUr && (
                                  <div className="text-sm sm:text-[15px]">
                                    <span className={`font-bold ${theme === 'chalkboard' ? 'text-emerald-200' : 'text-emerald-900'}`}>
                                      تعریف:{' '}
                                    </span>
                                    <span>{probDefUr}</span>
                                  </div>
                                )}
                                {probExpUr && (
                                  <div className="text-sm sm:text-[15px]">
                                    <span className={`font-bold ${theme === 'chalkboard' ? 'text-emerald-200' : 'text-emerald-900'}`}>
                                      آسان وضاحت:{' '}
                                    </span>
                                    <span>{probExpUr}</span>
                                  </div>
                                )}
                              </div>
                            )}
                            {prob.keyFormula && (
                              <div className="pt-1 leading-loose font-math font-semibold">
                                <span className="font-sans font-bold">Key Formula: </span>
                                <MathText text={prob.keyFormula} />
                              </div>
                            )}
                          </div>
                          );
                        })()}
                        <button
                          type="button"
                          onClick={() => focusQuestion(pIdx)}
                          title={`Open ${parsedCur.displayLabel} on board`}
                          className="question-ink w-full text-left flex flex-wrap items-baseline gap-2 leading-loose rounded px-1 -mx-1 hover:bg-rose-500/5 transition-colors cursor-pointer"
                        >
                          <span className="font-bold">
                            {prob.kind === 'topic' ? 'Easy Example:' : parsedCur.displayLabel}
                          </span>
                          <span className="marker-underline font-bold">
                            <MathText
                              text={
                                prob.kind === 'topic'
                                  ? prob.question.replace(/^(?:for\s+example|example|ex|e\.g\.)\s*[:\-–]?\s*/i, '')
                                  : stripLeadingQuestionPartPrefix(prob.questionNumber, prob.question, pIdx)
                              }
                            />
                          </span>
                        </button>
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
                            <div className="solution-ink font-bold underline decoration-2 underline-offset-4 pt-1">
                              Solution:
                            </div>
                            <div className="solution-ink flex flex-col gap-3 pl-1 sm:pl-4">
                              {prob.steps.map((step, sIdx) => (
                                <div
                                  key={`all-q-${pIdx}-s-${sIdx}`}
                                  className="step-row grid grid-cols-1 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-2 md:gap-6 items-center py-2 px-2.5"
                                >
                                  <div className="solution-ink font-math-book flex items-center gap-2 sm:gap-3 font-semibold break-words leading-loose">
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
                                  <StepNoteBilingual
                                    step={step}
                                    className="font-sans text-xs sm:text-sm py-0.5 leading-relaxed opacity-90"
                                    style={{ color: 'var(--board-note)' }}
                                  />
                                </div>
                              ))}
                            </div>
                            <div className="pt-1">
                              <div className="answer-box inline-block px-4 py-2.5 max-w-full leading-loose">
                                <span className="text-xs font-sans font-semibold opacity-80 mr-2">
                                  Answer:
                                </span>
                                <span className="font-math-book font-semibold">
                                  <MathText text={prob.answer} />
                                </span>
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="rounded-lg border border-dashed border-amber-400 bg-amber-50/80 px-4 py-3 font-sans text-xs sm:text-sm text-amber-900 flex flex-wrap items-center justify-start gap-2">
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
                      </div>
                      );
                    })}
                  </div>
                ) : (
                  <>
                    <div className="pb-3 border-b border-dashed border-current/20">
                      <div className="flex flex-wrap items-center justify-start gap-2 mb-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {current.exercise && (
                            <span
                              data-testid="active-exercise-badge"
                              className={`px-2 py-0.5 rounded text-xs font-sans font-bold tracking-wide whitespace-nowrap inline-flex items-center gap-1 ${
                                theme === 'chalkboard'
                                  ? 'bg-amber-300/20 text-amber-200 border border-amber-300/40'
                                  : 'bg-blue-50 text-[#185abd] border border-blue-200'
                              }`}
                            >
                              <BookOpen className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>{current.exercise}</span>
                            </span>
                          )}
                          {current.kind === 'topic' && (
                            <span
                              data-testid="active-theory-badge"
                              className={`px-2 py-0.5 rounded text-xs font-sans font-bold tracking-wide whitespace-nowrap ${
                                theme === 'chalkboard'
                                  ? 'bg-emerald-300/20 text-emerald-200 border border-emerald-300/40'
                                  : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                              }`}
                            >
                              Definition / Theory
                            </span>
                          )}
                          {(problems.length > 1 || hasExerciseGroups(problems)) && (
                            <span
                              data-testid="active-question-badge"
                              className="px-2 py-0.5 rounded bg-[#185abd] text-white text-xs font-sans font-bold tracking-wide whitespace-nowrap"
                            >
                              {parseQuestionPartLabel(current.questionNumber, activeProblemIndex).displayLabel}
                            </span>
                          )}
                          {!(Boolean((current.exercise || '').trim()) && current.kind !== 'topic') && (
                            <div className="text-xs sm:text-sm font-sans font-semibold opacity-75">
                              {resolveDisplayedTopicLabel(current.topic, selectedClass)}
                            </div>
                          )}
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
                      {(() => {
                        const thisExercise = (current.exercise || '').trim();
                        const indexedSameEx = problems
                          .map((prob, idx) => ({ prob, idx }))
                          .filter((e) => (e.prob.exercise || '').trim() === thisExercise);
                        const activeGroups = groupByQuestionParent(
                          indexedSameEx,
                          (e) => e.prob.questionNumber,
                          (e) => e.idx,
                        );
                        const myGroup = activeGroups.find(
                          (g) =>
                            g.hasParts &&
                            g.entries.length > 1 &&
                            g.entries.some((e) => e.item.idx === activeProblemIndex),
                        );
                        if (!myGroup) return null;
                        const groupIndices = myGroup.entries.map((e) => e.item.idx);
                        const groupSolved = myGroup.entries.filter(
                          (e) =>
                            !unsolvedIndices.has(e.item.idx) &&
                            Boolean(
                              e.item.prob.answer?.trim() &&
                                Array.isArray(e.item.prob.steps) &&
                                e.item.prob.steps.length > 0,
                            ),
                        ).length;
                        return (
                          <div
                            data-testid="active-question-parts-bar"
                            className={`no-print my-2 px-3 py-1.5 rounded-md border flex flex-wrap items-center gap-1.5 font-sans text-xs ${
                              theme === 'chalkboard'
                                ? 'bg-white/10 border-white/20 text-white'
                                : 'bg-slate-50 border-slate-200 text-slate-800'
                            }`}
                          >
                            <span className="font-bold mr-1">Parts of {myGroup.parentLabel}:</span>
                            {myGroup.entries.map((entry) => {
                              const isHere = entry.item.idx === activeProblemIndex;
                              const pSolved =
                                !unsolvedIndices.has(entry.item.idx) &&
                                Boolean(
                                  entry.item.prob.answer?.trim() &&
                                    Array.isArray(entry.item.prob.steps) &&
                                    entry.item.prob.steps.length > 0,
                                );
                              return (
                                <button
                                  key={`part-sw-${entry.item.idx}`}
                                  type="button"
                                  onClick={() => focusQuestion(entry.item.idx)}
                                  className={`px-2 py-0.5 rounded border text-[11px] font-bold transition-colors whitespace-nowrap ${
                                    isHere
                                      ? 'bg-[#185abd] text-white border-[#185abd]'
                                      : pSolved
                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                                        : 'bg-white text-slate-800 border-slate-300 hover:bg-blue-50 hover:border-[#185abd]'
                                  }`}
                                >
                                  {entry.parsed.displayLabel}
                                </button>
                              );
                            })}
                            {groupSolved < myGroup.entries.length && (
                              <button
                                type="button"
                                disabled={solvingIdx !== null || solvingProgress !== null}
                                onClick={() => void handleSolveGroup(groupIndices)}
                                className="ml-auto px-2.5 py-0.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-45 whitespace-nowrap"
                              >
                                <Zap className="w-3 h-3" aria-hidden="true" />
                                <span>Solve {myGroup.parentLabel}</span>
                              </button>
                            )}
                          </div>
                        );
                      })()}
                      {(current.definition || current.explanation || current.definitionUr || current.explanationUr || current.keyFormula) && (() => {
                        const enrichedCurrent = mergeUrduExplainer(current);
                        const urEntry = urduCache[getUrduCacheKey(current)];
                        const defUr = enrichedCurrent.definitionUr?.trim() || '';
                        const expUr = enrichedCurrent.explanationUr?.trim() || '';
                        const urLoading = Boolean(urEntry?.loading && !defUr && !expUr);
                        return (
                        <div
                          data-testid="topic-guide-card"
                          className={`my-2.5 rounded-md px-4 py-3.5 font-sans text-xs sm:text-sm space-y-2.5 ${
                            theme === 'chalkboard'
                              ? 'bg-white/10 text-slate-100'
                              : 'bg-[#f4f7fc] text-[#201f1e]'
                          } ${
                            narration.activeTargetKey === 'explanation' && narration.isSpeaking
                              ? 'ring-2 ring-[#185abd]/60'
                              : ''
                          }`}
                        >
                          <div className="no-print flex items-center justify-between gap-2 flex-wrap -mt-0.5 -mb-0.5">
                            <span
                              className={`text-[11px] font-bold tracking-wide ${
                                theme === 'chalkboard' ? 'text-amber-200' : 'text-[#0f4799]'
                              }`}
                            >
                              English &amp;{' '}
                              <span lang="ur" className="font-urdu-inline">
                                اردو
                              </span>{' '}
                              Explainer
                            </span>
                            <div className="flex items-center gap-1.5">
                              <VoiceLangToggle
                                voiceLang={narration.voiceLang}
                                onChange={narration.setVoiceLang}
                                testId="topic-guide-voice-lang-selector"
                                compact
                                dark={theme === 'chalkboard'}
                              />
                              {narration.supported && (
                                <button
                                  type="button"
                                  data-testid="listen-explanation-btn"
                                  onClick={() => {
                                    if (narration.activeTargetKey === 'explanation' && narration.isSpeaking) {
                                      narration.stop();
                                    } else {
                                      narration.speakText(
                                        formatExplanationForSpeech(enrichedCurrent, narration.voiceLang),
                                        'explanation',
                                        narration.voiceLang,
                                      );
                                    }
                                  }}
                                  className={`px-2 py-0.5 rounded border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                                    narration.activeTargetKey === 'explanation' && narration.isSpeaking
                                      ? 'bg-rose-600 text-white border-rose-700'
                                      : theme === 'chalkboard'
                                        ? 'bg-white/15 hover:bg-white/25 text-amber-100 border-white/25'
                                        : 'bg-white hover:bg-blue-50 text-[#0f4799] border-blue-200'
                                  }`}
                                >
                                  {narration.activeTargetKey === 'explanation' && narration.isSpeaking ? (
                                    <>
                                      <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                                      <span>Stop</span>
                                    </>
                                  ) : (
                                    <>
                                      <Volume2 className="w-3 h-3" aria-hidden="true" />
                                      {narration.voiceLang === 'ur' ? (
                                        <span lang="ur" className="font-urdu-inline">
                                          سنیں
                                        </span>
                                      ) : (
                                        <span>Listen</span>
                                      )}
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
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
                                Easy Way to Understand:{' '}
                              </span>
                              <MathText text={current.explanation} />
                            </div>
                          )}
                          {(defUr || expUr || urLoading) && (
                            <div
                              data-testid="topic-guide-urdu"
                              dir="rtl"
                              lang="ur"
                              className={`font-urdu rounded-md px-3.5 py-2.5 space-y-1.5 border ${
                                theme === 'chalkboard'
                                  ? 'bg-emerald-950/35 border-emerald-400/30 text-emerald-50'
                                  : 'bg-emerald-50/80 border-emerald-200 text-slate-900'
                              }`}
                            >
                              {urLoading ? (
                                <p className={`text-xs ${theme === 'chalkboard' ? 'text-emerald-200' : 'text-emerald-800'}`}>
                                  اردو وضاحت لوڈ ہو رہی ہے…
                                </p>
                              ) : (
                                <>
                                  {defUr && (
                                    <div className="text-sm sm:text-[15px]">
                                      <span
                                        className={`font-bold ${
                                          theme === 'chalkboard' ? 'text-emerald-200' : 'text-emerald-900'
                                        }`}
                                      >
                                        تعریف:{' '}
                                      </span>
                                      <span>{defUr}</span>
                                    </div>
                                  )}
                                  {expUr && (
                                    <div className="text-sm sm:text-[15px]">
                                      <span
                                        className={`font-bold ${
                                          theme === 'chalkboard' ? 'text-emerald-200' : 'text-emerald-900'
                                        }`}
                                      >
                                        آسان وضاحت:{' '}
                                      </span>
                                      <span>{expUr}</span>
                                    </div>
                                  )}
                                </>
                              )}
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
                        );
                      })()}
                      <div
                        className={`flex flex-wrap items-baseline gap-2 leading-loose rounded px-1 -mx-1 transition-colors ${
                          narration.activeTargetKey === 'question' && narration.isSpeaking
                            ? 'ring-2 ring-[#185abd]/50 bg-blue-500/5'
                            : ''
                        }`}
                      >
                        <span className="question-ink font-bold">
                          {current.kind === 'topic'
                            ? 'Easy Example:'
                            : parseQuestionPartLabel(current.questionNumber, activeProblemIndex).displayLabel}
                        </span>
                        <span className="question-ink marker-underline font-math-book font-semibold flex-1 min-w-[200px]">
                          <MathText
                            text={
                              current.kind === 'topic'
                                ? current.question.replace(/^(?:for\s+example|example|ex|e\.g\.)\s*[:\-–]?\s*/i, '')
                                : stripLeadingQuestionPartPrefix(
                                    current.questionNumber,
                                    current.question,
                                    activeProblemIndex,
                                  )
                            }
                          />
                        </span>
                        {narration.supported && (
                          <button
                            type="button"
                            data-testid="listen-question-btn"
                            onClick={() => {
                              if (narration.activeTargetKey === 'question' && narration.isSpeaking) {
                                narration.stop();
                              } else {
                                narration.speakText(
                                  formatQuestionForSpeech(current, narration.voiceLang),
                                  'question',
                                  narration.voiceLang,
                                );
                              }
                            }}
                            aria-label="Listen to question"
                            title="Listen to question"
                            className={`no-print p-1 rounded border inline-flex items-center justify-center self-center transition-colors shrink-0 ${
                              narration.activeTargetKey === 'question' && narration.isSpeaking
                                ? 'bg-rose-600 text-white border-rose-700'
                                : theme === 'chalkboard'
                                  ? 'bg-white/10 hover:bg-white/20 text-white border-white/25'
                                  : 'bg-white/90 hover:bg-blue-50 text-[#0f4799] border-slate-300'
                            }`}
                          >
                            {narration.activeTargetKey === 'question' && narration.isSpeaking ? (
                              <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        )}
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
                        <div className="solution-ink font-bold underline decoration-2 underline-offset-4 pt-1">
                          Solution:
                        </div>

                        <div
                          data-testid="steps-container"
                          className="solution-ink flex flex-col gap-3.5 pl-1 sm:pl-4"
                        >
                          {visibleSteps.length === 0 && totalSteps > 0 && (
                            <div
                              data-testid="step-prompt-box"
                              className={`rounded-md px-4 py-5 text-center font-sans text-xs sm:text-sm space-y-2.5 ${
                                theme === 'chalkboard'
                                  ? 'bg-white/5 text-slate-200'
                                  : 'bg-slate-50/80 text-slate-600'
                              }`}
                            >
                              <div>
                                <span className="sm:hidden">Tap </span>
                                <span className="hidden sm:inline">Click </span>
                                <strong
                                  className={
                                    theme === 'chalkboard'
                                      ? 'text-emerald-300'
                                      : 'text-emerald-800'
                                  }
                                >
                                  Next Step
                                </strong>
                                <span className="hidden sm:inline">
                                  {' '}
                                  or press{' '}
                                  <kbd
                                    className={`px-1.5 py-0.5 rounded border text-[11px] font-semibold ${
                                      theme === 'chalkboard'
                                        ? 'border-white/40 bg-white/10 text-white'
                                        : 'border-slate-300 bg-white text-slate-800'
                                    }`}
                                  >
                                    Space
                                  </kbd>
                                </span>{' '}
                                to reveal Step&nbsp;1 of&nbsp;{totalSteps}.
                              </div>
                              {current.kind === 'topic' && (
                                <button
                                  type="button"
                                  data-testid="show-example-steps-btn"
                                  onClick={onShowAll}
                                  className="no-print px-3.5 py-1.5 rounded-lg bg-[#185abd] hover:bg-[#144a9e] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                                >
                                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Show Full Example</span>
                                </button>
                              )}
                            </div>
                          )}
                          {visibleSteps.map((step, idx) => {
                            const isLatest = idx === visibleSteps.length - 1;
                            const stepKey = `step-${idx}`;
                            const isStepSpeaking =
                              narration.activeTargetKey === stepKey && narration.isSpeaking;
                            return (
                              <div
                                key={stepKey}
                                className={`step-row grid grid-cols-1 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-2 md:gap-6 items-center py-2 px-2.5 transition-shadow ${
                                  isLatest ? 'active-step-highlight' : ''
                                } ${isStepSpeaking ? 'ring-2 ring-[#185abd]/65 rounded-md' : ''}`}
                              >
                                <div className="solution-ink font-math-book flex items-center gap-2 sm:gap-3 font-semibold break-words leading-loose">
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

                                <div className="flex items-center justify-between gap-2">
                                  <StepNoteBilingual
                                    step={step}
                                    className="font-sans text-xs sm:text-sm py-0.5 leading-relaxed opacity-90 flex-1 min-w-0"
                                    style={{ color: 'var(--board-note)' }}
                                  />
                                  {narration.supported && (
                                    <button
                                      type="button"
                                      data-testid={`listen-step-${idx}-btn`}
                                      onClick={() => {
                                        if (isStepSpeaking) {
                                          narration.stop();
                                        } else {
                                          narration.speakText(
                                            formatStepForSpeech(step, idx, narration.voiceLang),
                                            stepKey,
                                            narration.voiceLang,
                                          );
                                        }
                                      }}
                                      aria-label={`Listen to step ${idx + 1}`}
                                      title={`Listen to step ${idx + 1}`}
                                      className={`no-print p-1 rounded border inline-flex items-center justify-center shrink-0 transition-colors ${
                                        isStepSpeaking
                                          ? 'bg-rose-600 text-white border-rose-700'
                                          : theme === 'chalkboard'
                                            ? 'bg-white/10 hover:bg-white/20 text-white border-white/25'
                                            : 'bg-white/90 hover:bg-blue-50 text-[#0f4799] border-slate-300'
                                      }`}
                                    >
                                      {isStepSpeaking ? (
                                        <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                                      ) : (
                                        <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                                      )}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {isComplete && (
                          <div className="pt-4 flex flex-wrap items-center gap-2" data-testid="final-answer">
                            <div
                              className={`answer-box inline-block px-5 py-3 max-w-full leading-loose ${
                                narration.activeTargetKey === 'answer' && narration.isSpeaking
                                  ? 'ring-2 ring-[#185abd]/65'
                                  : ''
                              }`}
                            >
                              <div className="text-xs font-sans font-semibold opacity-80 mb-0.5">
                                Final Answer
                              </div>
                              <div className="font-math-book font-semibold">
                                <MathText text={current.answer} />
                              </div>
                            </div>
                            {narration.supported && (
                              <button
                                type="button"
                                data-testid="listen-answer-btn"
                                onClick={() => {
                                  if (narration.activeTargetKey === 'answer' && narration.isSpeaking) {
                                    narration.stop();
                                  } else {
                                    narration.speakText(
                                      formatAnswerForSpeech(current, narration.voiceLang),
                                      'answer',
                                      narration.voiceLang,
                                    );
                                  }
                                }}
                                aria-label="Listen to final answer"
                                title="Listen to final answer"
                                className={`no-print px-2.5 py-1.5 rounded border text-xs font-sans font-semibold inline-flex items-center gap-1 transition-colors ${
                                  narration.activeTargetKey === 'answer' && narration.isSpeaking
                                    ? 'bg-rose-600 text-white border-rose-700'
                                    : theme === 'chalkboard'
                                      ? 'bg-white/10 hover:bg-white/20 text-white border-white/25'
                                      : 'bg-white hover:bg-blue-50 text-[#0f4799] border-slate-300'
                                }`}
                              >
                                {narration.activeTargetKey === 'answer' && narration.isSpeaking ? (
                                  <>
                                    <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                                    <span>Stop</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Listen</span>
                                  </>
                                )}
                              </button>
                            )}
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
                ? 'mobile-landscape-list-col order-2 lg:order-1 min-w-0'
                : 'mobile-landscape-list-col order-2 xl:order-1 min-w-0'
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
              selectedClass={selectedClass}
              onChangeFilter={setListFilter}
              onSelectQuestion={(idx) => focusQuestion(idx)}
              onSolveQuestion={(idx) => {
                focusQuestion(idx);
                void handleSolveQuestion(idx);
              }}
              onSolveGroup={(indices) => void handleSolveGroup(indices)}
              onUnsolveQuestion={(idx) => handleUnsolveQuestion(idx)}
              onDeleteQuestion={onDeleteProblem ? (idx) => handleDeleteQuestion(idx) : undefined}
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

      {/* Authentic MS Word Bottom Status Bar with Zoom Control */}
      <div
        data-testid="board-bottom-controls"
        className="no-print bg-[#f3f2f1] border-t border-[#d2d0ce] px-2.5 py-1 flex items-center justify-between gap-2 text-[11px] sm:text-xs text-[#323130] shrink-0 select-none"
      >
        <div className="flex items-center justify-start gap-2 min-w-0">
          <div className="flex items-center gap-x-2 font-medium tabular-nums truncate">
            <span className="whitespace-nowrap">
              {problems.length === 0
                ? 'Ready'
                : showAllQuestions
                ? `All ${problems.length} Q`
                : `${parseQuestionPartLabel(current?.questionNumber, activeProblemIndex).displayLabel} (${activeProblemIndex + 1}/${problems.length})`}
            </span>
            {!isLoading && current && !showAllQuestions && currentIsSolved && totalSteps > 0 && (
              <>
                <span className="text-[#c8c6c4]" aria-hidden="true">|</span>
                <span className="whitespace-nowrap">
                  Step {visibleStepCount}/{totalSteps}
                </span>
              </>
            )}
            {listTotal > 0 && (
              <>
                <span className="hidden sm:inline text-[#c8c6c4]" aria-hidden="true">|</span>
                <span className="hidden sm:inline whitespace-nowrap">
                  {solvedCount}/{listTotal} solved
                </span>
              </>
            )}
          </div>

          <div className="hidden sm:flex flex-wrap items-center gap-1.5">
            {!isLoading && current && (
              <>
                <button
                  type="button"
                  onClick={onPrevStep}
                  disabled={!currentIsSolved || visibleStepCount <= 0 || showAllQuestions}
                  className="px-2 py-0.5 rounded-sm bg-white hover:bg-[#edebe9] text-[#323130] border border-[#c8c6c4] text-[11px] font-semibold inline-flex items-center gap-0.5 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap transition-colors"
                >
                  <ChevronUp className="w-3 h-3" aria-hidden="true" />
                  <span>Prev</span>
                </button>

                <button
                  type="button"
                  onClick={onNextStep}
                  disabled={
                    isSolvingStep ||
                    (currentIsSolved && isComplete && activeProblemIndex >= problems.length - 1)
                  }
                  title="Next step or solve next question (Space)"
                  className="px-2 py-0.5 rounded-sm bg-[#107c41] hover:bg-[#0b6a35] text-white text-[11px] font-semibold inline-flex items-center gap-0.5 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap transition-colors"
                >
                  {isSolvingStep ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                      <span>Solving…</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {currentIsSolved && isComplete && activeProblemIndex < problems.length - 1
                          ? 'Next Q'
                          : 'Next Step'}
                      </span>
                      <ChevronDown className="w-3 h-3" aria-hidden="true" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  data-testid="bottom-voice-btn"
                  onClick={handleToggleReadBoard}
                  disabled={showAllQuestions}
                  aria-label={narration.isSpeaking ? 'Stop voice' : 'Voice — speak aloud'}
                  title={narration.isSpeaking ? 'Stop voice' : 'Click Voice to speak aloud'}
                  className={`px-2 py-0.5 rounded-sm border text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap transition-colors ${
                    narration.isSpeaking
                      ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700'
                      : 'bg-[#185abd] hover:bg-[#144a9e] text-white border-[#144a9e]'
                  }`}
                >
                  {narration.isSpeaking ? (
                    <>
                      <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3 h-3" aria-hidden="true" />
                      <span>Voice</span>
                    </>
                  )}
                </button>

                {problems.length > 1 && activeProblemIndex < problems.length - 1 && (
                  <button
                    type="button"
                    onClick={() => focusQuestion(activeProblemIndex + 1)}
                    title="Next question (→)"
                    className="px-2 py-0.5 rounded-sm bg-[#185abd] hover:bg-[#144a9e] text-white text-[11px] font-semibold inline-flex items-center gap-0.5 whitespace-nowrap transition-colors"
                  >
                    <span>Next Q</span>
                    <ChevronRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0">
          {!isLoading && current && !showAllQuestions && (
            <button
              type="button"
              data-testid="mobile-voice-btn"
              onClick={handleToggleReadBoard}
              aria-label={narration.isSpeaking ? 'Stop voice' : 'Voice — speak aloud'}
              className={`sm:hidden px-2 py-1 rounded-sm border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                narration.isSpeaking
                  ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700'
                  : 'bg-[#185abd] hover:bg-[#144a9e] text-white border-[#144a9e]'
              }`}
            >
              {narration.isSpeaking ? (
                <>
                  <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3 h-3" aria-hidden="true" />
                  <span>Voice</span>
                </>
              )}
            </button>
          )}
          {!isLoading && current && !showAllQuestions && problems.length > 1 && activeProblemIndex < problems.length - 1 && (
            <button
              type="button"
              onClick={() => focusQuestion(activeProblemIndex + 1)}
              className="sm:hidden px-2 py-1 rounded-sm bg-[#185abd] hover:bg-[#144a9e] text-white text-[11px] font-semibold inline-flex items-center gap-0.5 whitespace-nowrap transition-colors"
            >
              <span>Next Q</span>
              <ChevronRight className="w-3 h-3" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className="px-2 py-0.5 rounded-sm hover:bg-[#e1dfdd] text-[#323130] text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3 h-3" aria-hidden="true" />
                <span className="sm:hidden">Normal</span>
                <span className="hidden sm:inline">Normal View</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3 h-3" aria-hidden="true" />
                <span className="sm:hidden">Full</span>
                <span className="hidden sm:inline">Full Screen</span>
              </>
            )}
          </button>

          {/* Classic MS Word Status Bar Zoom Slider */}
          <div className="hidden sm:flex items-center gap-1.5 pl-2 border-l border-[#d2d0ce]" role="group" aria-label="Document zoom">
            <button
              type="button"
              onClick={() => onChangeFontSize(fontSize === 'lg' ? 'md' : 'sm')}
              disabled={fontSize === 'sm'}
              aria-label="Zoom out"
              className="w-5 h-5 inline-flex items-center justify-center rounded-sm hover:bg-[#e1dfdd] text-[#323130] font-bold disabled:opacity-35"
            >
              −
            </button>
            <input
              type="range"
              min={0}
              max={2}
              step={1}
              value={fontSize === 'sm' ? 0 : fontSize === 'md' ? 1 : 2}
              onChange={(e) => {
                const v = Number(e.target.value);
                onChangeFontSize(v === 0 ? 'sm' : v === 2 ? 'lg' : 'md');
              }}
              aria-label="Page zoom level"
              className="word-zoom-slider w-20 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => onChangeFontSize(fontSize === 'sm' ? 'md' : 'lg')}
              disabled={fontSize === 'lg'}
              aria-label="Zoom in"
              className="w-5 h-5 inline-flex items-center justify-center rounded-sm hover:bg-[#e1dfdd] text-[#323130] font-bold disabled:opacity-35"
            >
              +
            </button>
            <span className="w-9 text-right tabular-nums text-[11px] font-medium text-[#605e5c]">
              {fontSize === 'sm' ? '85%' : fontSize === 'lg' ? '125%' : '100%'}
            </span>
          </div>
        </div>
      </div>

          {/* Print-only full packet containing ONLY solved questions */}
          {problems.length > 1 && !showAllQuestions && (
            <div className="hidden print:block space-y-6 pt-4">
              {problems.map((prob, pIdx) => {
                if (pIdx === activeProblemIndex) return null;
                const isSolved =
                  !unsolvedIndices.has(pIdx) &&
                  Boolean(prob.answer?.trim() && Array.isArray(prob.steps) && prob.steps.length > 0);
                if (!isSolved) return null;
                return (
                  <div
                    key={`print-${pIdx}`}
                    className="border border-slate-300 rounded-lg p-6 space-y-3 break-inside-avoid"
                  >
                    <div className="text-xs font-bold text-blue-700 uppercase tracking-wide">
                      {[
                        prob.exercise,
                        parseQuestionPartLabel(prob.questionNumber, pIdx).displayLabel,
                        Boolean((prob.exercise || '').trim()) && prob.kind !== 'topic'
                          ? ''
                          : resolveDisplayedTopicLabel(prob.topic, selectedClass),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                    {(prob.definition || prob.explanation || prob.keyFormula) && (
                      <div className="rounded-sm bg-[#f3f6fb] border border-[#c7d7ef] px-3 py-2 text-sm text-[#201f1e] space-y-1">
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
                      {prob.kind === 'topic' ? (
                        <>
                          Example:{' '}
                          <MathText
                            text={prob.question.replace(
                              /^(?:for\s+example|example|ex|e\.g\.)\s*[:\-–]?\s*/i,
                              '',
                            )}
                          />
                        </>
                      ) : (
                        <MathText
                          text={formatFullQuestionText(prob.questionNumber, prob.question, pIdx)}
                        />
                      )}
                    </div>
                    {(() => {
                      const fig = inferGeometryDiagram(prob);
                      return fig ? (
                        <div className="flex justify-center py-2">
                          <GeometryFigure spec={fig} theme="whiteboard" />
                        </div>
                      ) : null;
                    })()}
                    <div className="space-y-2">
                      {prob.steps.map((step, sIdx) => (
                        <div key={`p-${pIdx}-s-${sIdx}`} className="flex justify-between items-center gap-4 text-sm leading-loose">
                          <span className="font-semibold">
                            <MathText text={[step.lhs, step.op, step.rhs].filter(Boolean).join(' ')} />
                          </span>
                          <StepNoteBilingual
                            step={step}
                            className="text-slate-600 text-xs max-w-[48%]"
                            compact
                          />
                        </div>
                      ))}
                    </div>
                    <div className="pt-2 font-bold text-[#14532d] leading-loose">
                      Final Answer: <MathText text={prob.answer} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
    </div>
  );
}
