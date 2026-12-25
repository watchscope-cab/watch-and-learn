import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  BookOpen,
  ClipboardList,
  ExternalLink,
  FolderOpen,
  GraduationCap,
  Loader2,
  LogOut,
  Megaphone,
  Plus,
  RefreshCw,
  Send,
  Tag,
  Trash2,
  Users,
  WifiOff,
} from 'lucide-react';
import type { MathSolution } from '../types/math';
import {
  createAnnouncement,
  createCourseWork,
  createCourseWorkMaterial,
  createTopic,
  deleteAnnouncement,
  deleteCourseWork,
  deleteCourseWorkMaterial,
  deleteTopic,
  listAnnouncements,
  listCourses,
  listCourseWork,
  listCourseWorkMaterials,
  listMySubmissions,
  listStudents,
  listTeachers,
  listTopics,
  type ClassroomAnnouncement,
  type ClassroomCourse,
  type ClassroomCourseWork,
  type ClassroomCourseWorkMaterial,
  type ClassroomStudent,
  type ClassroomSubmission,
  type ClassroomTeacher,
  type ClassroomTopic,
} from '../utils/classroomApi';
import {
  buildBoardShareText,
  extractBoardQuery,
  formatDueDate,
  formatSubmissionState,
  formatTimestamp,
  getMaterialSummary,
  isClassroomUnauthorized,
  parseIsoDateInput,
} from '../utils/classroomHelpers';
import {
  clearAccessToken,
  getCachedAccessToken,
  getFriendlyAuthError,
  signInWithGoogleClassroom,
  signOutGoogleClassroom,
  subscribeToAuth,
} from '../utils/googleAuth';
import { GoogleSignInButton } from './GoogleSignInButton';
import {
  ClassroomConfirmModal,
  type ClassroomConfirmRequest,
} from './ClassroomConfirmModal';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import {
  isNetworkOfflineError,
  loadClassroomCache,
  saveClassroomCache,
} from '../utils/offlineStorage';

type CourseTab = 'assignments' | 'announcements' | 'materials' | 'topics' | 'people';
type ComposerKind = 'assignment' | 'announcement' | 'material' | 'topic' | null;

interface ClassroomPanelProps {
  activeBoardSolution: MathSolution | null;
  onSendTextToBoard: (query: string, sourceLabel: string) => Promise<void>;
  onModalOpenChange?: (open: boolean) => void;
}

