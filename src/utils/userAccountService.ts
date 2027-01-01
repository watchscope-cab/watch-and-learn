import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isFirestoreOfflineError,
  logFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  sanitizeEmail,
  sanitizeName,
} from './accountValidation';
import { signOutGoogleClassroom } from './googleAuth';

export type AccountProvider = 'password' | 'google';
export type SubscriptionStatus = 'none' | 'pending' | 'allowed';

export function normalizeSubscriptionStatus(raw: unknown): SubscriptionStatus {
  if (raw === 'allowed' || raw === 'pending') return raw;
  return 'none';
}

export interface UserProfileDoc {
  uid: string;
  name: string;
  email: string;
  authProvider: AccountProvider;
  subscriptionStatus?: SubscriptionStatus;
}

function resolveProfileName(rawName: string | null | undefined, email: string): string {
  const cleaned = sanitizeName(rawName || '');
  if (cleaned.length >= NAME_MIN_LENGTH) {
    return cleaned.slice(0, NAME_MAX_LENGTH);
  }
  const localPart = sanitizeName((email.split('@')[0] || 'User').replace(/[._-]+/g, ' '));
  if (localPart.length >= NAME_MIN_LENGTH) {
    return localPart.slice(0, NAME_MAX_LENGTH);
  }
  return 'Digi-MBS User';
}

function detectProvider(user: User): AccountProvider {
  const hasGoogle = user.providerData.some((p) => p.providerId === 'google.com');
  return hasGoogle ? 'google' : 'password';
}

const pendingEnsureByUid = new Map<string, Promise<UserProfileDoc | null>>();

function buildFallbackProfile(
  user: User,
  preferredName?: string,
  preferredProvider?: AccountProvider,
): UserProfileDoc | null {
  const email = sanitizeEmail(user.email || '');
  if (!email) return null;
  return {
    uid: user.uid,
    name: resolveProfileName(preferredName || user.displayName, email),
    email,
    authProvider: preferredProvider || detectProvider(user),
  };
}

export async function fetchUserProfile(uid: string): Promise<UserProfileDoc | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid || uid),
      name: String(data.name || ''),
      email: String(data.email || ''),
      authProvider: data.authProvider === 'google' ? 'google' : 'password',
      subscriptionStatus: normalizeSubscriptionStatus(data.subscriptionStatus),
    };
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeToUserProfile(
  uid: string,
  onProfile: (profile: UserProfileDoc) => void,
  onMissing?: () => void,
): () => void {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) {
        onMissing?.();
        return;
      }
      const data = snap.data();
      onProfile({
        uid: String(data.uid || uid),
        name: String(data.name || ''),
        email: String(data.email || ''),
        authProvider: data.authProvider === 'google' ? 'google' : 'password',
        subscriptionStatus: normalizeSubscriptionStatus(data.subscriptionStatus),
      });
    },
    (error) => {
      if (isFirestoreOfflineError(error)) return;
      if (!auth.currentUser || auth.currentUser.uid !== uid) return;
      logFirestoreError(error, OperationType.GET, path);
    },
  );
}

export async function ensureUserProfile(
  user: User,
  preferredName?: string,
  preferredProvider?: AccountProvider,
): Promise<UserProfileDoc | null> {
  const fallback = buildFallbackProfile(user, preferredName, preferredProvider);
  if (!fallback) return null;

  const existingRequest = pendingEnsureByUid.get(user.uid);
  if (existingRequest) {
    return existingRequest;
  }

  const task = (async (): Promise<UserProfileDoc | null> => {
    const path = `users/${user.uid}`;
    let existing: UserProfileDoc | null = null;
    try {
      const snap = await getDoc(doc(db, 'users', user.uid));
      if (snap.exists()) {
        const data = snap.data();
        existing = {
          uid: String(data.uid || user.uid),
          name: String(data.name || fallback.name),
          email: String(data.email || fallback.email),
          authProvider: data.authProvider === 'google' ? 'google' : 'password',
          subscriptionStatus: normalizeSubscriptionStatus(data.subscriptionStatus),
        };
      }
    } catch (error) {
      if (isFirestoreOfflineError(error)) {
        return fallback;
      }
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (existing) {
      return existing;
    }

    try {
      await setDoc(doc(db, 'users', user.uid), {
        ...fallback,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return fallback;
    } catch (error) {
      if (isFirestoreOfflineError(error)) {
        return fallback;
      }
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  })().finally(() => {
    pendingEnsureByUid.delete(user.uid);
  });

  pendingEnsureByUid.set(user.uid, task);
  return task;
}

export async function signUpWithNameAndEmail(
  name: string,
  email: string,
  password: string,
): Promise<{ user: User; profile: UserProfileDoc | null }> {
  const cleanName = sanitizeName(name).slice(0, NAME_MAX_LENGTH);
  const cleanEmail = sanitizeEmail(email);
  const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  await updateProfile(credential.user, { displayName: cleanName });

  const path = `users/${credential.user.uid}`;
  const profile: UserProfileDoc = {
    uid: credential.user.uid,
    name: cleanName,
    email: cleanEmail,
    authProvider: 'password',
  };
  try {
    await setDoc(doc(db, 'users', credential.user.uid), {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (!isFirestoreOfflineError(error)) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return { user: credential.user, profile };
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<{ user: User; profile: UserProfileDoc | null }> {
  const cleanEmail = sanitizeEmail(email);
  const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
  const profile = await ensureUserProfile(credential.user);
  return { user: credential.user, profile };
}

export async function signInWithGoogleBasic(): Promise<{
  user: User;
  profile: UserProfileDoc | null;
}> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await signInWithPopup(auth, provider);
  const profile = await ensureUserProfile(credential.user, undefined, 'google');
  return { user: credential.user, profile };
}

export async function updateAccountDisplayName(name: string): Promise<UserProfileDoc | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const cleanName = sanitizeName(name).slice(0, NAME_MAX_LENGTH);
  await updateProfile(user, { displayName: cleanName });

  const path = `users/${user.uid}`;
  const existing = await fetchUserProfile(user.uid);
  if (!existing) {
    return ensureUserProfile(user, cleanName);
  }

  try {
    await updateDoc(doc(db, 'users', user.uid), {
      name: cleanName,
      updatedAt: serverTimestamp(),
    });
    return { ...existing, name: cleanName };
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return { ...existing, name: cleanName };
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function requestAppSubscription(): Promise<SubscriptionStatus> {
  const user = auth.currentUser;
  if (!user) return 'none';
  const path = `users/${user.uid}`;
  let existing = await fetchUserProfile(user.uid);
  if (!existing) {
    existing = await ensureUserProfile(user);
  }
  if (existing?.subscriptionStatus === 'allowed') {
    return 'allowed';
  }
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      subscriptionStatus: 'pending',
      updatedAt: serverTimestamp(),
    });
    return 'pending';
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return 'pending';
    }
    const errCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (errCode === 'not-found') {
      const fallback = existing || buildFallbackProfile(user);
      if (fallback) {
        try {
          await setDoc(doc(db, 'users', user.uid), {
            ...fallback,
            subscriptionStatus: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return 'pending';
        } catch (createErr) {
          if (isFirestoreOfflineError(createErr)) return 'pending';
          handleFirestoreError(createErr, OperationType.CREATE, path);
        }
      }
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function sendAccountPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, sanitizeEmail(email));
}

export async function sendAccountVerificationEmail(): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  await sendEmailVerification(user);
}

export async function signOutAccount(): Promise<void> {
  await signOutGoogleClassroom();
}
