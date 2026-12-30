import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDefaultWhatsAppMessage,
  buildWhatsAppShareUrl,
  DEFAULT_SHARED_APP_URL,
  formatWhatsAppDisplayNumber,
  normalizeWhatsAppDigits,
  sanitizeWhatsAppSettings,
  validateWhatsAppNumberInput,
} from './whatsappShare.ts';

test('normalizeWhatsAppDigits strips symbols and caps at 15 digits', () => {
  assert.equal(normalizeWhatsAppDigits('+971 50-123 (4567)'), '971501234567');
  assert.equal(normalizeWhatsAppDigits('0092 300 1234567890123').length, 15);
});

test('validateWhatsAppNumberInput allows empty or valid international numbers and rejects bad input', () => {
  assert.equal(validateWhatsAppNumberInput(''), null);
  assert.equal(validateWhatsAppNumberInput('+971 50 123 4567'), null);
  assert.equal(validateWhatsAppNumberInput('923001234567'), null);
  assert.ok(validateWhatsAppNumberInput('12345'));
  assert.ok(validateWhatsAppNumberInput('abc-1234567'));
  assert.ok(validateWhatsAppNumberInput('+1234567890123456789012345'));
});

test('buildWhatsAppShareUrl targets saved number when valid or opens generic picker when empty', () => {
  const msg = 'Hello Digi-MBS!';
  assert.equal(
    buildWhatsAppShareUrl(msg, '+971 50 123 4567'),
    'https://wa.me/971501234567?text=Hello%20Digi-MBS!',
  );
  assert.equal(
    buildWhatsAppShareUrl(msg, ''),
    'https://wa.me/?text=Hello%20Digi-MBS!',
  );
  assert.equal(
    buildWhatsAppShareUrl(msg, '123'),
    'https://wa.me/?text=Hello%20Digi-MBS!',
  );
});

test('sanitizeWhatsAppSettings enforces URL scheme and length bounds', () => {
  const clean = sanitizeWhatsAppSettings({
    whatsappNumber: '+971 50 123 4567',
    shareUrl: 'javascript:alert(1)',
    shareMessage: '  Join Digi-MBS  ',
  });
  assert.equal(clean.whatsappNumber, '+971 50 123 4567');
  assert.equal(clean.shareUrl, DEFAULT_SHARED_APP_URL);
  assert.equal(clean.shareMessage, 'Join Digi-MBS');
});

test('buildDefaultWhatsAppMessage includes app URL and key capabilities', () => {
  const msg = buildDefaultWhatsAppMessage('https://example.com/app');
  assert.ok(msg.includes('https://example.com/app'));
  assert.ok(msg.includes('Digi-MBS'));
  assert.equal(formatWhatsAppDisplayNumber(''), 'Not set');
  assert.equal(formatWhatsAppDisplayNumber('971501234567'), '+971501234567');
});
