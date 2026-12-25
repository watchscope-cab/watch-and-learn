/**
 * Zero-dependency offline DOCX text extractor.
 * Reads `word/document.xml` directly from the ZIP archive in the browser (or Node 18+)
 * using native DecompressionStream('deflate-raw'), with no server call required.
 */

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_FILE_SIGNATURE = 0x02014b50;
const LOCAL_FILE_SIGNATURE = 0x04034b50;

export function decodeXmlEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function stripXmlTags(fragment: string): string {
  return fragment.replace(/<[^>]+>/g, '');
}

/**
 * Converts common MS Word OMML math elements (<m:f>, <m:sSup>, <m:rad>)
 * into clean linear math text before stripping remaining XML tags.
 */
export function convertOmmlMathToText(xml: string): string {
  let out = xml;
  // Fractions: <m:f>...<m:num>A</m:num><m:den>B</m:den>...</m:f> -> (A)/(B)
  for (let i = 0; i < 4; i++) {
    const next = out.replace(
      /<m:f\b[^>]*>[\s\S]*?<m:num\b[^>]*>([\s\S]*?)<\/m:num>[\s\S]*?<m:den\b[^>]*>([\s\S]*?)<\/m:den>[\s\S]*?<\/m:f>/gi,
      (_m, num: string, den: string) => {
        const n = stripXmlTags(num).trim();
        const d = stripXmlTags(den).trim();
        return n && d ? `(${n})/(${d})` : `${n}${d}`;
      },
    );
    if (next === out) break;
    out = next;
  }
  // Superscripts: <m:sSup>...<m:e>x</m:e><m:sup>2</m:sup>...</m:sSup> -> x^2
  out = out.replace(
    /<m:sSup\b[^>]*>[\s\S]*?<m:e\b[^>]*>([\s\S]*?)<\/m:e>[\s\S]*?<m:sup\b[^>]*>([\s\S]*?)<\/m:sup>[\s\S]*?<\/m:sSup>/gi,
    (_m, base: string, exp: string) => {
      const b = stripXmlTags(base).trim();
      const e = stripXmlTags(exp).trim();
      return b && e ? `${b}^${e}` : `${b}${e}`;
    },
  );
  // Radicals: <m:rad>...<m:e>x</m:e>...</m:rad> -> √(x)
  out = out.replace(
    /<m:rad\b[^>]*>[\s\S]*?<m:e\b[^>]*>([\s\S]*?)<\/m:e>[\s\S]*?<\/m:rad>/gi,
    (_m, inner: string) => {
      const e = stripXmlTags(inner).trim();
      return e ? `√(${e})` : '';
    },
  );
  return out;
}

