import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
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
import { BookReaderPanel } from './components/BookReaderPanel';
import { WhiteboardStage } from './components/WhiteboardStage';
import type { ExtractedReaderBook } from './types/bookReader';
import { normalizeReaderChapters } from './utils/bookReaderHelpers';
import { ExportModal } from './components/ExportModal';
import { InstallAppModal } from './components/InstallAppModal';
import { AuthModal, type AuthModalMode } from './components/AuthModal';
import { PendingApprovalGate } from './components/PendingApprovalGate';
import { ClassSelectorModal } from './components/ClassSelectorModal';
import { OwnerUsersModal } from './components/OwnerUsersModal';
import { WhatsAppShareModal } from './components/WhatsAppShareModal';
import { OwnerShareDocsModal } from './components/OwnerShareDocsModal';
import { MyDocumentsModal } from './components/MyDocumentsModal';
import { QuickGuideModal } from './components/QuickGuideModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  isCompactLandscapeViewport,
  releaseLandscapeOrientation,
  requestLandscapeOrientation,
} from './utils/mobileLandscape';
import { testConnection } from './lib/firebase';
import { subscribeToAuth } from './utils/googleAuth';
import {
  ensureUserProfile,
  fetchUserProfile,
  requestAppSubscription,
  sendAccountVerificationEmail,
  signOutAccount,
  subscribeToUserProfile,
  updateAccountDisplayName,
  type UserProfileDoc,
} from './utils/userAccountService';
import { isOwnerAdmin } from './utils/adminUsersService';
import { isLikelyVpnExtensionError, shouldRequireOwnerApproval } from './utils/accessGate';
import {
  buildWorkspaceFingerprint,
  sanitizeWorkspacePayload,
} from './utils/userDataConstants';
import {
  clearAllSolverHistoryCloud,
  deleteSolverHistoryItemCloud,
  loadUserCloudData,
  saveCustomProblemsCloud,
  saveSolverHistoryItem,
  saveUserWorkspaceState,
} from './utils/userDataService';
import { ensureQuestionNumbers } from './utils/mathEngine';
import { isValidSelectedClass } from './utils/classSolveGuide';
import { solveSingleMathLocally } from './utils/localMathSolver';
import { prewarmOfflineOcrAssets } from './utils/offlineOcr';
import {
  clearLegacyUnscopedStorage,
  clearUserInputLocalStorage,
  loadBoardSession,
  lookupCachedSolution,
  saveBoardSession,
  saveCachedSolution,
  scopedStorageKey,
  setActiveStorageUserScope,
} from './utils/offlineStorage';
import {
  buildAutoSavedMyDocumentFromWork,
  formatExtractedBookAsBookish,
} from './utils/myDocumentsConstants';
import {
  deleteAllMyDocumentsCloud,
  deleteMyDocumentCloud,
  loadMyDocumentsCloud,
  saveMyDocumentCloud,
} from './utils/myDocumentsService';
import {
  buildDefaultWhatsAppMessage,
  DEFAULT_SHARED_APP_URL,
  type WhatsAppOwnerSettings,
} from './utils/whatsappShare';
import {
  loadOwnerWhatsAppSettingsCloud,
  readCachedOwnerWhatsAppSettings,
} from './utils/whatsappSettingsService';

const STORAGE_PROGRESS_KEY = 'mathboard_completed_problems_v1';
const STORAGE_PREFS_KEY = 'mathboard_board_prefs_v1';
const STORAGE_CUSTOM_PROBLEMS_KEY = 'mathboard_custom_problems_v1';
const STORAGE_HISTORY_KEY = 'mathboard_solver_history_v1';
const STORAGE_CLASS_KEY = 'mathboard_selected_class_v1';
const STORAGE_READER_BOOKS_KEY = 'digimbs_book_reader_v1';

const DEFAULT_PREFS: BoardPrefs = { theme: 'whiteboard', pattern: 'lined', fontSize: 'md' };

interface BoardPrefs {
  theme: BoardTheme;
  pattern: BoardPattern;
  fontSize: BoardFontSize;
}

function loadSavedReaderBooks(uid: string | null): ExtractedReaderBook[] {
  const key = scopedStorageKey(STORAGE_READER_BOOKS_KEY, uid);
  if (!key) return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as ExtractedReaderBook[])
      .filter((b) => b && typeof b === 'object')
      .map((b, idx) =>
        formatExtractedBookAsBookish({
          ...b,
          id: typeof b.id === 'string' && b.id.trim() ? b.id : `reader_saved_${idx + 1}`,
          chapters: normalizeReaderChapters(Array.isArray(b.chapters) ? b.chapters : []),
        }),
      );
  } catch {
    return [];
  }
}

function loadSelectedClass(uid: string | null): number {
  const key = scopedStorageKey(STORAGE_CLASS_KEY, uid);
  if (!key) return 0;
  try {
    const raw = Number(localStorage.getItem(key));
    return Number.isFinite(raw) && raw >= 1 && raw <= 12 ? Math.floor(raw) : 0;
  } catch {
    return 0;
  }
}

function loadCompletedIds(uid: string | null): string[] {
  const key = scopedStorageKey(STORAGE_PROGRESS_KEY, uid);
  if (!key) return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadCustomProblems(uid: string | null): Record<string, PracticeProblem[]> {
  const key = scopedStorageKey(STORAGE_CUSTOM_PROBLEMS_KEY, uid);
  if (!key) return {};
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, PracticeProblem[]>)
      : {};
  } catch {
    return {};
  }
}

function loadSolverHistory(uid: string | null): SolverHistoryEntry[] {
  const key = scopedStorageKey(STORAGE_HISTORY_KEY, uid);
  if (!key) return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SolverHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

function loadBoardPrefs(uid: string | null): BoardPrefs {
  const key = scopedStorageKey(STORAGE_PREFS_KEY, uid);
  if (!key) return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return DEFAULT_PREFS;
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
    return DEFAULT_PREFS;
  }
}

function clearUserScopedLocalStorage(uid: string | null): void {
  if (!uid) return;
  const bases = [
    STORAGE_PROGRESS_KEY,
    STORAGE_PREFS_KEY,
    STORAGE_CUSTOM_PROBLEMS_KEY,
    STORAGE_HISTORY_KEY,
    STORAGE_CLASS_KEY,
    STORAGE_READER_BOOKS_KEY,
  ];
  for (const base of bases) {
    const key = scopedStorageKey(base, uid);
    if (!key) continue;
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
  }
}

