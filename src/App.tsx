import { useCallback, useEffect, useState } from 'react';
import { MATH_TOPICS } from './data/curriculum';
import type {
  BoardFontSize,
  BoardPattern,
  BoardTheme,
  MathSolution,
  PracticeProblem,
  SolverHistoryEntry,
  WorkspaceTab,
} from './types/math';
import { TopBar } from './components/TopBar';
import { TopicExplorerPanel } from './components/TopicExplorerPanel';
import { PracticePanel } from './components/PracticePanel';
import { SolverPanel } from './components/SolverPanel';
import { GeometryFiguresPanel } from './components/GeometryFiguresPanel';
import { ClassroomPanel } from './components/ClassroomPanel';
import { WhiteboardStage } from './components/WhiteboardStage';
import { ExportModal } from './components/ExportModal';
import { InstallAppModal } from './components/InstallAppModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { usePWAInstall } from './hooks/usePWAInstall';
import { ensureQuestionNumbers } from './utils/mathEngine';
import { solveSingleMathLocally } from './utils/localMathSolver';
import { prewarmOfflineOcrAssets } from './utils/offlineOcr';
import {
  loadBoardSession,
  lookupCachedSolution,
  saveBoardSession,
  saveCachedSolution,
} from './utils/offlineStorage';

const STORAGE_PROGRESS_KEY = 'mathboard_completed_problems_v1';
const STORAGE_PREFS_KEY = 'mathboard_board_prefs_v1';
const STORAGE_CUSTOM_PROBLEMS_KEY = 'mathboard_custom_problems_v1';
const STORAGE_HISTORY_KEY = 'mathboard_solver_history_v1';

interface BoardPrefs {
  theme: BoardTheme;
  pattern: BoardPattern;
  fontSize: BoardFontSize;
}

function loadCompletedIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadCustomProblems(): Record<string, PracticeProblem[]> {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_PROBLEMS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, PracticeProblem[]>)
      : {};
  } catch {
    return {};
  }
}

function loadSolverHistory(): SolverHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SolverHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

function loadBoardPrefs(): BoardPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return { theme: 'whiteboard', pattern: 'lined', fontSize: 'md' };
    const parsed = JSON.parse(raw) as Partial<BoardPrefs>;
    return {
      theme: parsed.theme === 'chalkboard' ? 'chalkboard' : 'whiteboard',
      pattern:
        parsed.pattern === 'plain' || parsed.pattern === 'grid'
          ? parsed.pattern
          : 'lined',
      fontSize:
        parsed.fontSize === 'sm' || parsed.fontSize === 'lg'
          ? parsed.fontSize
          : 'md',
    };
  } catch {
    return { theme: 'whiteboard', pattern: 'lined', fontSize: 'md' };
  }
}

