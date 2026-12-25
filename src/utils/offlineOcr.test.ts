import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanOfflineOcrText, OFFLINE_OCR_ASSET_URLS } from './offlineOcr';

test('OFFLINE_OCR_ASSET_URLS points exclusively to self-hosted local assets', () => {
  assert.ok(OFFLINE_OCR_ASSET_URLS.length >= 4);
  for (const url of OFFLINE_OCR_ASSET_URLS) {
    assert.ok(url.startsWith('/offline-ocr/'), `Expected local URL, got: ${url}`);
  }
});

test('cleanOfflineOcrText normalizes quotes, dashes, whitespace, and noise lines', () => {
  const raw = '  1.  “2x”  –  4 = 10  \r\n\r\n\r\n  | \n  2.  Find ‘area’  —  5 × 6  \n';
  assert.equal(cleanOfflineOcrText(raw), '1. "2x" - 4 = 10\n2. Find \'area\' - 5 × 6');
});
