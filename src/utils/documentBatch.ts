export type DocumentKind = 'text' | 'docx' | 'pdf' | 'image' | 'unsupported';

export const MAX_UPLOAD_MB = 100;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;

export function isFileWithinUploadLimit(sizeBytes: number): boolean {
  return Number.isFinite(sizeBytes) && sizeBytes >= 0 && sizeBytes <= MAX_UPLOAD_BYTES;
}

export function classifyDocumentFile(fileName: string, mimeType = ''): DocumentKind {
  const lower = (fileName || '').toLowerCase();
  const mime = (mimeType || '').toLowerCase();

  if (
    lower.endsWith('.docx') ||
    lower.endsWith('.doc') ||
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mime === 'application/msword'
  ) {
    return 'docx';
  }

  if (lower.endsWith('.pdf') || mime === 'application/pdf') {
    return 'pdf';
  }

  if (
    /\.(txt|md|csv|tsv)$/i.test(lower) ||
    mime === 'text/plain' ||
    mime === 'text/markdown' ||
    mime === 'text/csv' ||
    mime === 'text/tab-separated-values'
  ) {
    return 'text';
  }

  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|heic)$/i.test(lower)) {
    return 'image';
  }

  return 'unsupported';
}

export function mergeExtractedTexts(
  entries: Array<{ fileName: string; text: string }>,
): string {
  const valid = entries
    .map((e) => ({ fileName: (e.fileName || 'Document').trim(), text: (e.text || '').trim() }))
    .filter((e) => e.text.length > 0);

  if (valid.length === 0) return '';
  if (valid.length === 1) return valid[0].text;

  return valid.map((e) => `--- ${e.fileName} ---\n${e.text}`).join('\n\n');
}

export function relabelBatchProblems<T extends { questionNumber?: string }>(
  groups: Array<{ fileName?: string; problems: T[] }>,
): T[] {
  const nonEmpty = groups.filter((g) => g.problems.length > 0);
  if (nonEmpty.length === 0) return [];
  if (nonEmpty.length === 1) {
    return nonEmpty[0].problems.map((p, idx) => ({
      ...p,
      questionNumber: (p.questionNumber || '').trim() || `Q${idx + 1}`,
    }));
  }

  const flattened: T[] = [];
  let runningIndex = 1;

  // Check if all docs have only 1 simple problem with default label
  const allSingle = nonEmpty.every((g) => g.problems.length === 1);
  if (allSingle) {
    for (const g of nonEmpty) {
      const p = g.problems[0];
      flattened.push({
        ...p,
        questionNumber: `Q${runningIndex++}`,
      });
    }
    return flattened;
  }

  nonEmpty.forEach((g, docIdx) => {
    const docPrefix = `D${docIdx + 1}`;
    g.problems.forEach((p, probIdx) => {
      const raw = (p.questionNumber || '').trim() || `Q${probIdx + 1}`;
      flattened.push({
        ...p,
        questionNumber: raw.startsWith('D') ? raw : `${docPrefix}·${raw}`,
      });
    });
  });

  return flattened;
}

export function formatDurationLabel(ms: number): string {
  const sec = ms / 1000;
  if (sec < 0.2) return 'instantly';
  return `in ${sec.toFixed(1)}s`;
}

/**
 * Runs async workers over items with bounded concurrency, preserving order and
 * settling every item individually so one slow or failing file never discards others.
 */
export async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  if (items.length === 0) return [];
  const results = new Array<PromiseSettledResult<R>>(items.length);
  const workerCount = Math.max(1, Math.min(limit, items.length));
  let cursor = 0;

  const runWorker = async () => {
    while (true) {
      const idx = cursor++;
      if (idx >= items.length) return;
      try {
        const value = await worker(items[idx], idx);
        results[idx] = { status: 'fulfilled', value };
      } catch (reason) {
        results[idx] = { status: 'rejected', reason };
      }
    }
  };

  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return results;
}
