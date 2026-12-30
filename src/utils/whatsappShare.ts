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
