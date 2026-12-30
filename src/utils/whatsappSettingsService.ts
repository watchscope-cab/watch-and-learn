import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  isFirestoreOfflineError,
  OperationType,
} from '../lib/firebase';
import {
  buildDefaultWhatsAppMessage,
  DEFAULT_SHARED_APP_URL,
  sanitizeWhatsAppSettings,
  type WhatsAppOwnerSettings,
} from './whatsappShare';

const SETTINGS_DOC_PATH = 'ownerSettings/whatsapp';

function getLocalCacheKey(ownerUid: string): string {
  return `mathboard_owner_whatsapp_v1__u_${ownerUid}`;
}

export function readCachedOwnerWhatsAppSettings(ownerUid: string): WhatsAppOwnerSettings {
  const fallback: WhatsAppOwnerSettings = {
    whatsappNumber: '',
    shareMessage: buildDefaultWhatsAppMessage(DEFAULT_SHARED_APP_URL),
    shareUrl: DEFAULT_SHARED_APP_URL,
  };
  try {
    const raw = window.localStorage.getItem(getLocalCacheKey(ownerUid));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<WhatsAppOwnerSettings>;
    return sanitizeWhatsAppSettings(parsed);
  } catch {
    return fallback;
  }
}

function writeCachedOwnerWhatsAppSettings(ownerUid: string, settings: WhatsAppOwnerSettings): void {
  try {
    window.localStorage.setItem(getLocalCacheKey(ownerUid), JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export async function loadOwnerWhatsAppSettingsCloud(
  ownerUid: string,
): Promise<{ settings: WhatsAppOwnerSettings; existsInCloud: boolean }> {
  const ref = doc(db, 'ownerSettings', 'whatsapp');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return {
        settings: readCachedOwnerWhatsAppSettings(ownerUid),
        existsInCloud: false,
      };
    }
    const data = snap.data();
    const settings = sanitizeWhatsAppSettings({
      whatsappNumber: typeof data.whatsappNumber === 'string' ? data.whatsappNumber : '',
      shareMessage: typeof data.shareMessage === 'string' ? data.shareMessage : undefined,
      shareUrl: typeof data.shareUrl === 'string' ? data.shareUrl : undefined,
    });
    writeCachedOwnerWhatsAppSettings(ownerUid, settings);
    return { settings, existsInCloud: true };
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return {
        settings: readCachedOwnerWhatsAppSettings(ownerUid),
        existsInCloud: false,
      };
    }
    handleFirestoreError(error, OperationType.GET, SETTINGS_DOC_PATH);
  }
}

export async function saveOwnerWhatsAppSettingsCloud(
  ownerUid: string,
  input: Partial<WhatsAppOwnerSettings>,
  existsInCloud: boolean,
): Promise<WhatsAppOwnerSettings> {
  const clean = sanitizeWhatsAppSettings(input);
  writeCachedOwnerWhatsAppSettings(ownerUid, clean);
  const ref = doc(db, 'ownerSettings', 'whatsapp');
  try {
    if (existsInCloud) {
      await setDoc(
        ref,
        {
          whatsappNumber: clean.whatsappNumber,
          shareMessage: clean.shareMessage,
          shareUrl: clean.shareUrl,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    } else {
      await setDoc(ref, {
        ownerUid,
        whatsappNumber: clean.whatsappNumber,
        shareMessage: clean.shareMessage,
        shareUrl: clean.shareUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return clean;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return clean;
    }
    handleFirestoreError(
      error,
      existsInCloud ? OperationType.UPDATE : OperationType.CREATE,
      SETTINGS_DOC_PATH,
    );
  }
}