export default function App() {
  const defaultTopic = MATH_TOPICS.find((t) => t.id === 'linear') || MATH_TOPICS[0];
  const [initialSession] = useState(() => loadBoardSession());
  const initialTopic =
    (initialSession && MATH_TOPICS.find((t) => t.id === initialSession.selectedTopicId)) ||
    defaultTopic;
  const initialProblems =
    initialSession && initialSession.boardProblems.length > 0
      ? initialSession.boardProblems
      : initialTopic.workedExamples.map((ex, i) => ({
          ...ex,
          questionNumber: ex.questionNumber || `Example ${i + 1}`,
        }));
  const initialIdx =
    initialSession && initialSession.boardProblems.length > 0
      ? Math.min(initialSession.activeProblemIndex, initialProblems.length - 1)
      : 0;
  const initialStepCount = 0;

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(
    initialSession?.activeTab || 'topics',
  );
  const [selectedTopicId, setSelectedTopicId] = useState<string>(initialTopic.id);
  const [completedProblemIds, setCompletedProblemIds] = useState<string[]>(loadCompletedIds);
  const [customProblemsByTopic, setCustomProblemsByTopic] = useState<
    Record<string, PracticeProblem[]>
  >(loadCustomProblems);
  const [solverHistory, setSolverHistory] = useState<SolverHistoryEntry[]>(loadSolverHistory);

  const [boardProblems, setBoardProblems] = useState<MathSolution[]>(initialProblems);
  const [activeProblemIndex, setActiveProblemIndex] = useState<number>(initialIdx);
  const [visibleStepCount, setVisibleStepCount] = useState<number>(initialStepCount);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [boardSourceLabel, setBoardSourceLabel] = useState<string | null>(
    initialSession?.boardSourceLabel ?? null,
  );
  const [isBoardLoading, setIsBoardLoading] = useState<boolean>(false);
  const [boardLoadingLabel, setBoardLoadingLabel] = useState<string | null>(null);
  const [boardDefaultShowList, setBoardDefaultShowList] = useState<boolean>(false);
  const [boardStartUnsolved, setBoardStartUnsolved] = useState<boolean>(
    initialSession?.boardStartUnsolved ?? false,
  );
  const [boardRightListOpen, setBoardRightListOpen] = useState<boolean>(false);
  const [boardFullscreen, setBoardFullscreen] = useState<boolean>(false);
  const [panelOpen, setPanelOpen] = useState<boolean>(true);

  const [prefs, setPrefs] = useState<BoardPrefs>(loadBoardPrefs);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [installOpen, setInstallOpen] = useState<boolean>(false);
  const [classroomModalOpen, setClassroomModalOpen] = useState<boolean>(false);
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();

  const activeBoardSolution = boardProblems[activeProblemIndex] || null;
  const totalSteps = activeBoardSolution ? activeBoardSolution.steps.length : 0;

  useEffect(() => {
    prewarmOfflineOcrAssets();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_PROGRESS_KEY,
        JSON.stringify(completedProblemIds),
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [completedProblemIds]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_CUSTOM_PROBLEMS_KEY,
        JSON.stringify(customProblemsByTopic),
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [customProblemsByTopic]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(solverHistory));
    } catch {
      // Ignore storage quota issues
    }
  }, [solverHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota issues
    }
  }, [prefs]);

  useEffect(() => {
    if (isBoardLoading) return;
    saveBoardSession({
      activeTab,
      selectedTopicId,
      boardProblems,
      activeProblemIndex,
      visibleStepCount,
      boardSourceLabel,
      boardDefaultShowList,
      boardStartUnsolved,
    });
  }, [
    isBoardLoading,
    activeTab,
    selectedTopicId,
    boardProblems,
    activeProblemIndex,
    visibleStepCount,
    boardSourceLabel,
    boardDefaultShowList,
    boardStartUnsolved,
  ]);

  const loadSolutionsToBoard = useCallback(
    (
      problems: MathSolution[],
      index = 0,
      sourceLabel?: string | null,
      _showList = false,
      startUnsolved = false,
    ) => {
      const normalized = ensureQuestionNumbers(problems);
      setIsAutoPlaying(false);
      setIsBoardLoading(false);
      setBoardLoadingLabel(null);
      setBoardSourceLabel(sourceLabel ?? null);
      setBoardDefaultShowList(false);
      setBoardStartUnsolved(startUnsolved);
      setBoardProblems(normalized);
      setActiveProblemIndex(index);
      setVisibleStepCount(0);
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl && activeEl.tagName === 'BUTTON' && !activeEl.matches(':focus-visible')) {
        activeEl.blur();
      }
    },
    [],
  );

  const handleSelectProblemIndex = useCallback(
    (idx: number, revealAll = false) => {
      setIsAutoPlaying(false);
      setActiveProblemIndex(idx);
      const target = boardProblems[idx];
      if (!target || target.steps.length === 0) {
        setVisibleStepCount(0);
      } else {
        setVisibleStepCount(revealAll ? target.steps.length : 0);
      }
    },
    [boardProblems],
  );

  const handleSelectTopic = (topicId: string) => {
    setSelectedTopicId(topicId);
    const found = MATH_TOPICS.find((t) => t.id === topicId);
    if (found && found.workedExamples.length > 0) {
      loadSolutionsToBoard(
        found.workedExamples.map((ex, i) => ({
          ...ex,
          questionNumber: ex.questionNumber || `Example ${i + 1}`,
        })),
        0,
      );
    }
  };

  const handleMarkCompleted = (problemId: string) => {
    setCompletedProblemIds((prev) =>
      prev.includes(problemId) ? prev : [...prev, problemId],
    );
  };

  const handleResetTopicProgress = (problemIds: string[]) => {
    const removeSet = new Set(problemIds);
    setCompletedProblemIds((prev) => prev.filter((id) => !removeSet.has(id)));
  };

  const handleStartNewUpload = useCallback((fileLabel: string) => {
    setIsAutoPlaying(false);
    setBoardProblems([]);
    setActiveProblemIndex(0);
    setVisibleStepCount(0);
    setBoardSourceLabel(fileLabel);
    setIsBoardLoading(true);
    setBoardLoadingLabel('Reading & solving all questions and parts...');
    setSolverHistory([]);
  }, []);

  const handleUploadFailed = useCallback(() => {
    setIsBoardLoading(false);
    setBoardLoadingLabel(null);
  }, []);

  const handleSolvedWithHistory = (
    problems: MathSolution[],
    label?: string,
    options?: { replaceHistory?: boolean; sourceLabel?: string },
  ) => {
    const normalized = ensureQuestionNumbers(problems);
    const sourceLabel = options?.sourceLabel ?? label ?? null;
    loadSolutionsToBoard(normalized, 0, sourceLabel, false);
    const entryLabel =
      (label || '').trim() ||
      normalized[0]?.question ||
      `Solved Set (${normalized.length})`;
    const now = new Date();
    const savedAt = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newEntry: SolverHistoryEntry = {
      id: `hist-${Date.now()}`,
      label: entryLabel,
      savedAt,
      problems: normalized,
    };
    setSolverHistory((prev) => {
      if (options?.replaceHistory) {
        return [newEntry];
      }
      return [newEntry, ...prev.filter((item) => item.label !== entryLabel)].slice(0, 12);
    });
  };

  const handleSolveSingleProblem = useCallback(
    async (idx: number, problem: MathSolution): Promise<boolean> => {
      const qText = (problem.question || '').trim();
      if (!qText) return false;
      const local = solveSingleMathLocally(qText);
      if (local) {
        const merged: MathSolution = {
          ...local,
          questionNumber: problem.questionNumber || local.questionNumber || `Q${idx + 1}`,
        };
        setBoardProblems((prev) => prev.map((item, i) => (i === idx ? merged : item)));
        return true;
      }
      const cached = lookupCachedSolution(qText);
      const cachedSolved = cached?.[0];
      if (cachedSolved && cachedSolved.answer?.trim() && cachedSolved.steps.length > 0) {
        const merged: MathSolution = {
          ...cachedSolved,
          questionNumber: problem.questionNumber || cachedSolved.questionNumber || `Q${idx + 1}`,
        };
        setBoardProblems((prev) => prev.map((item, i) => (i === idx ? merged : item)));
        return true;
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return false;
      }
      try {
        const res = await fetch('/api/solve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: qText }),
        });
        const data = (await res.json()) as { problems?: MathSolution[] };
        const solved = data.problems?.[0];
        if (!res.ok || !solved || !solved.answer?.trim()) return false;
        saveCachedSolution(qText, [solved]);
        const merged: MathSolution = {
          ...solved,
          questionNumber: problem.questionNumber || solved.questionNumber || `Q${idx + 1}`,
        };
        setBoardProblems((prev) => prev.map((item, i) => (i === idx ? merged : item)));
        return true;
      } catch {
        return false;
      }
    },
    [],
  );

  const handleSendClassroomTextToBoard = useCallback(
    async (query: string, sourceLabel: string) => {
      const clean = query.trim();
      if (!clean) return;
      const local = solveSingleMathLocally(clean);
      if (local) {
        loadSolutionsToBoard([local], 0, sourceLabel, false);
        return;
      }

      const cached = lookupCachedSolution(clean);
      if (cached && cached.length > 0) {
        loadSolutionsToBoard(cached, 0, sourceLabel, false);
        return;
      }

      if (typeof navigator === 'undefined' || navigator.onLine) {
        setIsAutoPlaying(false);
        setIsBoardLoading(true);
        setBoardLoadingLabel(`Solving "${sourceLabel}"...`);
        setBoardSourceLabel(sourceLabel);
        try {
          const res = await fetch('/api/solve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: clean }),
          });
          const data = (await res.json()) as { problems?: MathSolution[] };
          if (res.ok && data.problems && data.problems.length > 0) {
            saveCachedSolution(clean, data.problems);
            loadSolutionsToBoard(data.problems, 0, sourceLabel, false);
            return;
          }
        } catch {
          // Fallback to showing the raw assignment text on the whiteboard
        }
      }
      loadSolutionsToBoard(
        [
          {
            questionNumber: 'Q1',
            topic: sourceLabel,
            question: clean,
            steps: [
              {
                lhs: 'Note',
                op: '→',
                rhs: 'Loaded from Google Classroom',
                note: 'Review the prompt on the board or try Solver for step-by-step solving.',
              },
            ],
            answer: 'Ready on board',
          },
        ],
        0,
        sourceLabel,
        false,
      );
    },
    [loadSolutionsToBoard],
  );

  const handleAddCustomProblems = (topicId: string, newProblems: PracticeProblem[]) => {
    setCustomProblemsByTopic((prev) => ({
      ...prev,
      [topicId]: [...(prev[topicId] || []), ...newProblems],
    }));
  };

  const handleNextStep = useCallback(() => {
    if (!activeBoardSolution) return;
    setVisibleStepCount((prev) => {
      const next = Math.min(prev + 1, activeBoardSolution.steps.length);
      if (next >= activeBoardSolution.steps.length) {
        setIsAutoPlaying(false);
      }
      return next;
    });
  }, [activeBoardSolution]);

  const handlePrevStep = useCallback(() => {
    setIsAutoPlaying(false);
    setVisibleStepCount((prev) => Math.max(0, prev - 1));
  }, []);

  const handleShowAll = useCallback(() => {
    if (!activeBoardSolution) return;
    setIsAutoPlaying(false);
    setVisibleStepCount(activeBoardSolution.steps.length);
  }, [activeBoardSolution]);

  const handleReplay = useCallback(() => {
    if (!activeBoardSolution) return;
    setIsAutoPlaying(false);
    setVisibleStepCount(0);
  }, [activeBoardSolution]);

  const handleClear = useCallback(() => {
    setIsAutoPlaying(false);
    setIsBoardLoading(false);
    setBoardLoadingLabel(null);
    setBoardSourceLabel(null);
    setBoardDefaultShowList(false);
    setBoardStartUnsolved(false);
    setBoardRightListOpen(false);
    setBoardProblems([]);
    setActiveProblemIndex(0);
    setVisibleStepCount(0);
  }, []);

  const handleToggleAutoPlay = useCallback(() => {
    if (!activeBoardSolution || totalSteps === 0) return;
    setIsAutoPlaying((prev) => {
      if (prev) return false;
      if (visibleStepCount === 0 || visibleStepCount >= totalSteps) {
        setVisibleStepCount(1);
      }
      return true;
    });
  }, [activeBoardSolution, totalSteps, visibleStepCount]);

  // Auto-play timer
  useEffect(() => {
    if (!isAutoPlaying || !activeBoardSolution) return;
    const timer = window.setInterval(() => {
      setVisibleStepCount((prev) => {
        if (prev >= activeBoardSolution.steps.length) {
          setIsAutoPlaying(false);
          return prev;
        }
        const next = prev + 1;
        if (next >= activeBoardSolution.steps.length) {
          setIsAutoPlaying(false);
        }
        return next;
      });
    }, 1300);

    return () => window.clearInterval(timer);
  }, [isAutoPlaying, activeBoardSolution]);

  // Keyboard shortcuts for classroom navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.repeat) return;
      const activeEl = document.activeElement as HTMLElement | null;
      const tag = activeEl?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        activeEl?.isContentEditable
      ) {
        return;
      }
      const isSpace = e.key === ' ' || e.code === 'Space';
      if (isSpace && tag === 'A') return;
      if (
        isSpace &&
        activeEl?.closest('[role="dialog"], [data-testid="question-dropdown-menu"]')
      ) {
        return;
      }
      if (exportOpen || installOpen || classroomModalOpen) return;

      if (e.key === 'ArrowRight' || isSpace) {
        e.preventDefault();
        handleNextStep();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevStep();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exportOpen, installOpen, classroomModalOpen, handleNextStep, handlePrevStep]);

  const handleSelectWorkspaceTab = useCallback((tab: WorkspaceTab) => {
    setActiveTab(tab);
    setPanelOpen(true);
  }, []);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#e6e8ec] text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectWorkspaceTab}
        onOpenExport={() => setExportOpen(true)}
        showInstallButton={!isInstalled}
        onOpenInstall={() => setInstallOpen(true)}
        panelOpen={panelOpen}
        onTogglePanel={() => setPanelOpen((v) => !v)}
      />

      <main
        className={`w-full px-3 sm:px-4 pt-3 pb-20 lg:pb-4 flex-1 grid grid-cols-1 gap-4 items-start ${
          !panelOpen
            ? 'lg:grid-cols-1'
            : boardRightListOpen
              ? 'lg:grid-cols-[340px_1fr]'
              : 'lg:grid-cols-[390px_1fr]'
        }`}
      >
        <section
          className={`no-print min-w-0 ${!panelOpen ? 'lg:hidden' : ''}`}
          aria-label="Learning controls"
        >
          {activeTab === 'topics' && (
            <TopicExplorerPanel
              topics={MATH_TOPICS}
              selectedTopicId={selectedTopicId}
              completedProblemIds={completedProblemIds}
              onSelectTopic={handleSelectTopic}
              onLoadSolutions={loadSolutionsToBoard}
              onGoToPractice={() => setActiveTab('practice')}
            />
          )}

          {activeTab === 'practice' && (
            <PracticePanel
              topics={MATH_TOPICS}
              selectedTopicId={selectedTopicId}
              customProblemsByTopic={customProblemsByTopic}
              completedProblemIds={completedProblemIds}
              onSelectTopic={handleSelectTopic}
              onMarkProblemCompleted={handleMarkCompleted}
              onResetTopicProgress={handleResetTopicProgress}
              onLoadSolution={(sol) => loadSolutionsToBoard([sol], 0)}
              onLoadSolutions={(solutions, startIndex = 0, sourceLabel) =>
                loadSolutionsToBoard(solutions, startIndex, sourceLabel, false)
              }
              onAddCustomProblems={handleAddCustomProblems}
            />
          )}

          {activeTab === 'solver' && (
            <SolverPanel
              onSolved={handleSolvedWithHistory}
              onLoadUnsolvedList={(items, label, startUnsolved) =>
                loadSolutionsToBoard(items, 0, label, false, startUnsolved)
              }
              onStartUpload={handleStartNewUpload}
              onUploadFailed={handleUploadFailed}
              history={solverHistory}
              onLoadHistory={(entry) =>
                loadSolutionsToBoard(entry.problems, 0, entry.label, false)
              }
              onClearHistory={() => setSolverHistory([])}
            />
          )}

          {activeTab === 'figures' && (
            <GeometryFiguresPanel
              onLoadFigure={(solution) => {
                loadSolutionsToBoard([solution], 0, solution.topic, false);
              }}
            />
          )}

          {activeTab === 'classroom' && (
            <ClassroomPanel
              activeBoardSolution={activeBoardSolution}
              onSendTextToBoard={handleSendClassroomTextToBoard}
              onModalOpenChange={setClassroomModalOpen}
            />
          )}
        </section>

        <section
          className={
            boardFullscreen
              ? 'min-w-0 relative z-50'
              : 'min-w-0 lg:sticky lg:top-[58px]'
          }
          aria-label="Classroom whiteboard"
        >
          <WhiteboardStage
            problems={boardProblems}
            activeProblemIndex={activeProblemIndex}
            visibleStepCount={visibleStepCount}
            isAutoPlaying={isAutoPlaying}
            theme={prefs.theme}
            pattern={prefs.pattern}
            fontSize={prefs.fontSize}
            sourceLabel={boardSourceLabel}
            isLoading={isBoardLoading}
            loadingLabel={boardLoadingLabel}
            defaultShowList={boardDefaultShowList}
            defaultStartUnsolved={boardStartUnsolved}
            onSelectProblemIndex={handleSelectProblemIndex}
            onPrevStep={handlePrevStep}
            onNextStep={handleNextStep}
            onToggleAutoPlay={handleToggleAutoPlay}
            onShowAll={handleShowAll}
            onReplay={handleReplay}
            onClear={handleClear}
            onChangeTheme={(theme) => setPrefs((p) => ({ ...p, theme }))}
            onChangePattern={(pattern) => setPrefs((p) => ({ ...p, pattern }))}
            onChangeFontSize={(fontSize) => setPrefs((p) => ({ ...p, fontSize }))}
            onSolveSingleProblem={handleSolveSingleProblem}
            onRightListOpenChange={setBoardRightListOpen}
            onFullscreenChange={setBoardFullscreen}
          />
        </section>
      </main>

      <ExportModal
        open={exportOpen}
        problems={boardProblems}
        onClose={() => setExportOpen(false)}
        onRevealAllBeforeExport={handleShowAll}
      />

      <InstallAppModal
        open={installOpen}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        platform={platform}
        onInstall={install}
        onClose={() => setInstallOpen(false)}
      />

      <MobileBottomNav
        activeTab={activeTab}
        canNextStep={totalSteps > 0 && visibleStepCount < totalSteps}
        onSelectTab={setActiveTab}
        onNextStep={handleNextStep}
      />

      <OfflineIndicator />
    </div>
  );
}
