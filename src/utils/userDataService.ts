import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  isFirestoreOfflineError,
  OperationType,
} from '../lib/firebase';
import type {
  BoardFontSize,
  BoardPattern,
  BoardTheme,
  BookExampleItem,
  BookExerciseItem,
  BookQuestionItem,
  ExtractedBookRecord,
  MathSolution,
  PracticeProblem,
  SolverHistoryEntry,
  WorkspaceTab,
} from '../types/math';
import {
  MAX_BOOK_EXERCISES_LOAD,
  MAX_BOOKS_LOAD,
  MAX_CUSTOM_PROBLEMS_LOAD,
  MAX_HISTORY_ENTRIES,
  sanitizeBookPayload,
  sanitizeCustomProblemPayload,
  sanitizeDocId,
  sanitizeSolverHistoryPayload,
  sanitizeWorkspacePayload,
  type SanitizedWorkspaceFields,
} from './userDataConstants';
import { normalizeBookHierarchy } from './bookExtractor';

export interface LoadedUserCloudData {
  workspace: SanitizedWorkspaceFields | null;
  solverHistory: SolverHistoryEntry[];
  customProblemsByTopic: Record<string, PracticeProblem[]>;
}

const VALID_TABS = new Set<WorkspaceTab>([
  'home',
  'topics',
  'practice',
  'solver',
  'figures',
  'classroom',
  'reader',
]);

function readTimestampMs(value: unknown): number {
  if (value && typeof value === 'object' && 'toMillis' in value && typeof (value as { toMillis: unknown }).toMillis === 'function') {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export async function loadUserCloudData(uid: string): Promise<LoadedUserCloudData | null> {
  const workspacePath = `users/${uid}/appState/workspace`;
  const historyPath = `users/${uid}/solverHistory`;
  const customPath = `users/${uid}/customProblems`;

  let workspace: SanitizedWorkspaceFields | null = null;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'appState', 'workspace'));
    if (snap.exists()) {
      const data = snap.data();
      const rawTab = String(data.activeTab || 'home') as WorkspaceTab;
      workspace = sanitizeWorkspacePayload(uid, {
        theme: (data.theme === 'chalkboard' ? 'chalkboard' : 'whiteboard') as BoardTheme,
        pattern:
          data.pattern === 'plain' || data.pattern === 'grid'
            ? (data.pattern as BoardPattern)
            : 'lined',
        fontSize:
          data.fontSize === 'sm' || data.fontSize === 'lg'
            ? (data.fontSize as BoardFontSize)
            : 'md',
        activeTab: VALID_TABS.has(rawTab) ? rawTab : 'home',
        selectedClass: Number(data.selectedClass) || 0,
        selectedTopicId: String(data.selectedTopicId || 'linear'),
        completedProblemIds: Array.isArray(data.completedProblemIds)
          ? data.completedProblemIds.map(String)
          : [],
        boardSourceLabel:
          typeof data.boardSourceLabel === 'string' && data.boardSourceLabel
            ? data.boardSourceLabel
            : null,
        activeProblemIndex: Number(data.activeProblemIndex) || 0,
        visibleStepCount: Number(data.visibleStepCount) || 0,
        boardDefaultShowList: Boolean(data.boardDefaultShowList),
        boardStartUnsolved: Boolean(data.boardStartUnsolved),
        boardProblems: Array.isArray(data.boardProblems)
          ? (data.boardProblems as MathSolution[])
          : [],
      });
    }
  } catch (error) {
    if (isFirestoreOfflineError(error)) return null;
    handleFirestoreError(error, OperationType.GET, workspacePath);
  }

  const solverHistory: SolverHistoryEntry[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'solverHistory'),
      where('uid', '==', uid),
      limit(MAX_HISTORY_ENTRIES),
    );
    const snap = await getDocs(q);
    const ranked = snap.docs.map((d) => {
      const data = d.data();
      return {
        ts: readTimestampMs(data.updatedAt) || readTimestampMs(data.createdAt),
        entry: {
          id: String(data.entryId || d.id),
          label: String(data.label || 'Solved Set'),
          savedAt: String(data.savedAt || ''),
          problems: Array.isArray(data.problems) ? (data.problems as MathSolution[]) : [],
        } satisfies SolverHistoryEntry,
      };
    });
    ranked.sort((a, b) => b.ts - a.ts);
    ranked.slice(0, MAX_HISTORY_ENTRIES).forEach((item) => solverHistory.push(item.entry));
  } catch (error) {
    if (isFirestoreOfflineError(error)) return null;
    handleFirestoreError(error, OperationType.LIST, historyPath);
  }

  const customProblemsByTopic: Record<string, PracticeProblem[]> = {};
  try {
    const q = query(
      collection(db, 'users', uid, 'customProblems'),
      where('uid', '==', uid),
      limit(MAX_CUSTOM_PROBLEMS_LOAD),
    );
    const snap = await getDocs(q);
    snap.docs.forEach((d) => {
      const data = d.data();
      const topicId = String(data.topicId || 'linear');
      const prob: PracticeProblem = {
        id: String(data.problemId || d.id),
        difficulty:
          data.difficulty === 'Foundation' || data.difficulty === 'Challenge'
            ? data.difficulty
            : 'Intermediate',
        prompt: String(data.prompt || ''),
        placeholder: String(data.placeholder || ''),
        acceptedAnswers: Array.isArray(data.acceptedAnswers)
          ? data.acceptedAnswers.map(String)
          : [],
        hint: String(data.hint || ''),
        solution: (data.solution || {
          topic: topicId,
          question: '',
          steps: [],
          answer: '',
        }) as MathSolution,
      };
      if (!customProblemsByTopic[topicId]) {
        customProblemsByTopic[topicId] = [];
      }
      customProblemsByTopic[topicId].push(prob);
    });
  } catch (error) {
    if (isFirestoreOfflineError(error)) return null;
    handleFirestoreError(error, OperationType.LIST, customPath);
  }

  return { workspace, solverHistory, customProblemsByTopic };
}

