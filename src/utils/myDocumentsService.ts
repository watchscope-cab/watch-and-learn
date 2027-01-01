import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  isFirestoreOfflineError,
  OperationType,
} from '../lib/firebase';
import type { ExtractedReaderBook, ReaderChapter } from '../types/bookReader';
import {
  buildMyDocumentPayloads,
  formatExtractedBookAsBookish,
  MY_DOC_MAX_CHAPTERS,
  MY_DOC_MAX_DOCS,
  sanitizeFirestoreDocId,
} from './myDocumentsConstants';

/**
 * Loads all private My Documents belonging strictly to `uid`.
 * Uses `where('uid', '==', uid)` to satisfy Firestore security list rules.
 */
export async function loadMyDocumentsCloud(uid: string): Promise<ExtractedReaderBook[]> {
  const safeUid = uid.trim();
  if (!safeUid) return [];
  const basePath = `users/${safeUid}/myDocuments`;

  try {
    const docsQuery = query(
      collection(db, 'users', safeUid, 'myDocuments'),
      where('uid', '==', safeUid),
      limit(MY_DOC_MAX_DOCS),
    );
    const snap = await getDocs(docsQuery);
    const books: ExtractedReaderBook[] = [];

    for (const d of snap.docs) {
      const data = d.data();
      const docId = sanitizeFirestoreDocId(String(data.docId || d.id), 'doc');
      const chaptersQuery = query(
        collection(db, 'users', safeUid, 'myDocuments', docId, 'chapters'),
        where('uid', '==', safeUid),
        limit(MY_DOC_MAX_CHAPTERS),
      );
      const chSnap = await getDocs(chaptersQuery);
      const chapterRows = chSnap.docs
        .map((chDoc, idx) => {
          const ch = chDoc.data();
          return {
            order: typeof ch.order === 'number' && Number.isFinite(ch.order) ? ch.order : idx,
            chapter: {
              id: String(ch.chapterId || chDoc.id),
              chapterNumber: String(ch.chapterNumber || idx + 1),
              title: String(ch.title || `Chapter ${idx + 1}`),
              ...(typeof ch.pageRange === 'string' && ch.pageRange ? { pageRange: ch.pageRange } : {}),
              examples: Array.isArray(ch.examples) ? ch.examples : [],
              exercises: Array.isArray(ch.exercises) ? ch.exercises : [],
            } satisfies ReaderChapter,
          };
        })
        .sort((a, b) => a.order - b.order);
      const chapters: ReaderChapter[] = chapterRows.map((row) => row.chapter);

      const reconstructed: ExtractedReaderBook = {
        id: docId,
        bookName: String(data.bookName || 'Untitled Document'),
        subject: String(data.subject || 'General'),
        classLevel: Number(data.classLevel) || 0,
        curriculum: String(data.curriculum || ''),
        pageCount: Number(data.pageCount) || 0,
        sourceFiles: Array.isArray(data.sourceFiles) ? data.sourceFiles : [],
        usedAi: Boolean(data.usedAi),
        usedOcr: Boolean(data.usedOcr),
        extractedAt: String(data.extractedAt || ''),
        warnings: Array.isArray(data.warnings) ? data.warnings : [],
        chapters,
      };
      books.push(formatExtractedBookAsBookish(reconstructed));
    }

    books.sort((a, b) => (b.extractedAt || '').localeCompare(a.extractedAt || ''));
    return books;
  } catch (error) {
    if (isFirestoreOfflineError(error)) return [];
    handleFirestoreError(error, OperationType.LIST, basePath);
  }
}

/**
 * Saves (creates or updates) a user's extracted document under
 * `/users/{uid}/myDocuments/{docId}` with each chapter stored separately
 * under `/users/{uid}/myDocuments/{docId}/chapters/{chapterId}`.
 */
export async function saveMyDocumentCloud(
  uid: string,
  book: ExtractedReaderBook,
  existsHint = false,
): Promise<boolean> {
  const safeUid = uid.trim();
  if (!safeUid) return false;
  const { meta, chapters } = buildMyDocumentPayloads(safeUid, book);
  const docRef = doc(db, 'users', safeUid, 'myDocuments', meta.docId);
  const docPath = `users/${safeUid}/myDocuments/${meta.docId}`;

  try {
    if (existsHint) {
      await updateDoc(docRef, {
        bookName: meta.bookName,
        subject: meta.subject,
        classLevel: meta.classLevel,
        curriculum: meta.curriculum,
        pageCount: meta.pageCount,
        sourceFiles: meta.sourceFiles,
        usedAi: meta.usedAi,
        usedOcr: meta.usedOcr,
        extractedAt: meta.extractedAt,
        warnings: meta.warnings,
        chapterCount: meta.chapterCount,
        exampleCount: meta.exampleCount,
        exerciseCount: meta.exerciseCount,
        questionCount: meta.questionCount,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...meta,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const ch of chapters) {
      const chRef = doc(
        db,
        'users',
        safeUid,
        'myDocuments',
        meta.docId,
        'chapters',
        ch.chapterId,
      );
      if (existsHint) {
        try {
          await updateDoc(chRef, {
            order: ch.order,
            chapterNumber: ch.chapterNumber,
            title: ch.title,
            pageRange: ch.pageRange,
            examples: ch.examples,
            exercises: ch.exercises,
            updatedAt: serverTimestamp(),
          });
        } catch {
          await setDoc(chRef, {
            ...ch,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } else {
        await setDoc(chRef, {
          ...ch,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    return true;
  } catch (error) {
    if (isFirestoreOfflineError(error)) return false;
    handleFirestoreError(error, existsHint ? OperationType.UPDATE : OperationType.CREATE, docPath);
  }
}

/**
 * Deletes a user's document and all of its child chapter documents.
 */
export async function deleteMyDocumentCloud(uid: string, docIdRaw: string): Promise<boolean> {
  const safeUid = uid.trim();
  if (!safeUid) return false;
  const docId = sanitizeFirestoreDocId(docIdRaw, 'doc');
  const docPath = `users/${safeUid}/myDocuments/${docId}`;

  try {
    const chQuery = query(
      collection(db, 'users', safeUid, 'myDocuments', docId, 'chapters'),
      where('uid', '==', safeUid),
      limit(MY_DOC_MAX_CHAPTERS),
    );
    const chSnap = await getDocs(chQuery);
    for (const chDoc of chSnap.docs) {
      await deleteDoc(doc(db, 'users', safeUid, 'myDocuments', docId, 'chapters', chDoc.id));
    }
    await deleteDoc(doc(db, 'users', safeUid, 'myDocuments', docId));
    return true;
  } catch (error) {
    if (isFirestoreOfflineError(error)) return false;
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

/**
 * Deletes all private My Documents (and their child chapter documents)
 * strictly belonging to `uid`.
 */
export async function deleteAllMyDocumentsCloud(uid: string): Promise<number> {
  const safeUid = uid.trim();
  if (!safeUid) return 0;
  const basePath = `users/${safeUid}/myDocuments`;

  try {
    const docsQuery = query(
      collection(db, 'users', safeUid, 'myDocuments'),
      where('uid', '==', safeUid),
      limit(MY_DOC_MAX_DOCS),
    );
    const snap = await getDocs(docsQuery);
    let deletedCount = 0;
    for (const d of snap.docs) {
      const ok = await deleteMyDocumentCloud(safeUid, d.id);
      if (ok) deletedCount += 1;
    }
    return deletedCount;
  } catch (error) {
    if (isFirestoreOfflineError(error)) return 0;
    handleFirestoreError(error, OperationType.DELETE, basePath);
  }
}
