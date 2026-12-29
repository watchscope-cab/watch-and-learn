import type { ExtractedReaderBook } from '../types/bookReader';
import { buildReaderWordHtml, formatReaderBookAsText } from './bookReaderHelpers';

function safeFileSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || 'extracted_book'
  );
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Downloads extracted textbook content in the clean Section 9 structured text format.
 */
export function downloadExtractedBookText(book: ExtractedReaderBook): void {
  const text = formatReaderBookAsText(book);
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, `${safeFileSlug(book.bookName)}_extracted.txt`);
}

/**
 * Exports extracted textbook content to a Microsoft Word–compatible .doc file
 * with structured tables, chapter headings, math symbols, and Urdu RTL support.
 */
export function exportExtractedBookToWord(book: ExtractedReaderBook): void {
  const html = buildReaderWordHtml(book);
  const blob = new Blob(['\ufeff', html], {
    type: 'application/msword;charset=utf-8',
  });
  triggerBlobDownload(blob, `${safeFileSlug(book.bookName)}_extracted.doc`);
}

/**
 * Exports extracted textbook content to a clean multi-page PDF document using jsPDF.
 */
export async function exportExtractedBookToPdf(book: ExtractedReaderBook): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const writeWrapped = (
    text: string,
    fontSize: number,
    style: 'normal' | 'bold' | 'italic' = 'normal',
    color: [number, number, number] = [15, 23, 42],
    indent = 0,
    lineHeight = 1.38,
  ) => {
    doc.setFont('helvetica', style);
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, maxWidth - indent) as string[];
    const step = fontSize * lineHeight;
    for (const line of lines) {
      ensureSpace(step + 2);
      doc.text(line, margin + indent, y);
      y += step;
    }
  };

  // Header Banner
  doc.setFillColor(24, 90, 189);
  doc.rect(0, 0, pageWidth, 68, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(255, 255, 255);
  doc.text('BOOK INFORMATION', margin, 32);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(
    `Class ${book.classLevel}  |  ${book.subject}  |  ${book.bookName}  |  ${book.chapters.length} Chapter${book.chapters.length === 1 ? '' : 's'}`,
    margin,
    52,
  );
  y = 92;

  for (const ch of book.chapters) {
    ensureSpace(36);
    doc.setDrawColor(24, 90, 189);
    doc.setLineWidth(1.4);
    doc.line(margin, y + 18, pageWidth - margin, y + 18);
    writeWrapped(`CHAPTER ${ch.chapterNumber}: ${ch.title}`, 13.5, 'bold', [15, 71, 153], 0, 1.3);
    y += 10;

    if (ch.examples.length > 0) {
      writeWrapped('Solved Examples:', 11.5, 'bold', [30, 41, 59], 0, 1.35);
      y += 2;
      for (const eg of ch.examples) {
        const ref = eg.pageRef ? ` (p. ${eg.pageRef})` : '';
        writeWrapped(`${eg.label}${ref}: ${eg.statement}`, 10, 'normal', [15, 23, 42], 10);
        if (eg.solution) {
          writeWrapped(`Solution: ${eg.solution}`, 9.5, 'italic', [51, 65, 85], 18);
        }
        if (eg.answer) {
          writeWrapped(`Answer: ${eg.answer}`, 9.5, 'bold', [16, 124, 65], 18);
        }
        if (eg.diagramNote) {
          writeWrapped(`[Diagram: ${eg.diagramNote}]`, 9, 'italic', [100, 116, 139], 18);
        }
        y += 5;
      }
      y += 4;
    }

    if (ch.exercises.length > 0) {
      writeWrapped('Exercises:', 11.5, 'bold', [30, 41, 59], 0, 1.35);
      y += 2;
      for (const ex of ch.exercises) {
        const exRef = ex.pageRef ? ` (p. ${ex.pageRef})` : '';
        writeWrapped(`${ex.title}${exRef}`, 11, 'bold', [24, 90, 189], 6, 1.35);
        for (const q of ex.questions) {
          const qRef = q.pageRef ? ` (p. ${q.pageRef})` : '';
          writeWrapped(`${q.number}${qRef}: ${q.statement}`, 10, 'bold', [15, 23, 42], 14);
          if (q.options && q.options.length > 0) {
            for (const opt of q.options) {
              writeWrapped(opt, 9.5, 'normal', [51, 65, 85], 26);
            }
          }
          for (const part of q.parts) {
            writeWrapped(`${part.label} ${part.text}`, 9.5, 'normal', [30, 41, 59], 26);
          }
          if (q.diagramNote) {
            writeWrapped(`[Diagram: ${q.diagramNote}]`, 9, 'italic', [100, 116, 139], 26);
          }
          if (q.answer) {
            writeWrapped(`Answer: ${q.answer}`, 9.5, 'bold', [16, 124, 65], 26);
          }
          y += 4;
        }
        y += 6;
      }
    }
    y += 10;
  }

  doc.save(`${safeFileSlug(book.bookName)}_extracted.pdf`);
}