export function ClassroomPanel({
  activeBoardSolution,
  onSendTextToBoard,
  onModalOpenChange,
}: ClassroomPanelProps) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() => getCachedAccessToken());
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [courses, setCourses] = useState<ClassroomCourse[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState<string | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [courseTab, setCourseTab] = useState<CourseTab>('assignments');

  const [courseWork, setCourseWork] = useState<ClassroomCourseWork[]>([]);
  const [announcements, setAnnouncements] = useState<ClassroomAnnouncement[]>([]);
  const [materials, setMaterials] = useState<ClassroomCourseWorkMaterial[]>([]);
  const [topics, setTopics] = useState<ClassroomTopic[]>([]);
  const [teachers, setTeachers] = useState<ClassroomTeacher[]>([]);
  const [students, setStudents] = useState<ClassroomStudent[]>([]);
  const [submissions, setSubmissions] = useState<ClassroomSubmission[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [rosterRestricted, setRosterRestricted] = useState(false);

  const [composerKind, setComposerKind] = useState<ComposerKind>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formBody, setFormBody] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [formPoints, setFormPoints] = useState('100');
  const [formTopicId, setFormTopicId] = useState('');
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [sendingToBoardId, setSendingToBoardId] = useState<string | null>(null);

  const [confirmRequest, setConfirmRequest] = useState<ClassroomConfirmRequest | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const isOnline = useOnlineStatus();
  const [showingOfflineCache, setShowingOfflineCache] = useState(false);
  const [cachedSavedAt, setCachedSavedAt] = useState<string>('');

  useEffect(() => {
    onModalOpenChange?.(Boolean(confirmRequest));
  }, [confirmRequest, onModalOpenChange]);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setAccessToken(null);
        setCourses([]);
        setSelectedCourseId('');
        setCourseWork([]);
        setAnnouncements([]);
        setMaterials([]);
        setTopics([]);
        setTeachers([]);
        setStudents([]);
        setSubmissions([]);
      } else {
        setAccessToken(getCachedAccessToken());
      }
      setIsCheckingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  const handleUnauthorized = useCallback((message?: string) => {
    clearAccessToken();
    setAccessToken(null);
    setAuthError(
      message || 'Your Google Classroom session expired. Please sign in again to continue.',
    );
  }, []);

  const loadCourses = useCallback(
    async (token: string) => {
      setCoursesLoading(true);
      setCoursesError(null);
      try {
        const list = await listCourses(token);
        setCourses(list);
        setShowingOfflineCache(false);
        const nextSelected =
          selectedCourseId && list.some((c) => c.id === selectedCourseId)
            ? selectedCourseId
            : list[0]?.id || '';
        setSelectedCourseId(nextSelected);
        const prevCache = loadClassroomCache();
        saveClassroomCache({
          courses: list,
          selectedCourseId: nextSelected,
          detailsByCourseId: prevCache?.detailsByCourseId || {},
          savedAt: new Date().toISOString(),
        });
      } catch (err) {
        if (isClassroomUnauthorized(err)) {
          handleUnauthorized();
          return;
        }
        const cached = loadClassroomCache();
        if (isNetworkOfflineError(err) && cached && cached.courses.length > 0) {
          setCourses(cached.courses);
          setSelectedCourseId((prev) => prev || cached.selectedCourseId || cached.courses[0].id);
          setCachedSavedAt(cached.savedAt);
          setShowingOfflineCache(true);
          setCoursesError(null);
        } else {
          setCoursesError(
            isNetworkOfflineError(err)
              ? 'You are offline. Connect to internet to sync Google Classroom courses.'
              : err instanceof Error
                ? err.message
                : 'Unable to load Google Classroom courses.',
          );
        }
      } finally {
        setCoursesLoading(false);
      }
    },
    [handleUnauthorized, selectedCourseId],
  );

  const loadCourseDetails = useCallback(
    async (token: string, courseId: string) => {
      if (!courseId) return;
      setDetailLoading(true);
      setDetailError(null);
      setRosterRestricted(false);

      try {
        const [cwRes, annRes, matRes, topRes, subRes, teachRes, studRes] =
          await Promise.allSettled([
            listCourseWork(token, courseId),
            listAnnouncements(token, courseId),
            listCourseWorkMaterials(token, courseId),
            listTopics(token, courseId),
            listMySubmissions(token, courseId),
            listTeachers(token, courseId),
            listStudents(token, courseId),
          ]);

        const allResults = [cwRes, annRes, matRes, topRes, subRes, teachRes, studRes];
        if (
          allResults.some(
            (r) => r.status === 'rejected' && isClassroomUnauthorized(r.reason),
          )
        ) {
          handleUnauthorized();
          return;
        }

        const nextCourseWork = cwRes.status === 'fulfilled' ? cwRes.value : [];
        const nextAnnouncements = annRes.status === 'fulfilled' ? annRes.value : [];
        const nextMaterials = matRes.status === 'fulfilled' ? matRes.value : [];
        const nextTopics = topRes.status === 'fulfilled' ? topRes.value : [];
        const nextSubmissions = subRes.status === 'fulfilled' ? subRes.value : [];
        const nextTeachers = teachRes.status === 'fulfilled' ? teachRes.value : [];
        const nextStudents = studRes.status === 'fulfilled' ? studRes.value : [];

        const coreFailed =
          cwRes.status === 'rejected' &&
          annRes.status === 'rejected' &&
          matRes.status === 'rejected';

        if (coreFailed && isNetworkOfflineError(cwRes.reason)) {
          const cached = loadClassroomCache();
          const savedDetail = cached?.detailsByCourseId?.[courseId];
          if (savedDetail) {
            setCourseWork(savedDetail.courseWork);
            setAnnouncements(savedDetail.announcements);
            setMaterials(savedDetail.materials);
            setTopics(savedDetail.topics);
            setSubmissions(savedDetail.submissions);
            setTeachers(savedDetail.teachers);
            setStudents(savedDetail.students);
            setCachedSavedAt(savedDetail.savedAt);
            setShowingOfflineCache(true);
            setDetailError(null);
            return;
          }
        }

        setCourseWork(nextCourseWork);
        setAnnouncements(nextAnnouncements);
        setMaterials(nextMaterials);
        setTopics(nextTopics);
        setSubmissions(nextSubmissions);
        setTeachers(nextTeachers);
        setStudents(nextStudents);

        if (studRes.status === 'rejected') {
          setRosterRestricted(true);
        }

        if (coreFailed) {
          const reason = cwRes.reason;
          setDetailError(
            isNetworkOfflineError(reason)
              ? 'You are offline. Connect to internet to refresh this course.'
              : reason instanceof Error
                ? reason.message
                : 'Could not load course details from Google Classroom.',
          );
        } else {
          setShowingOfflineCache(false);
          const nowIso = new Date().toISOString();
          const prevCache = loadClassroomCache();
          saveClassroomCache({
            courses: prevCache?.courses || [],
            selectedCourseId: courseId,
            detailsByCourseId: {
              ...(prevCache?.detailsByCourseId || {}),
              [courseId]: {
                courseWork: nextCourseWork,
                announcements: nextAnnouncements,
                materials: nextMaterials,
                topics: nextTopics,
                teachers: nextTeachers,
                students: nextStudents,
                submissions: nextSubmissions,
                savedAt: nowIso,
              },
            },
            savedAt: nowIso,
          });
        }
      } finally {
        setDetailLoading(false);
      }
    },
    [handleUnauthorized],
  );

  useEffect(() => {
    if (user && accessToken) {
      void loadCourses(accessToken);
    } else if (!isOnline) {
      const cached = loadClassroomCache();
      if (cached && cached.courses.length > 0) {
        setCourses(cached.courses);
        setSelectedCourseId((prev) => prev || cached.selectedCourseId || cached.courses[0].id);
        setCachedSavedAt(cached.savedAt);
        setShowingOfflineCache(true);
      }
    }
  }, [user, accessToken, isOnline, loadCourses]);

  useEffect(() => {
    if (user && accessToken && selectedCourseId) {
      void loadCourseDetails(accessToken, selectedCourseId);
    } else if (!isOnline && selectedCourseId) {
      const cached = loadClassroomCache();
      const savedDetail = cached?.detailsByCourseId?.[selectedCourseId];
      if (savedDetail) {
        setCourseWork(savedDetail.courseWork);
        setAnnouncements(savedDetail.announcements);
        setMaterials(savedDetail.materials);
        setTopics(savedDetail.topics);
        setSubmissions(savedDetail.submissions);
        setTeachers(savedDetail.teachers);
        setStudents(savedDetail.students);
        setCachedSavedAt(savedDetail.savedAt);
        setShowingOfflineCache(true);
      }
    }
  }, [user, accessToken, selectedCourseId, isOnline, loadCourseDetails]);

  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || null,
    [courses, selectedCourseId],
  );

  const topicNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of topics) map.set(t.topicId, t.name);
    return map;
  }, [topics]);

  const submissionByWorkId = useMemo(() => {
    const map = new Map<string, ClassroomSubmission>();
    for (const s of submissions) map.set(s.courseWorkId, s);
    return map;
  }, [submissions]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const { user: nextUser, accessToken: nextToken } = await signInWithGoogleClassroom();
      setUser(nextUser);
      setAccessToken(nextToken);
    } catch (err) {
      setAuthError(getFriendlyAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    setActionNotice(null);
    await signOutGoogleClassroom();
  };

  const resetComposer = () => {
    setComposerKind(null);
    setFormTitle('');
    setFormBody('');
    setFormDueDate('');
    setFormPoints('100');
    setFormTopicId('');
  };

  const openComposer = (kind: ComposerKind, prefillFromBoard = false) => {
    setActionNotice(null);
    setDetailError(null);
    setComposerKind(kind);
    if (prefillFromBoard && activeBoardSolution) {
      const text = buildBoardShareText(
        activeBoardSolution.topic,
        activeBoardSolution.question,
        activeBoardSolution.steps,
        activeBoardSolution.answer,
      );
      setFormTitle(
        kind === 'assignment'
          ? `Practice: ${activeBoardSolution.topic}`
          : activeBoardSolution.topic,
      );
      setFormBody(text);
    } else {
      setFormTitle('');
      setFormBody('');
    }
    setFormDueDate('');
    setFormPoints('100');
    setFormTopicId('');
  };

  const handleConfirmExecute = async () => {
    if (!confirmRequest) return;
    setConfirmBusy(true);
    setDetailError(null);
    try {
      await confirmRequest.onConfirm();
      setConfirmRequest(null);
    } catch (err) {
      setConfirmRequest(null);
      if (isClassroomUnauthorized(err)) {
        handleUnauthorized();
      } else {
        setDetailError(
          err instanceof Error
            ? err.message
            : 'Google Classroom could not complete that action.',
        );
      }
    } finally {
      setConfirmBusy(false);
    }
  };

  const syncCourseCache = (
    courseId: string,
    patch: Partial<{
      courseWork: typeof courseWork;
      announcements: typeof announcements;
      materials: typeof materials;
      topics: typeof topics;
    }>,
  ) => {
    const prevCache = loadClassroomCache();
    if (!prevCache) return;
    const prevDetail = prevCache.detailsByCourseId?.[courseId];
    const nowIso = new Date().toISOString();
    saveClassroomCache({
      ...prevCache,
      detailsByCourseId: {
        ...(prevCache.detailsByCourseId || {}),
        [courseId]: {
          courseWork: patch.courseWork ?? prevDetail?.courseWork ?? courseWork,
          announcements: patch.announcements ?? prevDetail?.announcements ?? announcements,
          materials: patch.materials ?? prevDetail?.materials ?? materials,
          topics: patch.topics ?? prevDetail?.topics ?? topics,
          teachers: prevDetail?.teachers ?? teachers,
          students: prevDetail?.students ?? students,
          submissions: prevDetail?.submissions ?? submissions,
          savedAt: nowIso,
        },
      },
      savedAt: nowIso,
    });
  };

  const requestSubmitComposer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOnline) {
      setDetailError(
        'You are offline. Reconnect to the internet to post updates to Google Classroom.',
      );
      return;
    }
    if (!accessToken || !selectedCourse || !composerKind) return;
    const courseName = selectedCourse.name;

    if (composerKind === 'announcement') {
      const text = formBody.trim();
      if (!text) return;
      setConfirmRequest({
        title: 'Post announcement to Classroom?',
        description: `This will publish a live announcement to "${courseName}".`,
        preview: text,
        confirmLabel: 'Post Announcement',
        onConfirm: async () => {
          const created = await createAnnouncement(accessToken, selectedCourse.id, {
            text,
          });
          const nextList = [created, ...announcements];
          setAnnouncements(nextList);
          syncCourseCache(selectedCourse.id, { announcements: nextList });
          setActionNotice('Announcement posted to Google Classroom.');
          resetComposer();
          setCourseTab('announcements');
        },
      });
      return;
    }

    if (composerKind === 'assignment') {
      const title = formTitle.trim();
      if (!title) return;
      const dueDate = formDueDate ? parseIsoDateInput(formDueDate) : undefined;
      const maxPoints = formPoints.trim() ? Number(formPoints) : undefined;
      setConfirmRequest({
        title: 'Create assignment in Classroom?',
        description: `This will publish a new assignment in "${courseName}".`,
        preview: [
          title,
          formBody.trim() ? formBody.trim() : null,
          dueDate ? `Due: ${formatDueDate(dueDate)}` : null,
          typeof maxPoints === 'number' && Number.isFinite(maxPoints)
            ? `Points: ${maxPoints}`
            : null,
        ]
          .filter(Boolean)
          .join('\n'),
        confirmLabel: 'Create Assignment',
        onConfirm: async () => {
          const created = await createCourseWork(accessToken, selectedCourse.id, {
            title,
            description: formBody.trim() || undefined,
            dueDate,
            maxPoints,
            topicId: formTopicId || undefined,
          });
          const nextList = [created, ...courseWork];
          setCourseWork(nextList);
          syncCourseCache(selectedCourse.id, { courseWork: nextList });
          setActionNotice('Assignment created in Google Classroom.');
          resetComposer();
          setCourseTab('assignments');
        },
      });
      return;
    }

    if (composerKind === 'material') {
      const title = formTitle.trim();
      if (!title) return;
      setConfirmRequest({
        title: 'Post course material?',
        description: `This will publish new study material in "${courseName}".`,
        preview: [title, formBody.trim() || null].filter(Boolean).join('\n'),
        confirmLabel: 'Post Material',
        onConfirm: async () => {
          const created = await createCourseWorkMaterial(accessToken, selectedCourse.id, {
            title,
            description: formBody.trim() || undefined,
            topicId: formTopicId || undefined,
          });
          const nextList = [created, ...materials];
          setMaterials(nextList);
          syncCourseCache(selectedCourse.id, { materials: nextList });
          setActionNotice('Material posted to Google Classroom.');
          resetComposer();
          setCourseTab('materials');
        },
      });
      return;
    }

    if (composerKind === 'topic') {
      const name = formTitle.trim();
      if (!name) return;
      setConfirmRequest({
        title: 'Create course topic?',
        description: `This will add a new topic section to "${courseName}".`,
        preview: name,
        confirmLabel: 'Create Topic',
        onConfirm: async () => {
          const created = await createTopic(accessToken, selectedCourse.id, name);
          const nextList = [...topics, created];
          setTopics(nextList);
          syncCourseCache(selectedCourse.id, { topics: nextList });
          setActionNotice('Topic created in Google Classroom.');
          resetComposer();
          setCourseTab('topics');
        },
      });
    }
  };

  const handleSendToBoard = async (id: string, query: string, label: string) => {
    if (!query.trim()) return;
    setSendingToBoardId(id);
    try {
      await onSendTextToBoard(query.trim(), label);
    } finally {
      setSendingToBoardId(null);
    }
  };

  const needsAuth = (!user || !accessToken) && !(showingOfflineCache && courses.length > 0);

  if (isCheckingAuth) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-6 h-6 animate-spin text-blue-700" aria-hidden="true" />
        <p className="text-sm font-medium">Checking Google Classroom connection...</p>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5 text-emerald-700" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">Google Classroom</h1>
              <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">
                Connect your Google account to view your real courses, assignments,
                announcements, study materials, and rosters right beside the whiteboard.
              </p>
            </div>
          </div>

          <ul className="space-y-2.5 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-4">
            <li className="flex items-start gap-2.5">
              <ClipboardList
                className="w-4 h-4 text-blue-700 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>Load math assignments and announcements straight onto the whiteboard.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Send className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Post announcements, assignments, or solved board notes with confirmation.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Users className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" aria-hidden="true" />
              <span>Browse course topics, materials, submission status, and class rosters.</span>
            </li>
          </ul>

          {!isOnline && (
            <div
              role="status"
              data-testid="classroom-offline-notice"
              className="rounded-lg border border-amber-200 bg-amber-50 p-3 flex items-start gap-2 text-xs text-amber-900"
            >
              <WifiOff className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                You are offline. Google Classroom requires internet to sign in or sync live courses. All math topics, practice problems, geometry figures, and the built-in solver continue working offline.
              </span>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 flex items-start gap-2 text-xs text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          <div className="pt-1 flex flex-col items-center gap-2.5">
            <GoogleSignInButton
              onClick={handleSignIn}
              disabled={signingIn || !isOnline}
              label={
                signingIn
                  ? 'Connecting...'
                  : user
                    ? 'Reconnect Google Classroom'
                    : 'Sign in with Google'
              }
            />
            {user && (
              <p className="text-xs text-slate-500 text-center">
                Signed in as {user.email || user.displayName}. Reconnect to refresh Classroom
                access.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  const courseTabs: { id: CourseTab; label: string; count?: number; icon: typeof BookOpen }[] = [
    { id: 'assignments', label: 'Work', count: courseWork.length, icon: ClipboardList },
    { id: 'announcements', label: 'Stream', count: announcements.length, icon: Megaphone },
    { id: 'materials', label: 'Materials', count: materials.length, icon: FolderOpen },
    { id: 'topics', label: 'Topics', count: topics.length, icon: Tag },
    {
      id: 'people',
      label: 'People',
      count: teachers.length + students.length,
      icon: Users,
    },
  ];

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      {/* Connected account header */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full border border-slate-200 shrink-0 object-cover"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {user?.displayName || 'Google Classroom'}
            </p>
            {user?.email && (
              <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {accessToken && (
            <button
              type="button"
              onClick={() => {
                void loadCourses(accessToken);
                if (selectedCourseId) void loadCourseDetails(accessToken, selectedCourseId);
              }}
              disabled={coursesLoading || detailLoading || !isOnline}
              aria-label="Refresh Classroom"
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 ${coursesLoading || detailLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}
          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out of Google Classroom"
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-200/70 inline-flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          )}
        </div>
      </div>

      {showingOfflineCache && (
        <div
          role="status"
          className="px-4 py-2 bg-amber-50 border-b border-amber-200 flex items-center gap-2 text-xs text-amber-900"
        >
          <WifiOff className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
          <span>
            Offline — showing your saved Classroom data
            {cachedSavedAt ? ` (${formatTimestamp(cachedSavedAt)})` : ''}.
          </span>
        </div>
      )}

      {/* Course picker */}
      <div className="p-4 border-b border-slate-200 space-y-3">
        {coursesLoading && courses.length === 0 ? (
          <div className="space-y-2 animate-pulse" aria-label="Loading courses">
            <div className="h-4 w-28 bg-slate-200 rounded" />
            <div className="h-10 w-full bg-slate-200 rounded-lg" />
          </div>
        ) : coursesError ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 space-y-2 text-xs text-red-800"
          >
            <p className="font-medium">{coursesError}</p>
            {accessToken && isOnline && (
              <button
                type="button"
                onClick={() => void loadCourses(accessToken)}
                className="px-3 py-1.5 rounded-md bg-white border border-red-200 text-red-700 font-semibold hover:bg-red-100/50"
              >
                Retry
              </button>
            )}
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center space-y-1">
            <p className="text-sm font-semibold text-slate-800">No active courses found</p>
            <p className="text-xs text-slate-600">
              Join or create a course in Google Classroom, then tap refresh.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <label
                htmlFor="classroom-course-select"
                className="block text-xs font-semibold text-slate-700 uppercase tracking-wide"
              >
                Course ({courses.length})
              </label>
              <select
                id="classroom-course-select"
                value={selectedCourseId}
                onChange={(e) => {
                  setSelectedCourseId(e.target.value);
                  resetComposer();
                  setActionNotice(null);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name}
                    {course.section ? ` — ${course.section}` : ''}
                  </option>
                ))}
              </select>
            </div>

            {selectedCourse && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {selectedCourse.room && <span>Room {selectedCourse.room}</span>}
                  {selectedCourse.enrollmentCode && (
                    <span>
                      Code:{' '}
                      <strong className="font-mono text-slate-800">
                        {selectedCourse.enrollmentCode}
                      </strong>
                    </span>
                  )}
                </div>
                {selectedCourse.alternateLink && (
                  <a
                    href={selectedCourse.alternateLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 font-medium"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Course contents */}
      {selectedCourse && (
        <div className="flex flex-col">
          {/* Sub-navigation */}
          <div
            role="tablist"
            aria-label="Course sections"
            className="grid grid-cols-5 border-b border-slate-200 bg-slate-50/70"
          >
            {courseTabs.map((tab) => {
              const Icon = tab.icon;
              const active = courseTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCourseTab(tab.id)}
                  className={`py-2.5 px-1 flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium border-b-2 transition-colors ${
                    active
                      ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="truncate max-w-full">
                    {tab.label}
                    {typeof tab.count === 'number' && !detailLoading ? ` (${tab.count})` : ''}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="p-4 space-y-3 max-h-[60vh] overflow-y-auto">
            {actionNotice && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                {actionNotice}
              </div>
            )}

            {detailError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start justify-between gap-2"
              >
                <span>{detailError}</span>
                {accessToken && isOnline && (
                  <button
                    type="button"
                    onClick={() => void loadCourseDetails(accessToken, selectedCourse.id)}
                    className="font-semibold underline shrink-0"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            {/* Quick create / share actions */}
            {accessToken && isOnline && (
            <div className="flex flex-wrap items-center gap-1.5">
              {courseTab === 'assignments' && (
                <button
                  type="button"
                  onClick={() => openComposer('assignment')}
                  className="px-2.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>New Assignment</span>
                </button>
              )}
              {courseTab === 'announcements' && (
                <button
                  type="button"
                  onClick={() => openComposer('announcement')}
                  className="px-2.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>New Announcement</span>
                </button>
              )}
              {courseTab === 'materials' && (
                <button
                  type="button"
                  onClick={() => openComposer('material')}
                  className="px-2.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>New Material</span>
                </button>
              )}
              {courseTab === 'topics' && (
                <button
                  type="button"
                  onClick={() => openComposer('topic')}
                  className="px-2.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>New Topic</span>
                </button>
              )}
              {activeBoardSolution && courseTab !== 'people' && courseTab !== 'topics' && (
                <button
                  type="button"
                  onClick={() =>
                    openComposer(
                      courseTab === 'assignments'
                        ? 'assignment'
                        : courseTab === 'materials'
                          ? 'material'
                          : 'announcement',
                      true,
                    )
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Send className="w-3 h-3" aria-hidden="true" />
                  <span>Share Active Board</span>
                </button>
              )}
            </div>
            )}

            {/* Inline Composer Form */}
            {composerKind && (
              <form
                onSubmit={requestSubmitComposer}
                className="rounded-lg border border-blue-200 bg-blue-50/40 p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-900 capitalize">
                    New {composerKind}
                  </p>
                  <button
                    type="button"
                    onClick={resetComposer}
                    className="text-xs text-slate-600 hover:text-slate-900 font-medium"
                  >
                    Cancel
                  </button>
                </div>

                {composerKind !== 'announcement' && (
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder={
                      composerKind === 'topic' ? 'Topic name (e.g. Chapter 9 Geometry)' : 'Title'
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                )}

                {composerKind !== 'topic' && (
                  <textarea
                    rows={3}
                    required={composerKind === 'announcement'}
                    value={formBody}
                    onChange={(e) => setFormBody(e.target.value)}
                    placeholder={
                      composerKind === 'announcement'
                        ? 'Write an announcement for your class...'
                        : 'Instructions or math problem text...'
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
                  />
                )}

                {composerKind === 'assignment' && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={formDueDate}
                      onChange={(e) => setFormDueDate(e.target.value)}
                      aria-label="Due date"
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      value={formPoints}
                      onChange={(e) => setFormPoints(e.target.value)}
                      placeholder="Points"
                      aria-label="Max points"
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                )}

                {(composerKind === 'assignment' || composerKind === 'material') &&
                  topics.length > 0 && (
                    <select
                      value={formTopicId}
                      onChange={(e) => setFormTopicId(e.target.value)}
                      aria-label="Course topic"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="">No topic</option>
                      {topics.map((t) => (
                        <option key={t.topicId} value={t.topicId}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                  >
                    Review & Post
                  </button>
                </div>
              </form>
            )}

            {/* Loading skeletons */}
            {detailLoading ? (
              <div className="space-y-2.5 animate-pulse" aria-label="Loading course items">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="rounded-lg border border-slate-200 p-3 space-y-2">
                    <div className="h-4 w-3/4 bg-slate-200 rounded" />
                    <div className="h-3 w-1/2 bg-slate-200 rounded" />
                  </div>
                ))}
              </div>
            ) : (
              <>
                {/* Assignments */}
                {courseTab === 'assignments' && (
                  <div className="space-y-2.5">
                    {courseWork.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-6">
                        No assignments posted in this course yet.
                      </p>
                    ) : (
                      courseWork.map((work) => {
                        const dueLabel = formatDueDate(work.dueDate, work.dueTime);
                        const submission = submissionByWorkId.get(work.id);
                        const subStatus = submission
                          ? formatSubmissionState(submission.state)
                          : null;
                        const query = extractBoardQuery(work.title, work.description);
                        const topicName = work.topicId
                          ? topicNameById.get(work.topicId)
                          : null;

                        return (
                          <article
                            key={work.id}
                            className="rounded-lg border border-slate-200 p-3 space-y-2 hover:border-slate-300 transition-colors"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                                  {work.title}
                                </h3>
                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500 mt-0.5">
                                  {dueLabel && <span>Due {dueLabel}</span>}
                                  {typeof work.maxPoints === 'number' && (
                                    <span>{work.maxPoints} pts</span>
                                  )}
                                  {topicName && <span>{topicName}</span>}
                                </div>
                              </div>
                              {subStatus && (
                                <span
                                  className={`shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                                    subStatus.tone === 'emerald'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : subStatus.tone === 'blue'
                                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                                        : 'bg-slate-50 text-slate-600 border-slate-200'
                                  }`}
                                >
                                  {subStatus.label}
                                  {submission?.assignedGrade !== undefined
                                    ? ` · ${submission.assignedGrade}`
                                    : ''}
                                </span>
                              )}
                            </div>

                            {work.description && (
                              <p className="text-xs text-slate-700 whitespace-pre-wrap line-clamp-4">
                                {work.description}
                              </p>
                            )}

                            {work.materials && work.materials.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {work.materials.map((m, idx) => {
                                  const summary = getMaterialSummary(m);
                                  if (!summary) return null;
                                  return summary.url ? (
                                    <a
                                      key={`${work.id}-m-${idx}`}
                                      href={summary.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-[11px] px-2 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 inline-flex items-center gap-1 max-w-full truncate"
                                    >
                                      <span className="truncate">{summary.label}</span>
                                      <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                                    </a>
                                  ) : (
                                    <span
                                      key={`${work.id}-m-${idx}`}
                                      className="text-[11px] px-2 py-1 rounded-md border border-slate-200 bg-slate-50 text-slate-600 truncate max-w-full"
                                    >
                                      {summary.label}
                                    </span>
                                  );
                                })}
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                              <button
                                type="button"
                                disabled={sendingToBoardId === work.id || !query}
                                onClick={() =>
                                  void handleSendToBoard(work.id, query, work.title)
                                }
                                className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 disabled:opacity-50"
                              >
                                {sendingToBoardId === work.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                                <span>Solve on Board</span>
                              </button>
                              <div className="flex items-center gap-2">
                                {work.alternateLink && (
                                  <a
                                    href={work.alternateLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[11px] text-slate-600 hover:text-slate-900 inline-flex items-center gap-0.5"
                                  >
                                    <span>Open</span>
                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                  </a>
                                )}
                                {accessToken && isOnline && (
                                  <button
                                    type="button"
                                    aria-label={`Delete assignment ${work.title}`}
                                    onClick={() =>
                                      setConfirmRequest({
                                        title: 'Delete assignment?',
                                        description: `Remove "${work.title}" from "${selectedCourse.name}". This cannot be undone.`,
                                        confirmLabel: 'Delete Assignment',
                                        tone: 'danger',
                                        onConfirm: async () => {
                                          await deleteCourseWork(
                                            accessToken,
                                            selectedCourse.id,
                                            work.id,
                                          );
                                          const nextList = courseWork.filter(
                                            (item) => item.id !== work.id,
                                          );
                                          setCourseWork(nextList);
                                          syncCourseCache(selectedCourse.id, {
                                            courseWork: nextList,
                                          });
                                          setActionNotice('Assignment deleted.');
                                        },
                                      })
                                    }
                                    className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                )}

                {/* Announcements */}
                {courseTab === 'announcements' && (
                  <div className="space-y-2.5">
                    {announcements.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-6">
                        No announcements in this course yet.
                      </p>
                    ) : (
                      announcements.map((ann) => (
                        <article
                          key={ann.id}
                          className="rounded-lg border border-slate-200 p-3 space-y-2"
                        >
                          <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                            {ann.text}
                          </p>
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                disabled={sendingToBoardId === ann.id || !ann.text.trim()}
                                onClick={() =>
                                  void handleSendToBoard(
                                    ann.id,
                                    ann.text,
                                    `Announcement · ${selectedCourse.name}`,
                                  )
                                }
                                className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 disabled:opacity-50"
                              >
                                {sendingToBoardId === ann.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                                <span>Solve on Board</span>
                              </button>
                              {ann.updateTime && (
                                <span className="text-[11px] text-slate-500">
                                  {formatTimestamp(ann.updateTime)}
                                </span>
                              )}
                            </div>
                            {accessToken && isOnline && (
                              <button
                                type="button"
                                aria-label="Delete announcement"
                                onClick={() =>
                                  setConfirmRequest({
                                    title: 'Delete announcement?',
                                    description: `Remove this announcement from "${selectedCourse.name}".`,
                                    preview: ann.text,
                                    confirmLabel: 'Delete',
                                    tone: 'danger',
                                    onConfirm: async () => {
                                      await deleteAnnouncement(
                                        accessToken,
                                        selectedCourse.id,
                                        ann.id,
                                      );
                                      const nextList = announcements.filter(
                                        (item) => item.id !== ann.id,
                                      );
                                      setAnnouncements(nextList);
                                      syncCourseCache(selectedCourse.id, {
                                        announcements: nextList,
                                      });
                                      setActionNotice('Announcement deleted.');
                                    },
                                  })
                                }
                                className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                )}

                {/* Coursework Materials */}
                {courseTab === 'materials' && (
                  <div className="space-y-2.5">
                    {materials.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-6">
                        No study materials posted in this course yet.
                      </p>
                    ) : (
                      materials.map((mat) => {
                        const query = extractBoardQuery(mat.title, mat.description);
                        return (
                          <article
                            key={mat.id}
                            className="rounded-lg border border-slate-200 p-3 space-y-2"
                          >
                            <div>
                              <h3 className="text-sm font-semibold text-slate-900">
                                {mat.title}
                              </h3>
                              {mat.description && (
                                <p className="text-xs text-slate-600 mt-0.5 whitespace-pre-wrap line-clamp-3">
                                  {mat.description}
                                </p>
                              )}
                            </div>

                            {mat.materials && mat.materials.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {mat.materials.map((m, idx) => {
                                  const summary = getMaterialSummary(m);
                                  if (!summary) return null;
                                  return summary.url ? (
                                    <a
                                      key={`${mat.id}-m-${idx}`}
                                      href={summary.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-[11px] px-2 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 inline-flex items-center gap-1 max-w-full truncate"
                                    >
                                      <span className="truncate">{summary.label}</span>
                                      <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                                    </a>
                                  ) : (
                                    <span
                                      key={`${mat.id}-m-${idx}`}
                                      className="text-[11px] px-2 py-1 rounded-md border border-slate-200 bg-slate-50 text-slate-600"
                                    >
                                      {summary.label}
                                    </span>
                                  );
                                })}
                              </div>
                            )}

                            <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                              <button
                                type="button"
                                disabled={sendingToBoardId === mat.id || !query}
                                onClick={() =>
                                  void handleSendToBoard(mat.id, query, mat.title)
                                }
                                className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 disabled:opacity-50"
                              >
                                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Load to Board</span>
                              </button>
                              {accessToken && isOnline && (
                                <button
                                  type="button"
                                  aria-label={`Delete material ${mat.title}`}
                                  onClick={() =>
                                    setConfirmRequest({
                                      title: 'Delete course material?',
                                      description: `Remove "${mat.title}" from "${selectedCourse.name}".`,
                                      confirmLabel: 'Delete',
                                      tone: 'danger',
                                      onConfirm: async () => {
                                        await deleteCourseWorkMaterial(
                                          accessToken,
                                          selectedCourse.id,
                                          mat.id,
                                        );
                                        const nextList = materials.filter(
                                          (item) => item.id !== mat.id,
                                        );
                                        setMaterials(nextList);
                                        syncCourseCache(selectedCourse.id, {
                                          materials: nextList,
                                        });
                                        setActionNotice('Material deleted.');
                                      },
                                    })
                                  }
                                  className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                )}

                {/* Topics */}
                {courseTab === 'topics' && (
                  <div className="space-y-2">
                    {topics.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-6">
                        No topics created in this course yet.
                      </p>
                    ) : (
                      topics.map((topic) => (
                        <div
                          key={topic.topicId}
                          className="rounded-lg border border-slate-200 px-3 py-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Tag className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <span className="text-sm font-medium text-slate-900 truncate">
                              {topic.name}
                            </span>
                          </div>
                          {accessToken && isOnline && (
                            <button
                              type="button"
                              aria-label={`Delete topic ${topic.name}`}
                              onClick={() =>
                                setConfirmRequest({
                                  title: 'Delete topic?',
                                  description: `Remove "${topic.name}" from "${selectedCourse.name}".`,
                                  confirmLabel: 'Delete',
                                  tone: 'danger',
                                  onConfirm: async () => {
                                    await deleteTopic(
                                      accessToken,
                                      selectedCourse.id,
                                      topic.topicId,
                                    );
                                    const nextList = topics.filter(
                                      (t) => t.topicId !== topic.topicId,
                                    );
                                    setTopics(nextList);
                                    syncCourseCache(selectedCourse.id, {
                                      topics: nextList,
                                    });
                                    setActionNotice('Topic deleted.');
                                  },
                                })
                              }
                              className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* People (Roster) */}
                {courseTab === 'people' && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
                        Teachers ({teachers.length})
                      </h3>
                      {teachers.length === 0 ? (
                        <p className="text-xs text-slate-500">No teachers returned.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {teachers.map((t) => (
                            <li
                              key={t.userId}
                              className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2"
                            >
                              {t.profile.photoUrl ? (
                                <img
                                  src={
                                    t.profile.photoUrl.startsWith('//')
                                      ? `https:${t.profile.photoUrl}`
                                      : t.profile.photoUrl
                                  }
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200"
                                />
                              ) : (
                                <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 truncate">
                                  {t.profile.name?.fullName || 'Teacher'}
                                </p>
                                {t.profile.emailAddress && (
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {t.profile.emailAddress}
                                  </p>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div>
                      <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
                        Students ({students.length})
                      </h3>
                      {rosterRestricted ? (
                        <p className="text-xs text-slate-500 rounded-lg border border-slate-200 bg-slate-50 p-3">
                          Student roster details are restricted for this account or domain.
                        </p>
                      ) : students.length === 0 ? (
                        <p className="text-xs text-slate-500">No students enrolled yet.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {students.map((s) => (
                            <li
                              key={s.userId}
                              className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2"
                            >
                              {s.profile.photoUrl ? (
                                <img
                                  src={
                                    s.profile.photoUrl.startsWith('//')
                                      ? `https:${s.profile.photoUrl}`
                                      : s.profile.photoUrl
                                  }
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200"
                                />
                              ) : (
                                <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 truncate">
                                  {s.profile.name?.fullName || 'Student'}
                                </p>
                                {s.profile.emailAddress && (
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {s.profile.emailAddress}
                                  </p>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <ClassroomConfirmModal
        request={confirmRequest}
        busy={confirmBusy}
        onCancel={() => setConfirmRequest(null)}
        onConfirm={() => void handleConfirmExecute()}
      />
    </div>
  );
}
