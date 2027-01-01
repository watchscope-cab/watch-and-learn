import test from 'node:test';
import assert from 'node:assert/strict';
import { isLikelyVpnExtensionError, shouldRequireOwnerApproval } from './accessGate.ts';

test('shouldRequireOwnerApproval gates non-owner users until owner sets status to allowed', () => {
  // Guests stay on the onboarding/auth screen
  assert.equal(
    shouldRequireOwnerApproval({ isSignedIn: false, isOwner: false, subscriptionStatus: 'none' }),
    false,
  );
  // Owner always bypasses approval gate
  assert.equal(
    shouldRequireOwnerApproval({ isSignedIn: true, isOwner: true, subscriptionStatus: 'none' }),
    false,
  );
  assert.equal(
    shouldRequireOwnerApproval({ isSignedIn: true, isOwner: true, subscriptionStatus: 'pending' }),
    false,
  );
  // Regular signed-in users must be allowed by owner first
  assert.equal(
    shouldRequireOwnerApproval({ isSignedIn: true, isOwner: false, subscriptionStatus: 'none' }),
    true,
  );
  assert.equal(
    shouldRequireOwnerApproval({ isSignedIn: true, isOwner: false, subscriptionStatus: 'pending' }),
    true,
  );
  assert.equal(
    shouldRequireOwnerApproval({ isSignedIn: true, isOwner: false, subscriptionStatus: 'allowed' }),
    false,
  );
});

test('isLikelyVpnExtensionError detects concrete proxy/VPN interceptor errors without false positives', () => {
  assert.equal(
    isLikelyVpnExtensionError(
      'TypeError: Cannot set property fetch of #<Window> which has only a getter',
      'chrome-extension://eppiocemhmnlbhjplcgkofciiegomcon/libs/requests.js',
    ),
    true,
  );
  assert.equal(
    isLikelyVpnExtensionError('Cannot set property fetch of #<Window> which has only a getter'),
    true,
  );
  assert.equal(
    isLikelyVpnExtensionError('Script error', 'chrome-extension://eppiocemhmnlbhjplcgkofciiegomcon/executors/200.js'),
    true,
  );
  assert.equal(isLikelyVpnExtensionError('Network request failed', '/src/App.tsx'), false);
  assert.equal(isLikelyVpnExtensionError('', ''), false);
});
