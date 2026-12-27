import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  EMAIL_MAX_LENGTH,
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  PASSWORD_MIN_LENGTH,
  getFriendlyAccountError,
  getUserInitials,
  sanitizeEmail,
  sanitizeName,
  validateEmailInput,
  validateNameInput,
  validatePasswordInput,
  validateSignInInput,
  validateSignUpInput,
} from './accountValidation.ts';

describe('accountValidation', () => {
  it('sanitizes names and emails', () => {
    assert.equal(sanitizeName('  Ada   Lovelace  '), 'Ada Lovelace');
    assert.equal(sanitizeEmail('  ADA@Example.COM '), 'ada@example.com');
  });

  it('validates names against blueprint bounds', () => {
    assert.ok(validateNameInput(''));
    assert.ok(validateNameInput('A'));
    assert.equal(validateNameInput('A'.repeat(NAME_MIN_LENGTH)), null);
    assert.equal(validateNameInput('A'.repeat(NAME_MAX_LENGTH)), null);
    assert.ok(validateNameInput('A'.repeat(NAME_MAX_LENGTH + 1)));
  });

  it('validates email format and max length', () => {
    assert.ok(validateEmailInput(''));
    assert.ok(validateEmailInput('not-an-email'));
    assert.ok(validateEmailInput('user@domain'));
    assert.ok(validateEmailInput(`${'a'.repeat(EMAIL_MAX_LENGTH)}@example.com`));
    assert.equal(validateEmailInput('student@school.edu'), null);
  });

  it('validates password minimum length', () => {
    assert.ok(validatePasswordInput(''));
    assert.ok(validatePasswordInput('12345'));
    assert.equal(validatePasswordInput('1'.repeat(PASSWORD_MIN_LENGTH)), null);
  });

  it('validates full sign-up payloads and returns sanitized output', () => {
    const ok = validateSignUpInput('  Riya  Sharma ', ' Riya@Mail.com ', 'secret123');
    assert.equal(ok.valid, true);
    assert.deepEqual(ok.errors, {});
    assert.deepEqual(ok.data, {
      name: 'Riya Sharma',
      email: 'riya@mail.com',
      password: 'secret123',
    });

    const bad = validateSignUpInput('R', 'bad', '123');
    assert.equal(bad.valid, false);
    assert.ok(bad.errors.name);
    assert.ok(bad.errors.email);
    assert.ok(bad.errors.password);
  });

  it('validates sign-in payloads', () => {
    const bad = validateSignInInput('bad', '');
    assert.equal(bad.valid, false);
    assert.ok(bad.errors.email);
    assert.ok(bad.errors.password);

    const ok = validateSignInInput('Student@Mail.com', 'pw1234');
    assert.equal(ok.valid, true);
    assert.equal(ok.data.email, 'student@mail.com');
  });

  it('computes clean avatar initials', () => {
    assert.equal(getUserInitials('Ada Lovelace', 'ada@example.com'), 'AL');
    assert.equal(getUserInitials('Riya', 'riya@example.com'), 'RI');
    assert.equal(getUserInitials('', 'student@example.com'), 'ST');
    assert.equal(getUserInitials('', ''), 'U');
  });

  it('maps Firebase auth error codes to clear messages', () => {
    assert.match(
      getFriendlyAccountError({ code: 'auth/operation-not-allowed' }),
      /Email\/Password sign-up is not enabled/i,
    );
    assert.match(
      getFriendlyAccountError({ code: 'auth/email-already-in-use' }),
      /already exists/i,
    );
    assert.match(
      getFriendlyAccountError({ code: 'auth/invalid-credential' }),
      /Incorrect email or password/i,
    );
  });
});
