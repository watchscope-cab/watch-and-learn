import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import {
  convertOmmlMathToText,
  decodeXmlEntities,
  extractDocxTextFromBytes,
  extractLegacyDocTextFromBytes,
  extractTextFromDocumentXml,
} from './offlineDocx';

function buildMinimalZip(filename: string, content: Uint8Array, deflate: boolean): Uint8Array {
  const nameBytes = new TextEncoder().encode(filename);
  const method = deflate ? 8 : 0;
  const payload = deflate ? new Uint8Array(deflateRawSync(content)) : content;

  const localHeader = new Uint8Array(30 + nameBytes.length);
  const lv = new DataView(localHeader.buffer);
  lv.setUint32(0, 0x04034b50, true);
  lv.setUint16(4, 20, true);
  lv.setUint16(8, method, true);
  lv.setUint32(18, payload.length, true);
  lv.setUint32(22, content.length, true);
  lv.setUint16(26, nameBytes.length, true);
  localHeader.set(nameBytes, 30);

  const cdHeader = new Uint8Array(46 + nameBytes.length);
  const cv = new DataView(cdHeader.buffer);
  cv.setUint32(0, 0x02014b50, true);
  cv.setUint16(4, 20, true);
  cv.setUint16(6, 20, true);
  cv.setUint16(10, method, true);
  cv.setUint32(20, payload.length, true);
  cv.setUint32(24, content.length, true);
  cv.setUint16(28, nameBytes.length, true);
  cv.setUint32(42, 0, true);
  cdHeader.set(nameBytes, 46);

  const cdOffset = localHeader.length + payload.length;
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, 1, true);
  ev.setUint16(10, 1, true);
  ev.setUint32(12, cdHeader.length, true);
  ev.setUint32(16, cdOffset, true);

  const out = new Uint8Array(cdOffset + cdHeader.length + eocd.length);
  out.set(localHeader, 0);
  out.set(payload, localHeader.length);
  out.set(cdHeader, cdOffset);
  out.set(eocd, cdOffset + cdHeader.length);
  return out;
}

test('decodeXmlEntities handles named and numeric entities', () => {
  assert.equal(decodeXmlEntities('2 &lt; 5 &amp; 3 &gt; 1 &#215; &#xF7;'), '2 < 5 & 3 > 1 × ÷');
});

test('convertOmmlMathToText converts Word fractions, superscripts, and radicals', () => {
  const omml =
    '<m:f><m:num><m:r><m:t>3</m:t></m:r></m:num><m:den><m:r><m:t>4</m:t></m:r></m:den></m:f>' +
    ' + <m:sSup><m:e><m:r><m:t>x</m:t></m:r></m:e><m:sup><m:r><m:t>2</m:t></m:r></m:sup></m:sSup>' +
    ' + <m:rad><m:e><m:r><m:t>16</m:t></m:r></m:e></m:rad>';
  assert.equal(convertOmmlMathToText(omml), '(3)/(4) + x^2 + √(16)');
});

test('extractTextFromDocumentXml preserves paragraphs, line breaks, and OMML math', () => {
  const xml =
    '<w:document><w:body><w:p><w:r><w:t>1. 2x + 4 = 10</w:t></w:r></w:p>' +
    '<w:p><m:f><m:num><m:r><m:t>1</m:t></m:r></m:num><m:den><m:r><m:t>2</m:t></m:r></m:den></m:f>' +
    '<w:r><w:t> + 1/4</w:t></w:r><w:br/><w:r><w:t>3. 5 &lt; 8</w:t></w:r></w:p></w:body></w:document>';
  assert.equal(extractTextFromDocumentXml(xml), '1. 2x + 4 = 10\n(1)/(2) + 1/4\n3. 5 < 8');
});

test('extractDocxTextFromBytes extracts stored and deflated word/document.xml', async () => {
  const xmlBytes = new TextEncoder().encode(
    '<w:document><w:body><w:p><w:r><w:t>Q1: 2x + 6 = 14</w:t></w:r></w:p><w:p><w:r><w:t>Q2: 25% of 80</w:t></w:r></w:p></w:body></w:document>',
  );
  const storedZip = buildMinimalZip('word/document.xml', xmlBytes, false);
  assert.equal(await extractDocxTextFromBytes(storedZip), 'Q1: 2x + 6 = 14\nQ2: 25% of 80');

  const deflatedZip = buildMinimalZip('word/document.xml', xmlBytes, true);
  assert.equal(await extractDocxTextFromBytes(deflatedZip), 'Q1: 2x + 6 = 14\nQ2: 25% of 80');
});

test('extractLegacyDocTextFromBytes extracts readable math lines from binary .doc buffer', () => {
  const sample = 'Normal\x00\x00Times New Roman\x00\x00\x00Solve: 3x + 5 = 20\x00\x00\x00Find area of circle radius 7 cm\x00\x00';
  const bytes = new TextEncoder().encode(sample);
  const text = extractLegacyDocTextFromBytes(bytes);
  assert.match(text, /Solve: 3x \+ 5 = 20/);
  assert.match(text, /Find area of circle radius 7 cm/);
  assert.doesNotMatch(text, /Times New Roman/);
});
