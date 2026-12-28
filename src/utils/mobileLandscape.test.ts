import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isCompactLandscapeViewport,
  shouldUseLandscapeSplit,
} from './mobileLandscape.ts';

test('isCompactLandscapeViewport detects phones held sideways and excludes portrait and desktop', () => {
  // iPhone 14 landscape
  assert.equal(isCompactLandscapeViewport({ width: 844, height: 390 }), true);
  // Pixel 7 landscape
  assert.equal(isCompactLandscapeViewport({ width: 915, height: 412 }), true);
  // iPhone SE landscape
  assert.equal(isCompactLandscapeViewport({ width: 667, height: 375 }), true);
  // Wide phone landscape
  assert.equal(isCompactLandscapeViewport({ width: 1024, height: 480 }), true);

  // Portrait phones
  assert.equal(isCompactLandscapeViewport({ width: 390, height: 844 }), false);
  assert.equal(isCompactLandscapeViewport({ width: 412, height: 915 }), false);

  // Tall desktop / tablet screens
  assert.equal(isCompactLandscapeViewport({ width: 1440, height: 900 }), false);
  assert.equal(isCompactLandscapeViewport({ width: 1024, height: 768 }), false);

  // Invalid sizes
  assert.equal(isCompactLandscapeViewport({ width: Number.NaN, height: 400 }), false);
});

test('shouldUseLandscapeSplit activates for desktop or compact mobile landscape', () => {
  assert.equal(shouldUseLandscapeSplit({ width: 844, height: 390 }), true);
  assert.equal(shouldUseLandscapeSplit({ width: 1440, height: 900 }), true);
  assert.equal(shouldUseLandscapeSplit({ width: 390, height: 844 }), false);
  assert.equal(shouldUseLandscapeSplit({ width: 768, height: 1024 }), false);
});