export async function saveUserWorkspaceState(
  uid: string,
  payload: SanitizedWorkspaceFields,
  existsInCloud: boolean,
): Promise<boolean> {
  const path = `users/${uid}/appState/workspace`;
  const ref = doc(db, 'users', uid, 'appState', 'workspace');
  try {
    if (existsInCloud) {
      await updateDoc(ref, {
        theme: payload.theme,
        pattern: payload.pattern,
        fontSize: payload.fontSize,
        activeTab: payload.activeTab,
        selectedClass: payload.selectedClass,
        selectedTopicId: payload.selectedTopicId,
        completedProblemIds: payload.completedProblemIds,
        boardSourceLabel: payload.boardSourceLabel,
        activeProblemIndex: payload.activeProblemIndex,
        visibleStepCount: payload.visibleStepCount,
        boardDefaultShowList: payload.boardDefaultShowList,
        boardStartUnsolved: payload.boardStartUnsolved,
        boardProblems: payload.boardProblems,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    if (isFirestoreOfflineError(error)) return false;
    // Fallback if doc was deleted remotely between hydration and auto-save
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (existsInCloud && code === 'not-found') {
      try {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (retryErr) {
        if (isFirestoreOfflineError(retryErr)) return false;
        handleFirestoreError(retryErr, OperationType.CREATE, path);
      }
    }
    handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveSolverHistoryItem(
  uid: string,
  entry: SolverHistoryEntry,
): Promise<void> {
  const clean = sanitizeSolverHistoryPayload(uid, entry);
  const path = `users/${uid}/solverHistory/${clean.entryId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'solverHistory', clean.entryId), {
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isFirestoreOfflineError(error)) return;
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteSolverHistoryItemCloud(
  uid: string,
  entryId: string,
): Promise<void> {
  const safeEntryId = sanitizeDocId(entryId, 'hist');
  const path = `users/${uid}/solverHistory/${safeEntryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'solverHistory', safeEntryId));
  } catch (error) {
    if (isFirestoreOfflineError(error)) return;
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllSolverHistoryCloud(uid: string): Promise<void> {
  const path = `users/${uid}/solverHistory`;
  try {
    const q = query(
      collection(db, 'users', uid, 'solverHistory'),
      where('uid', '==', uid),
      limit(MAX_HISTORY_ENTRIES * 2),
    );
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    if (isFirestoreOfflineError(error)) return;
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCustomProblemsCloud(
  uid: string,
  topicId: string,
  problems: PracticeProblem[],
): Promise<void> {
  if (!problems.length) return;
  const path = `users/${uid}/customProblems`;
  try {
    const batch = writeBatch(db);
    problems.slice(0, 20).forEach((prob) => {
      const clean = sanitizeCustomProblemPayload(uid, topicId, prob);
      const ref = doc(db, 'users', uid, 'customProblems', sanitizeDocId(clean.problemId, 'prob'));
      batch.set(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    if (isFirestoreOfflineError(error)) return;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserBookCloud(
  uid: string,
  book: ExtractedBookRecord,
): Promise<void> {
  const { meta, exercises } = sanitizeBookPayload(uid, book);
  const bookPath = `users/${meta.uid}/books/${meta.bookId}`;
  try {
    await setDoc(doc(db, 'users', meta.uid, 'books', meta.bookId), {
      ...meta,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isFirestoreOfflineError(error)) return;
    handleFirestoreError(error, OperationType.CREATE, bookPath);
  }

  // Write exercises in safe batches (Firestore allows max 500 ops/batch)
  const chunkSize = 40;
  for (let i = 0; i < exercises.length; i += chunkSize) {
    const chunk = exercises.slice(i, i + chunkSize);
    try {
      const batch = writeBatch(db);
      chunk.forEach((ex) => {
        const ref = doc(db, 'users', meta.uid, 'books', meta.bookId, 'exercises', ex.exerciseId);
        batch.set(ref, {
          ...ex,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (error) {
      if (isFirestoreOfflineError(error)) return;
      handleFirestoreError(error, OperationType.WRITE, `${bookPath}/exercises`);
    }
  }
}

export async function loadUserBooksCloud(uid: string): Promise<ExtractedBookRecord[] | null> {
  const booksPath = `users/${uid}/books`;
  try {
    const q = query(
      collection(db, 'users', uid, 'books'),
      where('uid', '==', uid),
      limit(MAX_BOOKS_LOAD),
    );
    const bookSnap = await getDocs(q);
    if (bookSnap.empty) return [];

    const records: ExtractedBookRecord[] = [];
    for (const d of bookSnap.docs) {
      const meta = d.data();
      const bookId = String(meta.bookId || d.id);
      const exQuery = query(
        collection(db, 'users', uid, 'books', bookId, 'exercises'),
        where('uid', '==', uid),
        limit(MAX_BOOK_EXERCISES_LOAD),
      );
      const exSnap = await getDocs(exQuery);
      const exercises: BookExerciseItem[] = exSnap.docs
        .map((ed) => {
          const eData = ed.data();
          return {
            id: String(eData.exerciseId || ed.id),
            order: Number(eData.order) || 0,
            chapter: String(eData.chapter || 'Chapter 1'),
            exercise: String(eData.exercise || 'Exercise'),
            pageNumber: Number(eData.pageNumber) || 1,
            relatedExamples: Array.isArray(eData.relatedExamples)
              ? (eData.relatedExamples as BookExampleItem[])
              : [],
            questions: Array.isArray(eData.questions)
              ? (eData.questions as BookQuestionItem[])
              : [],
          };
        })
        .sort((a, b) => a.order - b.order);

      const rawRecord: ExtractedBookRecord = {
        id: bookId,
        title: String(meta.title || 'Math Book'),
        fileName: String(meta.fileName || 'book.pdf'),
        classLevel: Math.min(12, Math.max(1, Number(meta.classLevel) || 1)),
        pageCount: Number(meta.pageCount) || 0,
        usedOcr: Boolean(meta.usedOcr),
        extractedAt: String(meta.extractedAt || ''),
        chapters: Array.isArray(meta.chapters) ? meta.chapters.map(String) : [],
        exercises,
        totalExamples: Number(meta.totalExamples) || 0,
        totalQuestions: Number(meta.totalQuestions) || 0,
      };
      records.push(normalizeBookHierarchy(rawRecord).book);
    }
    records.sort((a, b) => (b.extractedAt || '').localeCompare(a.extractedAt || ''));
    return records;
  } catch (error) {
    if (isFirestoreOfflineError(error)) return null;
    handleFirestoreError(error, OperationType.LIST, booksPath);
  }
}

export async function deleteUserBookCloud(uid: string, bookId: string): Promise<void> {
  const safeBookId = sanitizeDocId(bookId, 'book');
  const bookPath = `users/${uid}/books/${safeBookId}`;
  try {
    const exQuery = query(
      collection(db, 'users', uid, 'books', safeBookId, 'exercises'),
      where('uid', '==', uid),
      limit(MAX_BOOK_EXERCISES_LOAD),
    );
    const exSnap = await getDocs(exQuery);
    const batch = writeBatch(db);
    exSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'users', uid, 'books', safeBookId));
    await batch.commit();
  } catch (error) {
    if (isFirestoreOfflineError(error)) return;
    handleFirestoreError(error, OperationType.DELETE, bookPath);
  }
}