export default function App() {
  const defaultTopic = MATH_TOPICS.find((t) => t.id === 'linear') || MATH_TOPICS[0];
  const initialTopic = defaultTopic;
  const initialProblems: MathSolution[] = [];
  const initialIdx = 0;
  const initialStepCount = 0;

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(() => {
    if (typeof window === 'undefined') return 'home';
    const raw = new URLSearchParams(window.location.search).get('tab')?.toLowerCase();
    const valid: WorkspaceTab[] = [
      'home',
      'reader',
      'topics',
      'practice',
      'figures',
      'classroom',
      'solver',
    ];
    return raw && valid.includes(raw as WorkspaceTab) ? (raw as WorkspaceTab) : 'home';
  });
  const [selectedClass, setSelectedClass] = useState<number>(0);
  const [classPickerOpen, setClassPickerOpen] = useState<boolean>(false);
  const [selectedTopicId, setSelectedTopicId] = useState<string>(initialTopic.id);
  const [completedProblemIds, setCompletedProblemIds] = useState<string[]>([]);
  const [customProblemsByTopic, setCustomProblemsByTopic] = useState<
    Record<string, PracticeProblem[]>
  >({});
  const [solverHistory, setSolverHistory] = useState<SolverHistoryEntry[]>([]);
  const [readerBooks, setReaderBooks] = useState<ExtractedReaderBook[]>([]);

  const [boardProblems, setBoardProblems] = useState<MathSolution[]>(initialProblems);
  const [activeProblemIndex, setActiveProblemIndex] = useState<number>(initialIdx);
  const [visibleStepCount, setVisibleStepCount] = useState<number>(initialStepCount);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [boardSourceLabel, setBoardSourceLabel] = useState<string | null>(null);
  const [isBoardLoading, setIsBoardLoading] = useState<boolean>(false);
  const [boardLoadingLabel, setBoardLoadingLabel] = useState<string | null>(null);
  const [boardDefaultShowList, setBoardDefaultShowList] = useState<boolean>(false);
  const [boardStartUnsolved, setBoardStartUnsolved] = useState<boolean>(false);
  const [boardRightListOpen, setBoardRightListOpen] = useState<boolean>(false);
  const [boardFullscreen, setBoardFullscreen] = useState<boolean>(false);
  const [landscapeMode, setLandscapeMode] = useState<boolean>(false);
  const [landscapeHint, setLandscapeHint] = useState<boolean>(false);
  const landscapeEnteredFullscreenRef = useRef<boolean>(false);
  const [boardUnsolvedIndices, setBoardUnsolvedIndices] = useState<Set<number>>(new Set());
  const [panelOpen, setPanelOpen] = useState<boolean>(true);
  const [isSolvingStep, setIsSolvingStep] = useState<boolean>(false);
  const [exitListSignal, setExitListSignal] = useState<number>(0);
  const solvingStepRef = useRef<boolean>(false);

  useEffect(() => {
    const syncOrientation = () => {
      if (isCompactLandscapeViewport({ width: window.innerWidth, height: window.innerHeight })) {
        setLandscapeHint(false);
      }
    };
    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', syncOrientation);
    return () => {
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
    };
  }, []);

  const handleToggleLandscape = useCallback(() => {
    if (landscapeMode) {
      setLandscapeMode(false);
      setLandscapeHint(false);
      const shouldExitFs = landscapeEnteredFullscreenRef.current;
      landscapeEnteredFullscreenRef.current = false;
      void releaseLandscapeOrientation(shouldExitFs);
      return;
    }

    setLandscapeMode(true);
    void requestLandscapeOrientation().then(({ locked, enteredFullscreen }) => {
      landscapeEnteredFullscreenRef.current = enteredFullscreen;
      const inLandscapeNow = isCompactLandscapeViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
      if (!locked && !inLandscapeNow) {
        setLandscapeHint(true);
      } else {
        setLandscapeHint(false);
      }
    });
  }, [landscapeMode]);

  const [prefs, setPrefs] = useState<BoardPrefs>(DEFAULT_PREFS);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [installOpen, setInstallOpen] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('signup');
  const [ownerUsersOpen, setOwnerUsersOpen] = useState<boolean>(false);
  const [ownerWhatsAppOpen, setOwnerWhatsAppOpen] = useState<boolean>(false);
  const [ownerShareDocsOpen, setOwnerShareDocsOpen] = useState<boolean>(false);
  const [myDocumentsOpen, setMyDocumentsOpen] = useState<boolean>(false);
  const [selectedReaderBookId, setSelectedReaderBookId] = useState<string | null>(null);
  const [quickGuideOpen, setQuickGuideOpen] = useState<boolean>(false);
  const [isFileDragging, setIsFileDragging] = useState<boolean>(false);
  const fileDragDepthRef = useRef<number>(0);
  const [myDocumentsSyncing, setMyDocumentsSyncing] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileDoc | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [profileCheckedUid, setProfileCheckedUid] = useState<string | null>(null);
  const [vpnExtensionDetected, setVpnExtensionDetected] = useState<boolean>(false);
  const [vpnBannerDismissed, setVpnBannerDismissed] = useState<boolean>(false);
  const [cloudHydratedUid, setCloudHydratedUid] = useState<string | null>(null);
  const [cloudRetryTick, setCloudRetryTick] = useState<number>(0);
  const [classroomModalOpen, setClassroomModalOpen] = useState<boolean>(false);
  const [incomingSolverFiles, setIncomingSolverFiles] = useState<{
    id: number;
    files: File[];
  } | null>(null);
  const [clearInputSignal, setClearInputSignal] = useState<number>(0);
  const [hasSolverInput, setHasSolverInput] = useState<boolean>(false);
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const canManageUsers = isOwnerAdmin(currentUser);
  const [ownerWhatsAppSettings, setOwnerWhatsAppSettings] = useState<WhatsAppOwnerSettings>(() => ({
    whatsappNumber: '',
    shareUrl: DEFAULT_SHARED_APP_URL,
    shareMessage: buildDefaultWhatsAppMessage(DEFAULT_SHARED_APP_URL),
  }));

  useEffect(() => {
    if (!canManageUsers || !currentUser?.uid) {
      setOwnerWhatsAppSettings({
        whatsappNumber: '',
        shareUrl: DEFAULT_SHARED_APP_URL,
        shareMessage: buildDefaultWhatsAppMessage(DEFAULT_SHARED_APP_URL),
      });
      return;
    }
    let active = true;
    setOwnerWhatsAppSettings(readCachedOwnerWhatsAppSettings(currentUser.uid));
    void loadOwnerWhatsAppSettingsCloud(currentUser.uid)
      .then(({ settings }) => {
        if (active) setOwnerWhatsAppSettings(settings);
      })
      .catch(() => {
        // Keep cached/default Digi-MBS link ready so direct WhatsApp sharing always works
      });
    return () => {
      active = false;
    };
  }, [canManageUsers, currentUser?.uid]);

  const workspaceExistsInCloudRef = useRef<boolean>(false);
  const lastSavedWorkspaceFpRef = useRef<string>('');
  const autoSaveTimerRef = useRef<number | null>(null);
  const historySyncChainRef = useRef<Promise<void>>(Promise.resolve());
  const boardGenerationRef = useRef<number>(0);
  const myDocIdsInCloudRef = useRef<Set<string>>(new Set());
  const lastActiveUidRef = useRef<string | null>(null);
  const localSnapshotRef = useRef({
    prefs,
    activeTab,
    selectedClass,
    selectedTopicId,
    completedProblemIds,
    boardProblems,
    activeProblemIndex,
    visibleStepCount,
    boardSourceLabel,
    boardDefaultShowList,
    boardStartUnsolved,
    solverHistory,
    customProblemsByTopic,
  });

  localSnapshotRef.current = {
    prefs,
    activeTab,
    selectedClass,
    selectedTopicId,
    completedProblemIds,
    boardProblems,
    activeProblemIndex,
    visibleStepCount,
    boardSourceLabel,
    boardDefaultShowList,
    boardStartUnsolved,
    solverHistory,
    customProblemsByTopic,
  };

  const resetUserWorkspaceLocal = useCallback((uidToClear?: string | null) => {
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    workspaceExistsInCloudRef.current = false;
    lastSavedWorkspaceFpRef.current = '';
    myDocIdsInCloudRef.current = new Set();
    setCloudHydratedUid(null);
    setUserProfile(null);
    setSelectedClass(0);
    setClassPickerOpen(false);
    setCompletedProblemIds([]);
    setCustomProblemsByTopic({});
    setSolverHistory([]);
    setReaderBooks([]);
    setPrefs(DEFAULT_PREFS);
    setActiveTab('home');
    setSelectedTopicId(defaultTopic.id);
    setBoardSourceLabel(null);
    setBoardDefaultShowList(false);
    setBoardStartUnsolved(false);
    setBoardRightListOpen(false);
    setBoardUnsolvedIndices(new Set());
    setIsAutoPlaying(false);
    setIsBoardLoading(false);
    setBoardLoadingLabel(null);
    setBoardProblems([]);
    setActiveProblemIndex(0);
    setVisibleStepCount(0);
    setMyDocumentsOpen(false);
    setOwnerUsersOpen(false);
    setIncomingSolverFiles(null);
    clearLegacyUnscopedStorage();
    if (uidToClear) {
      clearUserScopedLocalStorage(uidToClear);
    }
  }, [defaultTopic]);

  const activeBoardSolution = boardProblems[activeProblemIndex] || null;
  const totalSteps = activeBoardSolution ? activeBoardSolution.steps.length : 0;

  useEffect(() => {
    clearLegacyUnscopedStorage();
    prewarmOfflineOcrAssets();
    void testConnection();
  }, []);

  useEffect(() => {
    const handleWindowError = (event: ErrorEvent) => {
      if (isLikelyVpnExtensionError(event.message, event.filename)) {
        setVpnExtensionDetected(true);
      }
    };
    window.addEventListener('error', handleWindowError);
    return () => window.removeEventListener('error', handleWindowError);
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((nextUser) => {
      const prevUid = lastActiveUidRef.current;
      const nextUid = nextUser?.uid ?? null;
      lastActiveUidRef.current = nextUid;
      setActiveStorageUserScope(nextUid);

      if (prevUid !== nextUid) {
        // Always wipe in-memory state when switching accounts or signing out
        // so User B can never see any of User A's input or output data.
        resetUserWorkspaceLocal(null);
        setProfileCheckedUid(null);
        if (nextUid) {
          const session = loadBoardSession(undefined, nextUid);
          setSelectedClass(loadSelectedClass(nextUid));
          setCompletedProblemIds(loadCompletedIds(nextUid));
          setCustomProblemsByTopic(loadCustomProblems(nextUid));
          setSolverHistory(loadSolverHistory(nextUid));
          setReaderBooks(loadSavedReaderBooks(nextUid));
          setPrefs(loadBoardPrefs(nextUid));
          if (session?.selectedTopicId) {
            const matched = MATH_TOPICS.find((t) => t.id === session.selectedTopicId);
            if (matched) setSelectedTopicId(matched.id);
          }
        }
      }

      setCurrentUser(nextUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, [resetUserWorkspaceLocal]);

  // Live listener on the signed-in user's own profile so the app unlocks immediately
  // when the owner clicks "Allow" (or locks if access is removed).
  useEffect(() => {
    if (!currentUser || canManageUsers) return;
    const uid = currentUser.uid;
    const unsubscribe = subscribeToUserProfile(
      uid,
      (profile) => {
        setUserProfile(profile);
        setProfileCheckedUid(uid);
      },
      () => {
        setProfileCheckedUid(uid);
      },
    );
    return () => unsubscribe();
  }, [currentUser?.uid, canManageUsers]);

  useEffect(() => {
    if (!currentUser || cloudHydratedUid === currentUser.uid) return;
    let cancelled = false;
    const uid = currentUser.uid;

    const hydrate = async () => {
      try {
        // Ensure /users/{uid} exists first so Firestore Master Gate allows child reads/writes
        const profile =
          userProfile && userProfile.uid === uid
            ? userProfile
            : await ensureUserProfile(currentUser);
        if (cancelled) return;
        if (profile) {
          setUserProfile(profile);
          setProfileCheckedUid(uid);
        } else {
          setProfileCheckedUid(uid);
          return;
        }

        // Wait for owner approval before loading cloud workspace & documents
        if (
          shouldRequireOwnerApproval({
            isSignedIn: true,
            isOwner: canManageUsers,
            subscriptionStatus: profile.subscriptionStatus ?? 'none',
          })
        ) {
          return;
        }

        const [cloud, cloudDocs] = await Promise.all([
          loadUserCloudData(uid),
          loadMyDocumentsCloud(uid).catch(() => [] as ExtractedReaderBook[]),
        ]);
        if (cancelled || !cloud) return;

        // Hydrate this user's private My Documents saved by user ID
        myDocIdsInCloudRef.current = new Set(cloudDocs.map((d) => d.id));
        if (cloudDocs.length > 0) {
          setReaderBooks(cloudDocs.slice(0, 30));
        }

        if (cloud.workspace) {
          const ws = cloud.workspace;
          const restoredTopic =
            MATH_TOPICS.find((t) => t.id === ws.selectedTopicId) || defaultTopic;

          setPrefs({
            theme: ws.theme,
            pattern: ws.pattern,
            fontSize: ws.fontSize,
          });
          setActiveTab(ws.activeTab);
          setSelectedClass(ws.selectedClass || 0);
          setSelectedTopicId(restoredTopic.id);
          setCompletedProblemIds(ws.completedProblemIds);
          // Keep the board blank when opening the app fresh
          setBoardProblems([]);
          setActiveProblemIndex(0);
          setVisibleStepCount(0);
          setBoardSourceLabel(null);
          setBoardDefaultShowList(false);
          setBoardStartUnsolved(false);
          setBoardUnsolvedIndices(new Set());
          setIsAutoPlaying(false);
          setSolverHistory(cloud.solverHistory);
          setCustomProblemsByTopic(cloud.customProblemsByTopic);

          workspaceExistsInCloudRef.current = true;
          lastSavedWorkspaceFpRef.current = buildWorkspaceFingerprint(ws);
        } else {
          // Brand-new account: start with clean isolated state (never copy stale cross-user data)
          const initialPayload = sanitizeWorkspacePayload(uid, {
            theme: DEFAULT_PREFS.theme,
            pattern: DEFAULT_PREFS.pattern,
            fontSize: DEFAULT_PREFS.fontSize,
            activeTab: 'home',
            selectedClass: 0,
            selectedTopicId: defaultTopic.id,
            completedProblemIds: [],
            boardSourceLabel: null,
            activeProblemIndex: 0,
            visibleStepCount: 0,
            boardDefaultShowList: false,
            boardStartUnsolved: false,
            boardProblems: [],
          });

          const saved = await saveUserWorkspaceState(uid, initialPayload, false);
          if (cancelled) return;
          if (saved) {
            workspaceExistsInCloudRef.current = true;
            lastSavedWorkspaceFpRef.current = buildWorkspaceFingerprint(initialPayload);
          }

          setSolverHistory(cloud.solverHistory);
          setCustomProblemsByTopic(cloud.customProblemsByTopic);
        }

        if (!cancelled) {
          setCloudHydratedUid(uid);
        }
      } catch {
        // Structured errors are already logged by handleFirestoreError; keep local mode active
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [
    currentUser,
    canManageUsers,
    userProfile?.uid,
    userProfile?.subscriptionStatus,
    cloudHydratedUid,
    cloudRetryTick,
    defaultTopic,
  ]);

  useEffect(() => {
    if (!currentUser || cloudHydratedUid === currentUser.uid) return;
    const handleOnline = () => setCloudRetryTick((n) => n + 1);
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [currentUser, cloudHydratedUid]);

  useEffect(() => {
    if (!currentUser || cloudHydratedUid !== currentUser.uid || isBoardLoading) return;
    const uid = currentUser.uid;
    const payload = sanitizeWorkspacePayload(uid, {
      theme: prefs.theme,
      pattern: prefs.pattern,
      fontSize: prefs.fontSize,
      activeTab,
      selectedClass,
      selectedTopicId,
      completedProblemIds,
      boardSourceLabel,
      activeProblemIndex,
      visibleStepCount,
      boardDefaultShowList,
      boardStartUnsolved,
      boardProblems,
    });
    const fp = buildWorkspaceFingerprint(payload);
    if (fp === lastSavedWorkspaceFpRef.current) return;

    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = window.setTimeout(() => {
      autoSaveTimerRef.current = null;
      void saveUserWorkspaceState(uid, payload, workspaceExistsInCloudRef.current)
        .then((ok) => {
          if (ok) {
            workspaceExistsInCloudRef.current = true;
            lastSavedWorkspaceFpRef.current = fp;
          }
        })
        .catch(() => {
          // Structured error already logged by handleFirestoreError
        });
    }, 1500);

    return () => {
      if (autoSaveTimerRef.current !== null) {
        window.clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
    };
  }, [
    currentUser,
    cloudHydratedUid,
    isBoardLoading,
    prefs,
    activeTab,
    selectedClass,
    selectedTopicId,
    completedProblemIds,
    boardProblems,
    activeProblemIndex,
    visibleStepCount,
    boardSourceLabel,
    boardDefaultShowList,
    boardStartUnsolved,
  ]);

  useEffect(() => {
    const uid = currentUser?.uid ?? null;
    const key = scopedStorageKey(STORAGE_CLASS_KEY, uid);
    if (!key) return;
    try {
      if (selectedClass >= 1 && selectedClass <= 12) {
        localStorage.setItem(key, String(selectedClass));
      } else {
        localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  }, [currentUser?.uid, selectedClass]);

  useEffect(() => {
    const key = scopedStorageKey(STORAGE_PROGRESS_KEY, currentUser?.uid ?? null);
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(completedProblemIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [currentUser?.uid, completedProblemIds]);

  useEffect(() => {
    const key = scopedStorageKey(STORAGE_CUSTOM_PROBLEMS_KEY, currentUser?.uid ?? null);
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(customProblemsByTopic));
    } catch {
      // Ignore storage quota issues
    }
  }, [currentUser?.uid, customProblemsByTopic]);

  useEffect(() => {
    const key = scopedStorageKey(STORAGE_HISTORY_KEY, currentUser?.uid ?? null);
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(solverHistory));
    } catch {
      // Ignore storage quota issues
    }
  }, [currentUser?.uid, solverHistory]);

  useEffect(() => {
    const key = scopedStorageKey(STORAGE_READER_BOOKS_KEY, currentUser?.uid ?? null);
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(readerBooks));
    } catch {
      // Ignore storage quota issues
    }
  }, [currentUser?.uid, readerBooks]);

  useEffect(() => {
    const key = scopedStorageKey(STORAGE_PREFS_KEY, currentUser?.uid ?? null);
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota issues
    }
  }, [currentUser?.uid, prefs]);

  useEffect(() => {
    const uid = currentUser?.uid ?? null;
    if (isBoardLoading || !uid) return;
    saveBoardSession(
      {
        activeTab,
        selectedTopicId,
        boardProblems,
        activeProblemIndex,
        visibleStepCount,
        boardSourceLabel,
        boardDefaultShowList,
        boardStartUnsolved,
      },
      undefined,
      uid,
    );
  }, [
    currentUser?.uid,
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
      showList = false,
      startUnsolved = false,
    ) => {
      boardGenerationRef.current += 1;
      const normalized = ensureQuestionNumbers(problems);
      setIsAutoPlaying(false);
      setIsBoardLoading(false);
      setBoardLoadingLabel(null);
      setBoardSourceLabel(sourceLabel ?? null);
      setBoardDefaultShowList(Boolean(showList && normalized.length > 1));
      setBoardStartUnsolved(startUnsolved);
      setBoardUnsolvedIndices(new Set());
      setBoardProblems(normalized);
      setActiveProblemIndex(index);
      setVisibleStepCount(0);
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl && activeEl.tagName === 'BUTTON' && !activeEl.matches(':focus-visible')) {
        activeEl.blur();
      }
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setActiveTab('home');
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
      const normalized = ensureQuestionNumbers(
        found.workedExamples.map((ex, i) => ({
          ...ex,
          questionNumber: ex.questionNumber || `Example ${i + 1}`,
        })),
      );
      boardGenerationRef.current += 1;
      setIsAutoPlaying(false);
      setIsBoardLoading(false);
      setBoardLoadingLabel(null);
      setBoardSourceLabel(found.title);
      setBoardDefaultShowList(false);
      setBoardStartUnsolved(false);
      setBoardUnsolvedIndices(new Set());
      setBoardProblems(normalized);
      setActiveProblemIndex(0);
      setVisibleStepCount(0);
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

  const handleStartNewUpload = useCallback(
    (
      fileLabel: string,
      options?: { savePrevious?: boolean; previousQuery?: string; previousFileNames?: string[] },
    ) => {
      let autoSavedPrevious = false;
      if (options?.savePrevious) {
        const previousProblems =
          boardProblems.length > 0
            ? boardProblems
            : solverHistory[0]?.problems ?? [];
        const incomingPrevFiles = Array.isArray(options.previousFileNames)
          ? options.previousFileNames.filter(Boolean)
          : [];
        const previousFileNames =
          incomingPrevFiles.length > 0
            ? incomingPrevFiles
            : previousProblems.length === 0 && !options.previousQuery?.trim() && boardSourceLabel
              ? [boardSourceLabel]
              : [];
        const autoDoc = buildAutoSavedMyDocumentFromWork({
          previousLabel: boardSourceLabel,
          previousQuery: options.previousQuery,
          previousProblems,
          previousFileNames,
          classLevel: selectedClass,
        });
        if (autoDoc) {
          autoSavedPrevious = true;
          const formatted = formatExtractedBookAsBookish(autoDoc);
          setReaderBooks((prev) =>
            [formatted, ...prev.filter((b) => b.id !== formatted.id)].slice(0, 30),
          );
          if (currentUser?.uid) {
            const uid = currentUser.uid;
            setMyDocumentsSyncing(true);
            void saveMyDocumentCloud(uid, formatted, false)
              .then((ok) => {
                if (ok) {
                  myDocIdsInCloudRef.current.add(formatted.id);
                }
              })
              .catch(() => {
                // Structured error already logged by handleFirestoreError; uid-scoped local copy kept
              })
              .finally(() => {
                setMyDocumentsSyncing(false);
              });
          }
        }
      }

      boardGenerationRef.current += 1;
      setIsAutoPlaying(false);
      setBoardProblems([]);
      setActiveProblemIndex(0);
      setVisibleStepCount(0);
      setBoardDefaultShowList(false);
      setBoardStartUnsolved(false);
      setBoardRightListOpen(false);
      setBoardUnsolvedIndices(new Set());
      setBoardSourceLabel(fileLabel);
      setIsBoardLoading(true);
      setBoardLoadingLabel(
        autoSavedPrevious
          ? 'Previous work saved to My Documents. Reading new file...'
          : 'Reading & solving all questions and parts...',
      );
      setSolverHistory([]);
      if (currentUser?.uid) {
        const uid = currentUser.uid;
        historySyncChainRef.current = historySyncChainRef.current
          .then(() => clearAllSolverHistoryCloud(uid))
          .catch(() => {
            // Structured error already logged by handleFirestoreError
          });
      }
      setActiveTab('home');
    },
    [boardProblems, boardSourceLabel, currentUser?.uid, selectedClass, solverHistory],
  );

  const handleUploadFailed = useCallback(() => {
    setIsBoardLoading(false);
    setBoardLoadingLabel(null);
    setActiveTab('solver');
  }, []);

  const handleSolvedWithHistory = (
    problems: MathSolution[],
    label?: string,
    options?: { replaceHistory?: boolean; sourceLabel?: string; showAllOnBoard?: boolean },
  ) => {
    const normalized = ensureQuestionNumbers(problems);
    const sourceLabel = options?.sourceLabel ?? label ?? null;
    loadSolutionsToBoard(normalized, 0, sourceLabel, Boolean(options?.showAllOnBoard));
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
    if (currentUser) {
      const uid = currentUser.uid;
      const shouldReplace = Boolean(options?.replaceHistory);
      historySyncChainRef.current = historySyncChainRef.current
        .then(async () => {
          if (shouldReplace) {
            await clearAllSolverHistoryCloud(uid);
          }
          await saveSolverHistoryItem(uid, newEntry);
        })
        .catch(() => {
          // Structured error already logged by handleFirestoreError
        });
    }
  };

  const handleSolveSingleProblem = useCallback(
    async (idx: number, problem: MathSolution): Promise<boolean> => {
      if (!isValidSelectedClass(selectedClass)) {
        setClassPickerOpen(true);
        return false;
      }
      const qText = (problem.question || '').trim();
      if (!qText) return false;
      const local = solveSingleMathLocally(qText);
      if (local) {
        const merged: MathSolution = {
          ...local,
          exercise: problem.exercise || local.exercise,
          topic: problem.topic || local.topic,
          questionNumber: problem.questionNumber || local.questionNumber || `Q${idx + 1}`,
        };
        setBoardProblems((prev) => prev.map((item, i) => (i === idx ? merged : item)));
        return true;
      }
      const cached = lookupCachedSolution(qText, undefined, undefined, selectedClass);
      const cachedSolved = cached?.[0];
      if (cachedSolved && cachedSolved.answer?.trim() && cachedSolved.steps.length > 0) {
        const merged: MathSolution = {
          ...cachedSolved,
          exercise: problem.exercise || cachedSolved.exercise,
          topic: problem.topic || cachedSolved.topic,
          questionNumber: problem.questionNumber || cachedSolved.questionNumber || `Q${idx + 1}`,
        };
        setBoardProblems((prev) => prev.map((item, i) => (i === idx ? merged : item)));
        return true;
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return false;
      }
      const gen = boardGenerationRef.current;
      try {
        const res = await fetch('/api/solve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: qText, selectedClass }),
        });
        const data = (await res.json()) as { problems?: MathSolution[] };
        if (gen !== boardGenerationRef.current) return false;
        const solved = data.problems?.[0];
        if (!res.ok || !solved || !solved.answer?.trim()) return false;
        saveCachedSolution(qText, [solved], undefined, undefined, selectedClass);
        const merged: MathSolution = {
          ...solved,
          exercise: problem.exercise || solved.exercise,
          topic: problem.topic || solved.topic,
          questionNumber: problem.questionNumber || solved.questionNumber || `Q${idx + 1}`,
        };
        setBoardProblems((prev) => prev.map((item, i) => (i === idx ? merged : item)));
        return true;
      } catch {
        return false;
      }
    },
    [selectedClass],
  );

  const handleSendClassroomTextToBoard = useCallback(
    async (query: string, sourceLabel: string) => {
      if (!isValidSelectedClass(selectedClass)) {
        setClassPickerOpen(true);
        return;
      }
      const clean = query.trim();
      if (!clean) return;
      const local = solveSingleMathLocally(clean);
      if (local) {
        loadSolutionsToBoard([local], 0, sourceLabel, false);
        return;
      }

      const cached = lookupCachedSolution(clean, undefined, undefined, selectedClass);
      if (cached && cached.length > 0) {
        loadSolutionsToBoard(cached, 0, sourceLabel, false);
        return;
      }

      if (typeof navigator === 'undefined' || navigator.onLine) {
        const gen = ++boardGenerationRef.current;
        setIsAutoPlaying(false);
        setIsBoardLoading(true);
        setBoardLoadingLabel(`Solving "${sourceLabel}"...`);
        setBoardSourceLabel(sourceLabel);
        try {
          const res = await fetch('/api/solve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: clean, selectedClass }),
          });
          const data = (await res.json()) as { problems?: MathSolution[] };
          if (gen !== boardGenerationRef.current) return;
          if (res.ok && data.problems && data.problems.length > 0) {
            saveCachedSolution(clean, data.problems, undefined, undefined, selectedClass);
            loadSolutionsToBoard(data.problems, 0, sourceLabel, false);
            return;
          }
        } catch {
          if (gen !== boardGenerationRef.current) return;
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
    [loadSolutionsToBoard, selectedClass],
  );

  const handleAddCustomProblems = (topicId: string, newProblems: PracticeProblem[]) => {
    setCustomProblemsByTopic((prev) => ({
      ...prev,
      [topicId]: [...(prev[topicId] || []), ...newProblems],
    }));
    if (currentUser && newProblems.length > 0) {
      void saveCustomProblemsCloud(currentUser.uid, topicId, newProblems).catch(() => {
        // Structured error already logged by handleFirestoreError
      });
    }
  };

  const handleNextStep = useCallback(() => {
    if (!activeBoardSolution || solvingStepRef.current) return;
    setExitListSignal((n) => n + 1);

    // If the active question (or part) is unsolved, solve it first and reveal Step 1
    if (activeBoardSolution.steps.length === 0) {
      solvingStepRef.current = true;
      setIsSolvingStep(true);
      setIsAutoPlaying(false);
      void handleSolveSingleProblem(activeProblemIndex, activeBoardSolution)
        .then((ok) => {
          if (ok) {
            setVisibleStepCount(1);
          }
        })
        .finally(() => {
          solvingStepRef.current = false;
          setIsSolvingStep(false);
        });
      return;
    }

    // If more steps remain in the active question, reveal the next step
    if (visibleStepCount < activeBoardSolution.steps.length) {
      const next = Math.min(visibleStepCount + 1, activeBoardSolution.steps.length);
      if (next >= activeBoardSolution.steps.length) {
        setIsAutoPlaying(false);
      }
      setVisibleStepCount(next);
      return;
    }

    // All steps of the current question/part are revealed — advance to the next question/part
    if (activeProblemIndex < boardProblems.length - 1) {
      setIsAutoPlaying(false);
      setActiveProblemIndex((prev) => Math.min(prev + 1, boardProblems.length - 1));
      setVisibleStepCount(0);
    }
  }, [
    activeBoardSolution,
    activeProblemIndex,
    boardProblems.length,
    visibleStepCount,
    handleSolveSingleProblem,
  ]);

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
    boardGenerationRef.current += 1;
    setIsAutoPlaying(false);
    setIsBoardLoading(false);
    setBoardLoadingLabel(null);
    setBoardSourceLabel(null);
    setBoardDefaultShowList(false);
    setBoardStartUnsolved(false);
    setBoardRightListOpen(false);
    setBoardUnsolvedIndices(new Set());
    setBoardProblems([]);
    setActiveProblemIndex(0);
    setVisibleStepCount(0);
  }, []);

  const handleDeleteAllInputAndOutput = useCallback(() => {
    handleClear();
    setIncomingSolverFiles(null);
    setHasSolverInput(false);
    setClearInputSignal((n) => n + 1);
  }, [handleClear]);

  const handleDeleteBoardProblem = useCallback(
    (idx: number) => {
      setIsAutoPlaying(false);
      setVisibleStepCount(0);
      setBoardProblems((prev) => {
        if (idx < 0 || idx >= prev.length) return prev;
        const next = prev.filter((_, i) => i !== idx);
        if (next.length === 0) {
          setBoardSourceLabel(null);
          setBoardDefaultShowList(false);
          setBoardStartUnsolved(false);
          setBoardRightListOpen(false);
          setBoardUnsolvedIndices(new Set());
          setActiveProblemIndex(0);
        } else {
          setActiveProblemIndex((curr) => {
            if (idx < curr) return curr - 1;
            return Math.min(curr, next.length - 1);
          });
        }
        return next;
      });
    },
    [],
  );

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

  const handleNextQuestion = useCallback(() => {
    if (boardProblems.length <= 1) return;
    setActiveProblemIndex((prev) => {
      const next = Math.min(prev + 1, boardProblems.length - 1);
      if (next !== prev) {
        setIsAutoPlaying(false);
        setVisibleStepCount(0);
      }
      return next;
    });
  }, [boardProblems.length]);

  const handlePrevQuestion = useCallback(() => {
    if (boardProblems.length <= 1) return;
    setActiveProblemIndex((prev) => {
      const next = Math.max(prev - 1, 0);
      if (next !== prev) {
        setIsAutoPlaying(false);
        setVisibleStepCount(0);
      }
      return next;
    });
  }, [boardProblems.length]);

  // Keyboard shortcuts for Windows/Desktop classroom navigation
  useEffect(() => {
    const tabByDigit: Record<string, WorkspaceTab> = {
      '1': 'home',
      '2': 'reader',
      '3': 'topics',
      '4': 'practice',
      '5': 'figures',
      '6': 'classroom',
      '7': 'solver',
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.repeat) return;
      if (!authReady || !currentUser) return;

      const activeEl = document.activeElement as HTMLElement | null;
      const tag = activeEl?.tagName;
      const inEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(activeEl?.isContentEditable);

      const modalOpen =
        exportOpen ||
        installOpen ||
        authModalOpen ||
        classroomModalOpen ||
        ownerUsersOpen ||
        myDocumentsOpen ||
        classPickerOpen ||
        quickGuideOpen ||
        ownerWhatsAppOpen;

      // Global shortcut help (Windows F1 or ?)
      if ((e.key === 'F1' || (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey)) && !inEditable) {
        if (!modalOpen || quickGuideOpen) {
          e.preventDefault();
          setQuickGuideOpen((v) => !v);
        }
        return;
      }

      // Global Ctrl/Cmd shortcuts
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !modalOpen) {
        if (e.key.toLowerCase() === 'e' && !e.shiftKey) {
          e.preventDefault();
          setExportOpen(true);
          return;
        }
        if (e.key.toLowerCase() === 'd' && e.shiftKey) {
          e.preventDefault();
          setMyDocumentsOpen(true);
          return;
        }
      }

      // Alt+1..7 to switch workspace tabs from anywhere
      if (e.altKey && !e.ctrlKey && !e.metaKey && !modalOpen && tabByDigit[e.key]) {
        e.preventDefault();
        setActiveTab(tabByDigit[e.key]);
        return;
      }

      if (inEditable || modalOpen || activeTab === 'reader') {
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

      if (isSpace) {
        e.preventDefault();
        if (e.shiftKey) {
          handlePrevStep();
        } else {
          handleNextStep();
        }
      } else if (e.key === 'ArrowRight' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        handleNextQuestion();
      } else if (e.key === 'ArrowLeft' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        handlePrevQuestion();
      } else if (e.key.toLowerCase() === 'a' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        handleShowAll();
      } else if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        handleReplay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    authReady,
    currentUser,
    activeTab,
    exportOpen,
    installOpen,
    authModalOpen,
    classroomModalOpen,
    ownerUsersOpen,
    myDocumentsOpen,
    classPickerOpen,
    quickGuideOpen,
    ownerWhatsAppOpen,
    handlePrevStep,
    handleNextStep,
    handleNextQuestion,
    handlePrevQuestion,
    handleShowAll,
    handleReplay,
  ]);

  const handleSaveReaderBook = useCallback(
    (book: ExtractedReaderBook) => {
      const formatted = formatExtractedBookAsBookish(book);
      setReaderBooks((prev) =>
        [formatted, ...prev.filter((b) => b.id !== formatted.id)].slice(0, 30),
      );
      if (currentUser?.uid) {
        const uid = currentUser.uid;
        const alreadyInCloud = myDocIdsInCloudRef.current.has(formatted.id);
        setMyDocumentsSyncing(true);
        void saveMyDocumentCloud(uid, formatted, alreadyInCloud)
          .then((ok) => {
            if (ok) {
              myDocIdsInCloudRef.current.add(formatted.id);
            }
          })
          .catch(() => {
            // Structured error already logged by handleFirestoreError; local uid-scoped copy kept
          })
          .finally(() => {
            setMyDocumentsSyncing(false);
          });
      }
    },
    [currentUser?.uid],
  );

  const handleSaveCurrentBoardToMyDocuments = useCallback((): boolean => {
    if (boardProblems.length === 0) return false;
    const autoDoc = buildAutoSavedMyDocumentFromWork({
      previousLabel: boardSourceLabel || 'Saved Board Notes',
      previousProblems: boardProblems,
      classLevel: selectedClass,
    });
    if (!autoDoc) return false;
    handleSaveReaderBook(autoDoc);
    return true;
  }, [boardProblems, boardSourceLabel, selectedClass, handleSaveReaderBook]);

  const handleDeleteReaderBook = useCallback(
    (bookId: string) => {
      setReaderBooks((prev) => prev.filter((b) => b.id !== bookId));
      if (currentUser?.uid) {
        const uid = currentUser.uid;
        myDocIdsInCloudRef.current.delete(bookId);
        void deleteMyDocumentCloud(uid, bookId).catch(() => {
          // Structured error already logged by handleFirestoreError
        });
      }
    },
    [currentUser?.uid],
  );

  const handleDeleteAllReaderBooks = useCallback(() => {
    setReaderBooks([]);
    myDocIdsInCloudRef.current.clear();
    if (currentUser?.uid) {
      const uid = currentUser.uid;
      setMyDocumentsSyncing(true);
      void deleteAllMyDocumentsCloud(uid)
        .catch(() => {
          // Structured error already logged by handleFirestoreError
        })
        .finally(() => {
          setMyDocumentsSyncing(false);
        });
    }
  }, [currentUser?.uid]);

  const handleDeleteAllInputData = useCallback(async () => {
    handleDeleteAllInputAndOutput();
    setSolverHistory([]);
    setReaderBooks([]);
    myDocIdsInCloudRef.current.clear();
    clearUserInputLocalStorage(currentUser?.uid ?? null);
    if (currentUser?.uid) {
      const uid = currentUser.uid;
      setMyDocumentsSyncing(true);
      try {
        await Promise.all([
          clearAllSolverHistoryCloud(uid),
          deleteAllMyDocumentsCloud(uid),
        ]);
      } finally {
        setMyDocumentsSyncing(false);
      }
    }
  }, [currentUser?.uid, handleDeleteAllInputAndOutput]);

  const handleSelectWorkspaceTab = useCallback((tab: WorkspaceTab) => {
    setActiveTab(tab);
    setPanelOpen(true);
  }, []);

  const handlePickFilesFromMenu = useCallback(
    (files: File[]) => {
      if (!files.length) return;
      if (!isValidSelectedClass(selectedClass)) {
        setClassPickerOpen(true);
        return;
      }
      setActiveTab('home');
      setIncomingSolverFiles({ id: Date.now(), files });
    },
    [selectedClass],
  );

  const handleConsumeIncomingFiles = useCallback(() => {
    setIncomingSolverFiles(null);
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-[#f3f2f1] text-slate-700 p-4">
        <span className="inline-flex items-center justify-center w-12 h-12 rounded-xl overflow-hidden bg-[#0a1732] ring-1 ring-slate-300 shadow-md">
          <img
            src="/assets/aistudio/Gemini_Generated_Image_d616e6879ed27705__1__64f5b802.jpeg"
            alt="Digi-MBS logo"
            className="w-full h-full object-cover scale-[1.85] origin-[50%_40%]"
          />
        </span>
        <p className="mt-3 font-display text-sm font-semibold text-slate-700">Loading Digi-MBS…</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <AuthModal
          open={true}
          required={true}
          initialMode="signup"
          showInstallButton={!isInstalled}
          onOpenInstall={() => setInstallOpen(true)}
          isInstallable={isInstallable}
          isInstalled={isInstalled}
          platform={platform}
          onInstall={install}
          vpnWarning={vpnExtensionDetected}
          onAuthenticated={(profile) => {
            if (profile) {
              setUserProfile(profile);
              setProfileCheckedUid(profile.uid);
            }
          }}
        />
        <InstallAppModal
          open={installOpen}
          isInstallable={isInstallable}
          isInstalled={isInstalled}
          platform={platform}
          onInstall={install}
          onClose={() => setInstallOpen(false)}
        />
        <OfflineIndicator />
      </>
    );
  }

  // Brief check while fetching the non-owner user's approval status so there is no workspace flash
  if (!canManageUsers && profileCheckedUid !== currentUser.uid) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-[#f3f2f1] text-slate-700 p-4">
        <span className="inline-flex items-center justify-center w-12 h-12 rounded-xl overflow-hidden bg-[#0a1732] ring-1 ring-slate-300 shadow-md">
          <img
            src="/assets/aistudio/Gemini_Generated_Image_d616e6879ed27705__1__64f5b802.jpeg"
            alt="Digi-MBS logo"
            className="w-full h-full object-cover scale-[1.85] origin-[50%_40%]"
          />
        </span>
        <p className="mt-3 font-display text-sm font-semibold text-slate-700">
          Checking account approval…
        </p>
      </div>
    );
  }

  if (
    shouldRequireOwnerApproval({
      isSignedIn: true,
      isOwner: canManageUsers,
      subscriptionStatus: userProfile?.subscriptionStatus ?? 'none',
    })
  ) {
    return (
      <>
        <PendingApprovalGate
          userName={userProfile?.name || currentUser.displayName || 'Digi-MBS User'}
          userEmail={userProfile?.email || currentUser.email || ''}
          subscriptionStatus={userProfile?.subscriptionStatus ?? 'none'}
          showInstallButton={!isInstalled}
          isInstalled={isInstalled}
          vpnWarning={vpnExtensionDetected}
          onOpenInstall={() => setInstallOpen(true)}
          onRequestAccess={async () => {
            const nextStatus = await requestAppSubscription();
            setUserProfile((prev) =>
              prev
                ? { ...prev, subscriptionStatus: nextStatus }
                : {
                    uid: currentUser.uid,
                    name: currentUser.displayName || 'Digi-MBS User',
                    email: currentUser.email || '',
                    authProvider: currentUser.providerData.some((p) => p.providerId === 'google.com')
                      ? 'google'
                      : 'password',
                    subscriptionStatus: nextStatus,
                  },
            );
          }}
          onCheckStatus={async () => {
            const latest = await fetchUserProfile(currentUser.uid);
            if (latest) setUserProfile(latest);
          }}
          onSignOut={async () => {
            const signingOutUid = currentUser.uid;
            await signOutAccount();
            setActiveStorageUserScope(null);
            setProfileCheckedUid(null);
            resetUserWorkspaceLocal(signingOutUid);
          }}
        />
        <InstallAppModal
          open={installOpen}
          isInstallable={isInstallable}
          isInstalled={isInstalled}
          platform={platform}
          onInstall={install}
          onClose={() => setInstallOpen(false)}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div
      id="top"
      className="mobile-landscape-shell min-h-dvh lg:h-screen lg:overflow-hidden flex flex-col bg-white text-[#201f1e]"
      onDragEnter={(e) => {
        if (activeTab === 'reader') return;
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
          fileDragDepthRef.current += 1;
          setIsFileDragging(true);
        }
      }}
      onDragOver={(e) => {
        if (activeTab === 'reader') return;
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
        }
      }}
      onDragLeave={(e) => {
        if (activeTab === 'reader') return;
        if (e.dataTransfer?.types?.includes('Files')) {
          fileDragDepthRef.current = Math.max(0, fileDragDepthRef.current - 1);
          if (fileDragDepthRef.current === 0) setIsFileDragging(false);
        }
      }}
      onDrop={(e) => {
        if (activeTab === 'reader') return;
        fileDragDepthRef.current = 0;
        setIsFileDragging(false);
        const dropped = Array.from(e.dataTransfer?.files || []);
        if (dropped.length > 0) {
          e.preventDefault();
          handlePickFilesFromMenu(dropped);
        }
      }}
    >
      {isFileDragging && (
        <div
          data-testid="global-file-drop-overlay"
          className="no-print pointer-events-none fixed inset-0 z-[160] bg-[#185abd]/20 backdrop-blur-[2px] flex items-center justify-center p-6"
        >
          <div className="rounded-2xl border-2 border-dashed border-[#185abd] bg-white/95 shadow-2xl px-8 py-6 text-center max-w-sm">
            <p className="font-display text-lg font-bold text-[#185abd]">
              Drop file to read &amp; solve
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Supports PDF, MS Word (.docx/.doc), text, and images/photos
            </p>
          </div>
        </div>
      )}
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectWorkspaceTab}
        onOpenExport={() => setExportOpen(true)}
        onPickFiles={handlePickFilesFromMenu}
        documentTitle={boardSourceLabel || activeBoardSolution?.topic || 'Digi-MBS Document'}
        showInstallButton={!isInstalled}
        onOpenInstall={() => setInstallOpen(true)}
        panelOpen={panelOpen}
        onTogglePanel={() => setPanelOpen((v) => !v)}
        accountName={currentUser?.displayName}
        accountEmail={currentUser?.email}
        emailVerified={Boolean(currentUser?.emailVerified)}
        isSignedIn={Boolean(currentUser)}
        authReady={authReady}
        userProfile={userProfile}
        onOpenAuth={(mode) => {
          setAuthModalMode(mode);
          setAuthModalOpen(true);
        }}
        onUpdateAccountName={async (nextName) => {
          const updated = await updateAccountDisplayName(nextName);
          if (updated) setUserProfile(updated);
        }}
        onSendVerificationEmail={sendAccountVerificationEmail}
        onDeleteAllInputData={handleDeleteAllInputData}
        onSignOut={async () => {
          const signingOutUid = currentUser?.uid ?? null;
          setOwnerUsersOpen(false);
          setOwnerWhatsAppOpen(false);
          setOwnerShareDocsOpen(false);
          setMyDocumentsOpen(false);
          await signOutAccount();
          setActiveStorageUserScope(null);
          resetUserWorkspaceLocal(signingOutUid);
        }}
        showOwnerUsersButton={canManageUsers}
        onOpenOwnerUsers={() => setOwnerUsersOpen(true)}
        onOpenOwnerShareDocs={() => setOwnerShareDocsOpen(true)}
        subscriptionStatus={userProfile?.subscriptionStatus ?? 'none'}
        onSubscribe={async () => {
          const nextStatus = await requestAppSubscription();
          setUserProfile((prev) =>
            prev
              ? { ...prev, subscriptionStatus: nextStatus }
              : currentUser
                ? {
                    uid: currentUser.uid,
                    name: currentUser.displayName || 'Digi-MBS User',
                    email: currentUser.email || '',
                    authProvider: currentUser.providerData.some((p) => p.providerId === 'google.com')
                      ? 'google'
                      : 'password',
                    subscriptionStatus: nextStatus,
                  }
                : null,
          );
        }}
        selectedClass={selectedClass}
        onOpenClassPicker={() => setClassPickerOpen(true)}
        landscapeMode={landscapeMode}
        onToggleLandscape={handleToggleLandscape}
        readerBooks={readerBooks}
        onOpenMyDocuments={() => setMyDocumentsOpen(true)}
        onOpenReaderExerciseOnBoard={(solutions, sourceLabel, showList, initialIndex) => {
          setActiveTab('home');
          loadSolutionsToBoard(solutions, initialIndex ?? 0, sourceLabel, Boolean(showList));
        }}
        onOpenQuickGuide={() => setQuickGuideOpen(true)}
      />

      {vpnExtensionDetected && !vpnBannerDismissed && (
        <div
          role="alert"
          data-testid="workspace-vpn-warning-banner"
          className="no-print bg-red-50 border-b border-red-200 px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-red-800"
        >
          <span>
            VPN / proxy extension detected — VPN is not allowed. Disable it in browser extensions
            and reload.
          </span>
          <button
            type="button"
            onClick={() => setVpnBannerDismissed(true)}
            className="text-red-700 hover:text-red-900 underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {landscapeHint && (
        <div
          role="status"
          data-testid="mobile-landscape-hint"
          className="no-print lg:hidden bg-blue-50 border-b border-blue-200 px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] font-medium text-[#0f4799]"
        >
          <span>Rotate your phone sideways for full landscape split view.</span>
          <button
            type="button"
            onClick={() => setLandscapeHint(false)}
            className="px-2 py-0.5 rounded bg-white border border-blue-200 text-[#185abd] font-semibold shrink-0"
          >
            OK
          </button>
        </div>
      )}

      <main
        className={
          activeTab === 'reader'
            ? 'mobile-landscape-main w-full flex-1 lg:min-h-0 flex flex-col lg:overflow-hidden pb-[calc(3.75rem+env(safe-area-inset-bottom))] lg:pb-0'
            : activeTab === 'home'
              ? 'mobile-landscape-main w-full flex-1 lg:min-h-0 flex flex-col pb-[calc(3.75rem+env(safe-area-inset-bottom))] lg:pb-0'
              : activeTab === 'solver'
                ? 'mobile-landscape-main mobile-landscape-main-solver w-full flex-1 lg:min-h-0 flex flex-col pb-[calc(3.75rem+env(safe-area-inset-bottom))] lg:pb-0'
                : `mobile-landscape-main mobile-landscape-main-split w-full flex-1 lg:min-h-0 grid grid-cols-1 items-stretch pb-[calc(3.75rem+env(safe-area-inset-bottom))] lg:pb-0 ${
                    !panelOpen
                      ? 'lg:grid-cols-1'
                      : boardRightListOpen
                        ? 'lg:grid-cols-[310px_1fr]'
                        : 'lg:grid-cols-[356px_1fr]'
                  }`
        }
      >
        {activeTab === 'reader' ? (
          <div className="flex-1 min-h-0 flex flex-col">
            <BookReaderPanel
              key={currentUser?.uid || 'signed-out'}
              selectedClass={selectedClass}
              books={readerBooks}
              initialActiveBookId={selectedReaderBookId}
              onSaveBook={handleSaveReaderBook}
              onDeleteBook={handleDeleteReaderBook}
              onChangeClass={(lvl) => setSelectedClass(lvl)}
              onOpenClassPicker={() => setClassPickerOpen(true)}
              onOpenOnBoard={(solutions, sourceLabel, showList, initialIndex) => {
                setActiveTab('home');
                loadSolutionsToBoard(solutions, initialIndex ?? 0, sourceLabel, Boolean(showList));
              }}
            />
          </div>
        ) : (
        <>
        <section
          className={`no-print min-w-0 bg-[#faf9f8] ${
            activeTab === 'home'
              ? 'hidden'
              : activeTab === 'solver'
                ? `mobile-landscape-sidebar order-1 lg:order-2 flex-1 lg:flex-none shrink-0 border-b lg:border-b-0 lg:border-t border-[#e5e7eb] p-0 lg:max-h-[38vh] overflow-y-auto ${
                    !panelOpen ? 'lg:hidden' : ''
                  }`
                : `mobile-landscape-sidebar order-1 flex-1 lg:flex-none lg:min-h-0 lg:overflow-y-auto lg:border-r border-[#d2d0ce] p-3 ${
                    !panelOpen ? 'lg:hidden' : ''
                  }`
          }`}
          aria-label="Learning controls"
        >
          {activeTab === 'topics' && (
            <TopicExplorerPanel
              key={currentUser?.uid || 'signed-out'}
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
              key={currentUser?.uid || 'signed-out'}
              topics={MATH_TOPICS}
              selectedTopicId={selectedTopicId}
              customProblemsByTopic={customProblemsByTopic}
              completedProblemIds={completedProblemIds}
              onSelectTopic={handleSelectTopic}
              onMarkProblemCompleted={handleMarkCompleted}
              onResetTopicProgress={handleResetTopicProgress}
              onLoadSolution={(sol) => loadSolutionsToBoard([sol], 0, sol.topic || null)}
              onLoadSolutions={(solutions, startIndex = 0, sourceLabel) =>
                loadSolutionsToBoard(solutions, startIndex, sourceLabel, false)
              }
              onAddCustomProblems={handleAddCustomProblems}
              userSelectedClass={selectedClass}
            />
          )}

          <div className={activeTab === 'solver' ? '' : 'hidden'}>
            <SolverPanel
              key={currentUser?.uid || 'signed-out'}
              layout="bottom"
              selectedClass={selectedClass}
              onOpenClassPicker={() => setClassPickerOpen(true)}
              incomingFiles={incomingSolverFiles}
              onIncomingFilesConsumed={handleConsumeIncomingFiles}
              onSolved={handleSolvedWithHistory}
              onLoadUnsolvedList={(items, label, startUnsolved) =>
                loadSolutionsToBoard(items, 0, label, false, startUnsolved)
              }
              onStartUpload={handleStartNewUpload}
              onUploadFailed={handleUploadFailed}
              clearInputSignal={clearInputSignal}
              hasOutput={boardProblems.length > 0 || isBoardLoading}
              onDeleteAll={handleDeleteAllInputAndOutput}
              onInputPresenceChange={setHasSolverInput}
              history={solverHistory}
              onLoadHistory={(entry) =>
                loadSolutionsToBoard(entry.problems, 0, entry.label, false)
              }
              onDeleteHistoryItem={(entryId) => {
                setSolverHistory((prev) => prev.filter((item) => item.id !== entryId));
                if (currentUser) {
                  const uid = currentUser.uid;
                  historySyncChainRef.current = historySyncChainRef.current
                    .then(() => deleteSolverHistoryItemCloud(uid, entryId))
                    .catch(() => {
                      // Structured error already logged by handleFirestoreError
                    });
                }
              }}
              onClearHistory={() => {
                setSolverHistory([]);
                if (currentUser) {
                  const uid = currentUser.uid;
                  historySyncChainRef.current = historySyncChainRef.current
                    .then(() => clearAllSolverHistoryCloud(uid))
                    .catch(() => {
                      // Structured error already logged by handleFirestoreError
                    });
                }
              }}
            />
          </div>

          {activeTab === 'figures' && (
            <GeometryFiguresPanel
              key={currentUser?.uid || 'signed-out'}
              onLoadFigure={(solution) => {
                loadSolutionsToBoard([solution], 0, solution.topic, false);
              }}
            />
          )}

          {activeTab === 'classroom' && (
            <ClassroomPanel
              key={currentUser?.uid || 'signed-out'}
              activeBoardSolution={activeBoardSolution}
              onSendTextToBoard={handleSendClassroomTextToBoard}
              onModalOpenChange={setClassroomModalOpen}
            />
          )}
        </section>

        <section
          className={
            boardFullscreen
              ? 'order-1 min-w-0 relative z-50 bg-white flex flex-col'
              : activeTab === 'home'
                ? 'mobile-landscape-board-pane order-1 flex-1 min-w-0 lg:min-h-0 lg:overflow-hidden bg-white flex flex-col'
                : activeTab === 'solver'
                  ? 'mobile-landscape-board-pane hidden lg:flex lg:order-1 lg:flex-1 min-w-0 lg:min-h-0 lg:overflow-hidden bg-white flex-col'
                  : 'mobile-landscape-board-pane hidden lg:flex lg:order-2 min-w-0 lg:min-h-0 lg:overflow-hidden bg-white flex-col'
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
            selectedClass={selectedClass}
            landscapeMode={landscapeMode}
            onToggleLandscape={handleToggleLandscape}
            onSelectProblemIndex={handleSelectProblemIndex}
            onPrevStep={handlePrevStep}
            onNextStep={handleNextStep}
            onToggleAutoPlay={handleToggleAutoPlay}
            onShowAll={handleShowAll}
            onReplay={handleReplay}
            onClear={handleClear}
            onDeleteAll={handleDeleteAllInputAndOutput}
            canDeleteAll={hasSolverInput}
            onDeleteProblem={handleDeleteBoardProblem}
            onChangeTheme={(theme) => setPrefs((p) => ({ ...p, theme }))}
            onChangePattern={(pattern) => setPrefs((p) => ({ ...p, pattern }))}
            onChangeFontSize={(fontSize) => setPrefs((p) => ({ ...p, fontSize }))}
            onSolveSingleProblem={handleSolveSingleProblem}
            isSolvingStep={isSolvingStep}
            exitListSignal={exitListSignal}
            onRightListOpenChange={setBoardRightListOpen}
            onFullscreenChange={setBoardFullscreen}
            onUnsolvedIndicesChange={setBoardUnsolvedIndices}
            myDocsCount={readerBooks.length}
            onSaveToMyDocuments={handleSaveCurrentBoardToMyDocuments}
            onQuickAction={(action) => {
              if (action === 'upload') {
                (document.querySelector('[data-testid="file-menu-upload-input"]') as HTMLInputElement | null)?.click();
              } else if (action === 'camera') {
                (document.querySelector('[data-testid="file-menu-camera-input"]') as HTMLInputElement | null)?.click();
              } else if (action === 'solver') {
                setActiveTab('solver');
              } else if (action === 'reader') {
                setActiveTab('reader');
              } else if (action === 'topics') {
                setActiveTab('topics');
              } else if (action === 'practice') {
                setActiveTab('practice');
              } else if (action === 'docs') {
                setMyDocumentsOpen(true);
              } else if (action === 'guide') {
                setQuickGuideOpen(true);
              }
            }}
          />
        </section>
        </>
        )}
      </main>

      <ExportModal
        open={exportOpen}
        problems={boardProblems}
        unsolvedIndices={boardUnsolvedIndices}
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

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(profile) => {
          if (profile) setUserProfile(profile);
        }}
      />

      {canManageUsers && (
        <OwnerUsersModal
          open={ownerUsersOpen}
          onClose={() => setOwnerUsersOpen(false)}
        />
      )}

      {canManageUsers && currentUser && (
        <WhatsAppShareModal
          open={ownerWhatsAppOpen}
          ownerUid={currentUser.uid}
          ownerEmail={currentUser.email}
          onClose={() => setOwnerWhatsAppOpen(false)}
          onSettingsSaved={(saved) => setOwnerWhatsAppSettings(saved)}
        />
      )}

      {canManageUsers && currentUser && (
        <OwnerShareDocsModal
          open={ownerShareDocsOpen}
          ownerEmail={currentUser.email}
          books={readerBooks}
          onClose={() => setOwnerShareDocsOpen(false)}
          onCustomizeWhatsApp={() => {
            setOwnerShareDocsOpen(false);
            setOwnerWhatsAppOpen(true);
          }}
        />
      )}

      <MyDocumentsModal
        open={myDocumentsOpen}
        books={readerBooks}
        ownerLabel={currentUser?.email || currentUser?.displayName || null}
        isSyncing={myDocumentsSyncing}
        onClose={() => setMyDocumentsOpen(false)}
        onOpenReaderTab={() => setActiveTab('reader')}
        onOpenBookInReader={(bookId) => {
          setSelectedReaderBookId(bookId);
          setActiveTab('reader');
        }}
        onUpdateBook={handleSaveReaderBook}
        onDeleteBook={handleDeleteReaderBook}
        onDeleteAllBooks={handleDeleteAllReaderBooks}
        onOpenOnBoard={(solutions, sourceLabel, showList, initialIndex) => {
          setActiveTab('home');
          loadSolutionsToBoard(solutions, initialIndex ?? 0, sourceLabel, Boolean(showList));
        }}
      />

      <ClassSelectorModal
        open={classPickerOpen || (Boolean(currentUser) && cloudHydratedUid === currentUser?.uid && selectedClass === 0)}
        selectedClass={selectedClass}
        required={selectedClass === 0}
        onSelectClass={(lvl) => {
          setSelectedClass(lvl);
          setClassPickerOpen(false);
        }}
        onClose={() => setClassPickerOpen(false)}
      />

      <QuickGuideModal
        open={quickGuideOpen}
        onClose={() => setQuickGuideOpen(false)}
        onOpenInstall={!isInstalled ? () => setInstallOpen(true) : undefined}
      />

      <MobileBottomNav
        activeTab={activeTab}
        canNextStep={Boolean(
          activeBoardSolution &&
            !isSolvingStep &&
            (totalSteps === 0 ||
              visibleStepCount < totalSteps ||
              activeProblemIndex < boardProblems.length - 1),
        )}
        onSelectTab={setActiveTab}
        onNextStep={handleNextStep}
        myDocsCount={readerBooks.length}
        isSignedIn={Boolean(currentUser)}
        showInstallButton={!isInstalled}
        landscapeMode={landscapeMode}
        onOpenMyDocuments={() => setMyDocumentsOpen(true)}
        onOpenExport={() => setExportOpen(true)}
        onToggleLandscape={handleToggleLandscape}
        onOpenInstall={() => setInstallOpen(true)}
        onOpenQuickGuide={() => setQuickGuideOpen(true)}
      />

      <OfflineIndicator />
    </div>
  );
}
