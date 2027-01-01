export const WHATSAPP_NUMBER_REGEX = /^(\+?[0-9][0-9\s\-()]{5,22})?$/;
export const DEFAULT_SHARED_APP_URL =
  'https://ais-pre-w63efs4idn2oygngytc447-1044814004970.asia-east1.run.app';
export const WHATSAPP_NUMBER_MAX_LENGTH = 24;
export const WHATSAPP_MESSAGE_MAX_LENGTH = 1000;
export const WHATSAPP_URL_MAX_LENGTH = 500;

export interface WhatsAppOwnerSettings {
  whatsappNumber: string;
  shareMessage: string;
  shareUrl: string;
}

export function buildDefaultWhatsAppMessage(appUrl: string = DEFAULT_SHARED_APP_URL): string {
  const cleanUrl = appUrl.trim() || DEFAULT_SHARED_APP_URL;
  return [
    'Hi! Try Digi-MBS — a free, easy math whiteboard app for Windows and Mobile.',
    '• Read PDF, MS Word, photos & camera scans',
    '• Step-by-step textbook solutions with Voice narration',
    '• All 48 math topics with formulas, theory Q&A & practice',
    '• Your saved documents stay private to your own account',
    '',
    `Open Digi-MBS: ${cleanUrl}`,
  ].join('\n');
}

export function normalizeWhatsAppDigits(raw: string): string {
  return raw.replace(/\D+/g, '').slice(0, 15);
}

export function validateWhatsAppNumberInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null; // Blank allowed (lets owner pick any WhatsApp contact/group)
  if (trimmed.length > WHATSAPP_NUMBER_MAX_LENGTH) {
    return `WhatsApp number must be ${WHATSAPP_NUMBER_MAX_LENGTH} characters or fewer.`;
  }
  if (!WHATSAPP_NUMBER_REGEX.test(trimmed)) {
    return 'Enter a valid phone number with country code (digits, +, spaces, or dashes only).';
  }
  const digits = normalizeWhatsAppDigits(trimmed);
  if (digits.length < 7 || digits.length > 15) {
    return 'Include your country code and enter between 7 and 15 digits (e.g. +971 50 123 4567).';
  }
  return null;
}

export function sanitizeWhatsAppSettings(
  input: Partial<WhatsAppOwnerSettings>,
): WhatsAppOwnerSettings {
  const rawNumber = typeof input.whatsappNumber === 'string' ? input.whatsappNumber.trim() : '';
  const cleanNumber = WHATSAPP_NUMBER_REGEX.test(rawNumber)
    ? rawNumber.slice(0, WHATSAPP_NUMBER_MAX_LENGTH)
    : '';

  const rawUrl = typeof input.shareUrl === 'string' ? input.shareUrl.trim() : '';
  const safeUrl =
    /^https?:\/\//i.test(rawUrl) && rawUrl.length <= WHATSAPP_URL_MAX_LENGTH
      ? rawUrl
      : DEFAULT_SHARED_APP_URL;

  const rawMsg = typeof input.shareMessage === 'string' ? input.shareMessage.trim() : '';
  const cleanMsg = (rawMsg || buildDefaultWhatsAppMessage(safeUrl)).slice(
    0,
    WHATSAPP_MESSAGE_MAX_LENGTH,
  );

  return {
    whatsappNumber: cleanNumber,
    shareMessage: cleanMsg,
    shareUrl: safeUrl,
  };
}

export function buildWhatsAppShareUrl(message: string, rawNumber?: string): string {
  const text = encodeURIComponent(message.trim().slice(0, WHATSAPP_MESSAGE_MAX_LENGTH));
  const digits = rawNumber ? normalizeWhatsAppDigits(rawNumber) : '';
  if (digits.length >= 7 && digits.length <= 15) {
    return `https://wa.me/${digits}?text=${text}`;
  }
  return `https://wa.me/?text=${text}`;
}

export function formatWhatsAppDisplayNumber(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'Not set';
  const digits = normalizeWhatsAppDigits(trimmed);
  if (!digits) return 'Not set';
  return trimmed.startsWith('+') ? trimmed : `+${digits}`;
}

export function buildOwnerDocShareMessage(params: {
  bookName?: string;
  subject?: string;
  classLevel?: number;
  chapterCount?: number;
  questionCount?: number;
  appUrl?: string;
}): string {
  const cleanUrl = (params.appUrl || DEFAULT_SHARED_APP_URL).trim() || DEFAULT_SHARED_APP_URL;
  const cleanName = (params.bookName || '').trim();
  if (!cleanName) {
    return buildDefaultWhatsAppMessage(cleanUrl);
  }
  const details: string[] = [];
  if (typeof params.classLevel === 'number' && params.classLevel >= 1 && params.classLevel <= 12) {
    details.push(`Class ${params.classLevel}`);
  }
  if (params.subject?.trim()) {
    details.push(params.subject.trim());
  }
  const counts: string[] = [];
  if (typeof params.chapterCount === 'number' && params.chapterCount > 0) {
    counts.push(`${params.chapterCount} ${params.chapterCount === 1 ? 'chapter' : 'chapters'}`);
  }
  if (typeof params.questionCount === 'number' && params.questionCount > 0) {
    counts.push(`${params.questionCount} ${params.questionCount === 1 ? 'question' : 'questions'}`);
  }
  return [
    `Digi-MBS Document: ${cleanName}`,
    ...(details.length > 0 ? [`Level: ${details.join(' · ')}`] : []),
    ...(counts.length > 0 ? [`Contents: ${counts.join(' · ')}`] : []),
    '',
    'Open Digi-MBS to read, study, and solve step-by-step:',
    cleanUrl,
  ].join('\n');
}

export function ensureAppLinkInWhatsAppMessage(message?: string, appUrl?: string): string {
  const rawUrl = (appUrl || '').trim();
  const safeUrl =
    /^https?:\/\//i.test(rawUrl) && rawUrl.length <= WHATSAPP_URL_MAX_LENGTH
      ? rawUrl
      : DEFAULT_SHARED_APP_URL;
  const trimmedMsg = (message || '').trim();
  if (!trimmedMsg) {
    return buildDefaultWhatsAppMessage(safeUrl);
  }
  if (trimmedMsg.includes(safeUrl) || /https?:\/\/\S+/i.test(trimmedMsg)) {
    return trimmedMsg.slice(0, WHATSAPP_MESSAGE_MAX_LENGTH);
  }
  const suffix = `\n\nOpen Digi-MBS: ${safeUrl}`;
  const maxBodyLen = Math.max(0, WHATSAPP_MESSAGE_MAX_LENGTH - suffix.length);
  return `${trimmedMsg.slice(0, maxBodyLen).trimEnd()}${suffix}`;
}

export function buildDirectWhatsAppShareUrl(options?: {
  shareMessage?: string;
  shareUrl?: string;
}): string {
  const messageWithLink = ensureAppLinkInWhatsAppMessage(
    options?.shareMessage,
    options?.shareUrl,
  );
  return buildWhatsAppShareUrl(messageWithLink);
}
