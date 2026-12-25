import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEnhancedDimensions,
  enhanceLowQualityPixels,
} from './imageEnhance';

test('computeEnhancedDimensions upscales small blurry screenshots and caps huge camera photos', () => {
  const small = computeEnhancedDimensions(400, 200);
  assert.equal(small.wasUpscaled, true);
  assert.equal(small.wasDownscaled, false);
  assert.equal(small.width, 800);
  assert.equal(small.height, 400);

  const medium = computeEnhancedDimensions(1400, 900);
  assert.equal(medium.wasUpscaled, false);
  assert.equal(medium.wasDownscaled, false);
  assert.equal(medium.width, 1400);
  assert.equal(medium.height, 900);

  const huge = computeEnhancedDimensions(4000, 3000);
  assert.equal(huge.wasUpscaled, false);
  assert.equal(huge.wasDownscaled, true);
  assert.equal(huge.width, 1600);
  assert.equal(huge.height, 1200);
});

test('enhanceLowQualityPixels separates faint dark stroke from dim shadowed paper', () => {
  const w = 16;
  const h = 16;
  const pixels = new Uint8ClampedArray(w * h * 4);

  // Dim low-contrast notebook paper: background rgb(145,145,145), faint pencil stroke rgb(105,105,105)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const isInk = x >= 6 && x <= 9 && y >= 4 && y <= 11;
      const v = isInk ? 105 : 145;
      pixels[idx] = v;
      pixels[idx + 1] = v;
      pixels[idx + 2] = v;
      pixels[idx + 3] = 255;
    }
  }

  const out = enhanceLowQualityPixels(pixels, w, h);

  // Paper pixel at (1,1) should become bright (> 200) while interior ink at (7,7) becomes much darker (< 95)
  const paperLum = out[(1 * w + 1) * 4];
  const inkLum = out[(7 * w + 7) * 4];
  assert.ok(paperLum > 200, `Expected bright background, got ${paperLum}`);
  assert.ok(inkLum < 95, `Expected crisp dark ink, got ${inkLum}`);
  assert.ok(paperLum - inkLum > 120, 'Expected large readability contrast gap');
});

test('enhanceLowQualityPixels leaves completely uniform canvas unchanged', () => {
  const w = 6;
  const h = 6;
  const flat = new Uint8ClampedArray(w * h * 4).fill(200);
  const out = enhanceLowQualityPixels(flat, w, h);
  assert.equal(out[0], 200);
  assert.equal(out[10], 200);
});
