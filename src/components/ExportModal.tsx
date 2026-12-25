import { useEffect, useState } from 'react';
import { X, Printer, FileText, Copy, CheckCircle2, ListChecks } from 'lucide-react';
import type { MathSolution } from '../types/math';
import {
  buildWordDocumentHtml,
  formatAnswerKeyList,
  formatSolutionPlainText,
} from '../utils/mathEngine';

interface ExportModalProps {
  open: boolean;
  problems: MathSolution[];
  onClose: () => void;
  onRevealAllBeforeExport: () => void;
}

export function ExportModal({
  open,
  problems,
  onClose,
  onRevealAllBeforeExport,
}: ExportModalProps) {
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setFeedback(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const hasSolution = problems.length > 0;

  const handlePrintPdf = () => {
    if (!hasSolution) return;
    onRevealAllBeforeExport();
    onClose();
    setTimeout(() => {
      window.print();
    }, 80);
  };

  const handleDownloadWord = () => {
    if (!hasSolution) return;
    onRevealAllBeforeExport();
    const html = buildWordDocumentHtml(problems);
    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = (problems[0].question || 'math_solution')
      .replace(/[^a-z0-9]+/gi, '_')
      .slice(0, 36);
    link.href = url;
    link.download = `${safeName}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setFeedback('MS Word (.doc) file downloaded.');
  };

  const handleCopyText = async () => {
    if (!hasSolution) return;
    onRevealAllBeforeExport();
    const text = formatSolutionPlainText(problems);
    try {
      await navigator.clipboard.writeText(text);
      setFeedback('Copied vertical solution text to clipboard.');
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setFeedback('Copied vertical solution text to clipboard.');
    }
  };

  const handleCopyAnswerKey = async () => {
    if (!hasSolution) return;
    const text = formatAnswerKeyList(problems);
    try {
      await navigator.clipboard.writeText(text);
      setFeedback('Copied Answer Key (Q1, Q2...) to clipboard.');
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setFeedback('Copied Answer Key (Q1, Q2...) to clipboard.');
    }
  };

  const handleDownloadText = () => {
    if (!hasSolution) return;
    onRevealAllBeforeExport();
    const text = formatSolutionPlainText(problems);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = (problems[0].question || 'math_solution')
      .replace(/[^a-z0-9]+/gi, '_')
      .slice(0, 36);
    link.href = url;
    link.download = `${safeName}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setFeedback('Plain text (.txt) worksheet downloaded.');
  };

  const summaryLabel =
    problems.length === 1
      ? `Exporting ${problems[0].questionNumber || '1 question'}`
      : `Exporting all ${problems.length} questions (${problems[0].questionNumber || 'Q1'} – ${problems[problems.length - 1].questionNumber || `Q${problems.length}`})`;

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 id="export-modal-title" className="font-display text-lg font-bold text-slate-900">
              Export Whiteboard Solution
            </h2>
            {hasSolution && (
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">{summaryLabel}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {!hasSolution ? (
          <p className="text-sm text-slate-600">
            Load a worked example or solve a math problem on the whiteboard first before exporting.
          </p>
        ) : (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="w-full px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center gap-3 transition-colors"
            >
              <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
              <div className="text-left">
                <div>Print / Save as PDF</div>
                <div className="text-xs font-normal text-slate-300">
                  Clean white worksheet layout including every question
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={handleDownloadWord}
              className="w-full px-4 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold flex items-center gap-3 transition-colors"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <div className="text-left">
                <div>Download MS Word (.doc)</div>
                <div className="text-xs font-normal text-blue-100">
                  Formatted vertical steps ready for Microsoft Word
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={handleDownloadText}
              className="w-full px-4 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 text-sm font-semibold flex items-center gap-3 transition-colors"
            >
              <FileText className="w-4 h-4 shrink-0 text-slate-600" aria-hidden="true" />
              <div className="text-left">
                <div>Download Plain Text (.txt)</div>
                <div className="text-xs font-normal text-slate-500">
                  Lightweight study sheet that opens on any device
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyText()}
              className="w-full px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 text-sm font-semibold flex items-center gap-3 transition-colors"
            >
              <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <div className="text-left">
                <div>Copy Vertical Text</div>
                <div className="text-xs font-normal text-slate-600">
                  Paste directly into documents, notes, or chat
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyAnswerKey()}
              className="w-full px-4 py-3 rounded-xl bg-white hover:bg-emerald-50 text-slate-900 border border-slate-300 text-sm font-semibold flex items-center gap-3 transition-colors"
            >
              <ListChecks className="w-4 h-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <div className="text-left">
                <div>Copy Answer Key (Q1, Q2...)</div>
                <div className="text-xs font-normal text-slate-500">
                  Compact numbered list of questions and final answers
                </div>
              </div>
            </button>
          </div>
        )}

        {feedback && (
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}
      </div>
    </div>
  );
}
