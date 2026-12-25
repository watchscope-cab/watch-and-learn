import test from 'node:test';
import assert from 'node:assert/strict';
import { detectAppPlatform, isRunningStandalone } from './pwaHelpers';

test('detectAppPlatform identifies Windows, Android, iOS, and generic desktop', () => {
  assert.equal(
    detectAppPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/128.0.0.0'),
    'windows',
  );
  assert.equal(
    detectAppPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/128.0.0.0 Mobile'),
    'android',
  );
  assert.equal(
    detectAppPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15'),
    'ios',
  );
  assert.equal(
    detectAppPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5)'),
    'desktop',
  );
});

test('isRunningStandalone returns true when either display-mode or navigator.standalone is true', () => {
  assert.equal(isRunningStandalone(true, false), true);
  assert.equal(isRunningStandalone(false, true), true);
  assert.equal(isRunningStandalone(false, false), false);
});