export function extractTextFromDocumentXml(xml: string): string {
  if (!xml || typeof xml !== 'string') return '';
  const withMath = convertOmmlMathToText(xml);
  const withBreaks = withMath
    .replace(/<w:tab\b[^>]*\/?>/gi, '\t')
    .replace(/<w:(?:br|cr)\b[^>]*\/?>/gi, '\n')
    .replace(/<\/w:p>/gi, '\n')
    .replace(/<\/w:tr>/gi, '\n')
    .replace(/<\/w:tc>/gi, '  ')
    .replace(/<[^>]+>/g, '');

  const decoded = decodeXmlEntities(withBreaks);
  return decoded
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Best-effort offline text extractor for legacy binary MS Word (.doc) files.
 * Extracts printable ASCII/UTF-16 math question lines without a server.
 */
export function extractLegacyDocTextFromBytes(bytes: Uint8Array): string {
  const asciiDecoder = new TextDecoder('latin1');
  const raw = asciiDecoder.decode(bytes);
  const matches = raw.match(/[A-Za-z0-9][A-Za-z0-9\s.,:;?!()[\]{}+=*/×÷−\-^%°'"√π/]{5,}/g) || [];
  const lines = matches
    .map((m) => m.replace(/\s+/g, ' ').trim())
    .filter(
      (line) =>
        line.length >= 4 &&
        !/^(?:Normal|Heading|Default Paragraph|Microsoft Word|WordDocument|SummaryInformation|Root Entry|Times New Roman|Calibri|Arial|Courier|Cambria|Theme|Font|Table|Document)/i.test(
          line,
        ) &&
        (/[=+\-×÷*/^√%]/.test(line) || /\d/.test(line) || /\b(?:find|solve|area|volume|triangle|circle|angle|line|ratio|percent|profit|speed|sum|equation)\b/i.test(line)),
    );
  const unique = Array.from(new Set(lines)).slice(0, 200);
  if (unique.length === 0) {
    throw new Error('Could not read this legacy .doc file offline. Please save it as .docx and try again.');
  }
  return unique.join('\n');
}

async function inflateRawBytes(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Offline DOCX decompression is not supported in this browser.');
  }
  const copy = new Uint8Array(compressed.byteLength);
  copy.set(compressed);
  const stream = new Blob([copy])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'));
  const buffer = await new Response(stream).arrayBuffer();
  return new Uint8Array(buffer);
}

function findEntryInZip(
  bytes: Uint8Array,
  targetPath: string,
): { method: number; data: Uint8Array } | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder('utf-8');

  // Search backwards for End of Central Directory (max comment size 65535 + 22)
  const minEocd = Math.max(0, bytes.byteLength - 65557);
  let eocdOffset = -1;
  for (let i = bytes.byteLength - 22; i >= minEocd; i--) {
    if (view.getUint32(i, true) === EOCD_SIGNATURE) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return null;

  const entryCount = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);

  for (let i = 0; i < entryCount; i++) {
    if (cdOffset + 46 > bytes.byteLength) return null;
    if (view.getUint32(cdOffset, true) !== CENTRAL_FILE_SIGNATURE) return null;

    const method = view.getUint16(cdOffset + 10, true);
    const compressedSize = view.getUint32(cdOffset + 20, true);
    const fileNameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localHeaderOffset = view.getUint32(cdOffset + 42, true);

    const nameStart = cdOffset + 46;
    const name = decoder.decode(bytes.subarray(nameStart, nameStart + fileNameLen));

    if (name === targetPath) {
      if (localHeaderOffset + 30 > bytes.byteLength) return null;
      if (view.getUint32(localHeaderOffset, true) !== LOCAL_FILE_SIGNATURE) return null;
      const localNameLen = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const dataEnd = dataStart + compressedSize;
      if (dataEnd > bytes.byteLength) return null;
      return { method, data: bytes.subarray(dataStart, dataEnd) };
    }

    cdOffset += 46 + fileNameLen + extraLen + commentLen;
  }

  return null;
}

export async function extractDocxTextFromBytes(bytes: Uint8Array): Promise<string> {
  const entry = findEntryInZip(bytes, 'word/document.xml');
  if (!entry) {
    throw new Error('Could not locate document content inside this .docx file.');
  }

  let xmlBytes: Uint8Array;
  if (entry.method === 0) {
    xmlBytes = entry.data;
  } else if (entry.method === 8) {
    xmlBytes = await inflateRawBytes(entry.data);
  } else {
    throw new Error(`Unsupported .docx compression method (${entry.method}).`);
  }

  const xml = new TextDecoder('utf-8').decode(xmlBytes);
  const text = extractTextFromDocumentXml(xml);
  if (!text) {
    throw new Error('No readable text found in this .docx file.');
  }
  return text;
}

export async function extractDocxTextOffline(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const lowerName = (file.name || '').toLowerCase();
  const isZip =
    bytes.byteLength >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b;
  if (lowerName.endsWith('.doc') || !isZip) {
    return extractLegacyDocTextFromBytes(bytes);
  }
  return extractDocxTextFromBytes(bytes);
}
