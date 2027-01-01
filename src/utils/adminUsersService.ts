import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  isFirestoreOfflineError,
  OperationType,
} from '../lib/firebase';
import {
  normalizeSubscriptionStatus,
  type AccountProvider,
  type SubscriptionStatus,
} from './userAccountService';

export const OWNER_ADMIN_EMAIL = 'uae00751@gmail.com';
const MAX_ADMIN_USERS_LOAD = 200;

export interface AdminUserRecord {
  uid: string;
  name: string;
  email: string;
  authProvider: AccountProvider;
  subscriptionStatus: SubscriptionStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

export function isOwnerAdmin(
  user: { email?: string | null; emailVerified?: boolean } | null | undefined,
): boolean {
  if (!user || !user.email || !user.emailVerified) return false;
  return user.email.trim().toLowerCase() === OWNER_ADMIN_EMAIL;
}

function readTimestampMs(value: unknown): number {
  if (
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof (value as { toMillis: unknown }).toMillis === 'function'
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function formatShortDate(ms: number): string {
  if (!ms || !Number.isFinite(ms)) return '—';
  try {
    return new Date(ms).toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export async function loadAllUsersForOwner(): Promise<AdminUserRecord[]> {
  const path = 'users';
  try {
    const q = query(collection(db, 'users'), limit(MAX_ADMIN_USERS_LOAD));
    const snap = await getDocs(q);
    const records: AdminUserRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        name: String(data.name || 'Unnamed User'),
        email: String(data.email || ''),
        authProvider: data.authProvider === 'google' ? 'google' : 'password',
        subscriptionStatus: normalizeSubscriptionStatus(data.subscriptionStatus),
        createdAtMs: readTimestampMs(data.createdAt),
        updatedAtMs: readTimestampMs(data.updatedAt),
      };
    });
    records.sort((a, b) => (b.updatedAtMs || b.createdAtMs) - (a.updatedAtMs || a.createdAtMs));
    return records;
  } catch (error) {
    if (isFirestoreOfflineError(error)) return [];
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function setUserSubscriptionStatusForOwner(
  targetUid: string,
  nextStatus: 'allowed' | 'none',
): Promise<'allowed' | 'none'> {
  const safeUid = targetUid.trim();
  const path = `users/${safeUid}`;
  try {
    await updateDoc(doc(db, 'users', safeUid), {
      subscriptionStatus: nextStatus,
      updatedAt: serverTimestamp(),
    });
    return nextStatus;
  } catch (error) {
    if (isFirestoreOfflineError(error)) return nextStatus;
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
