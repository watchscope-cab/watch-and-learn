import test from 'node:test';
import assert from 'node:assert/strict';

const OWNER_ADMIN_EMAIL = 'uae00751@gmail.com';

function isOwnerAdminCheck(
  user: { email?: string | null; emailVerified?: boolean } | null | undefined,
): boolean {
  if (!user || !user.email || !user.emailVerified) return false;
  return user.email.trim().toLowerCase() === OWNER_ADMIN_EMAIL;
}

test('isOwnerAdmin grants access only to verified owner email', () => {
  assert.equal(isOwnerAdminCheck(null), false);
  assert.equal(isOwnerAdminCheck(undefined), false);
  assert.equal(isOwnerAdminCheck({ email: 'student@gmail.com', emailVerified: true }), false);
  assert.equal(isOwnerAdminCheck({ email: 'uae00751@gmail.com', emailVerified: false }), false);
  assert.equal(isOwnerAdminCheck({ email: 'uae00751@gmail.com', emailVerified: true }), true);
  assert.equal(isOwnerAdminCheck({ email: '  UAE00751@Gmail.com  ', emailVerified: true }), true);
});

function normalizeSubscriptionStatusCheck(raw: unknown): 'none' | 'pending' | 'allowed' {
  if (raw === 'allowed' || raw === 'pending') return raw;
  return 'none';
}

test('normalizeSubscriptionStatus allows only none, pending, or allowed', () => {
  assert.equal(normalizeSubscriptionStatusCheck('allowed'), 'allowed');
  assert.equal(normalizeSubscriptionStatusCheck('pending'), 'pending');
  assert.equal(normalizeSubscriptionStatusCheck('none'), 'none');
  assert.equal(normalizeSubscriptionStatusCheck(undefined), 'none');
  assert.equal(normalizeSubscriptionStatusCheck('admin'), 'none');
  assert.equal(normalizeSubscriptionStatusCheck(null), 'none');
});
