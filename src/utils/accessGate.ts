import type { SubscriptionStatus } from './userAccountService';

export interface OwnerApprovalCheckInput {
  isSignedIn: boolean;
  isOwner: boolean;
  subscriptionStatus: SubscriptionStatus;
}

/**
 * Returns true when the signed-in user must wait for the app owner
 * to click "Allow" before opening the main Digi-MBS workspace.
 * Guests are handled by the sign-up/install gate; the owner always passes.
 */
export function shouldRequireOwnerApproval({
  isSignedIn,
  isOwner,
  subscriptionStatus,
}: OwnerApprovalCheckInput): boolean {
  if (!isSignedIn) return false;
  if (isOwner) return false;
  return subscriptionStatus !== 'allowed';
}

const VPN_EXTENSION_PATTERNS = [
  /eppiocemhmnlbhjplcgkofciiegomcon/i,
  /cannot set property fetch of #<window>/i,
];

/**
 * Detects concrete browser error signatures from injected VPN/proxy
 * request-interceptor extensions (e.g. Urban VPN) without guessing or
 * falsely flagging legitimate users.
 */
export function isLikelyVpnExtensionError(
  message: string | undefined | null,
  filename?: string | undefined | null,
): boolean {
  const combined = `${message || ''} ${filename || ''}`.trim();
  if (!combined) return false;
  return VPN_EXTENSION_PATTERNS.some((pattern) => pattern.test(combined));
}
