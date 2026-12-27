// Validation constants synchronized verbatim with firebase-blueprint.json
export const UID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 80;
export const EMAIL_MIN_LENGTH = 5;
export const EMAIL_MAX_LENGTH = 254;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 128;

export interface AccountFieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

export interface SanitizedSignUpInput {
  name: string;
  email: string;
  password: string;
}

export interface SanitizedSignInInput {
  email: string;
  password: string;
}

export function sanitizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function sanitizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateNameInput(rawName: string): string | null {
  const name = sanitizeName(rawName);
  if (!name) return 'Please enter your full name.';
  if (name.length < NAME_MIN_LENGTH) {
    return `Name must be at least ${NAME_MIN_LENGTH} characters.`;
  }
  if (name.length > NAME_MAX_LENGTH) {
    return `Name must be ${NAME_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

export function validateEmailInput(rawEmail: string): string | null {
  const email = sanitizeEmail(rawEmail);
  if (!email) return 'Please enter your email address.';
  if (email.length < EMAIL_MIN_LENGTH || email.length > EMAIL_MAX_LENGTH) {
    return 'Please enter a valid email address.';
  }
  if (!EMAIL_PATTERN.test(email)) {
    return 'Please enter a valid email address (for example, name@example.com).';
  }
  return null;
}

export function validatePasswordInput(rawPassword: string): string | null {
  if (!rawPassword) return 'Please enter a password.';
  if (rawPassword.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (rawPassword.length > PASSWORD_MAX_LENGTH) {
    return `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

export function validateSignUpInput(
  rawName: string,
  rawEmail: string,
  rawPassword: string,
): { valid: boolean; errors: AccountFieldErrors; data: SanitizedSignUpInput } {
  const errors: AccountFieldErrors = {};
  const nameErr = validateNameInput(rawName);
  const emailErr = validateEmailInput(rawEmail);
  const passwordErr = validatePasswordInput(rawPassword);

  if (nameErr) errors.name = nameErr;
  if (emailErr) errors.email = emailErr;
  if (passwordErr) errors.password = passwordErr;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      name: sanitizeName(rawName),
      email: sanitizeEmail(rawEmail),
      password: rawPassword,
    },
  };
}

export function validateSignInInput(
  rawEmail: string,
  rawPassword: string,
): { valid: boolean; errors: AccountFieldErrors; data: SanitizedSignInInput } {
  const errors: AccountFieldErrors = {};
  const emailErr = validateEmailInput(rawEmail);
  if (emailErr) errors.email = emailErr;
  if (!rawPassword) errors.password = 'Please enter your password.';

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      email: sanitizeEmail(rawEmail),
      password: rawPassword,
    },
  };
}

export function getUserInitials(name?: string | null, email?: string | null): string {
  const cleanName = (name || '').trim();
  if (cleanName) {
    const parts = cleanName.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  const cleanEmail = (email || '').trim();
  if (cleanEmail) {
    return cleanEmail.slice(0, 2).toUpperCase();
  }
  return 'U';
}

export function getFriendlyAccountError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your details and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
    case 'auth/operation-by-client-not-allowed':
      return 'Email/Password sign-up is not enabled in Firebase Console yet. Enable it under Authentication → Sign-in method, or use Sign in with Gmail.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was canceled. Try again whenever you are ready.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in window. Please allow pop-ups and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Authentication.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    default:
      break;
  }

  if (err instanceof Error && err.message) {
    if (err.message.includes('Missing or insufficient permissions')) {
      return 'Your account was created, but we could not save your profile right now. Please try again.';
    }
    try {
      const parsed = JSON.parse(err.message) as { error?: string };
      if (parsed && typeof parsed.error === 'string' && parsed.error) {
        return parsed.error.includes('Missing or insufficient permissions')
          ? 'Could not save your account profile due to database permissions. Please try again.'
          : parsed.error;
      }
    } catch {
      // Not a JSON-encoded FirestoreErrorInfo
    }
    return err.message;
  }

  return 'Could not complete your request. Please try again.';
}
