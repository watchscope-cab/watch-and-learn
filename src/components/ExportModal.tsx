import { useEffect, useState } from 'react';
import { X, Download, CheckCircle2, Loader2, AlertCircle, FileText } from 'lucide-react';
import type { MathSolution } from '../types/math';
import { getSolvedProblems } from '../utils/mathEngine';
import { downloadSolvedSheetPdf } from '../utils/pdfExporter';

interface ExportModalProps {
  open: boolean;
  problems: MathSolution[];
  unsolvedIndices?: ReadonlySet<number>;
  onClose: () => void;
  onRevealAllBeforeExport: () => void;
}

export function ExportModal({
  open,
  problems,
  unsolvedIndices,
  onClose,
  onRevealAllBeforeExport,
}: ExportModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setFeedback(null);
      setErrorMsg(null);
      setDownloading(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !downloading) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, downloading, onClose]);

  if (!open) return null;

  const solvedProblems = getSolvedProblems(problems, unsolvedIndices);
  const excludedCount = Math.max(0, problems.length - solvedProblems.length);
  const hasSolution = solvedProblems.length > 0;

  const handleDownloadPdf = async () => {
    if (!hasSolution || downloading) return;
    setDownloading(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      onRevealAllBeforeExport();
      const fileName = await downloadSolvedSheetPdf(solvedProblems);
      setFeedback(
        `Downloaded ${fileName} with ${solvedProblems.length} solved ${solvedProblems.length === 1 ? 'question' : 'questions'}.`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not create the PDF file right now. Please try again.',
      );
    } finally {
      setDownloading(false);
    }
  };

  const summaryLabel =
    excludedCount > 0
      ? `Ready: ${solvedProblems.length} solved ${solvedProblems.length === 1 ? 'question' : 'questions'} (${excludedCount} unsolved skipped)`
      : solvedProblems.length === 1
        ? `Ready: 1 solved question (${solvedProblems[0].questionNumber || 'Q1'})`
        : `Ready: all ${solvedProblems.length} solved questions`;

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !downloading) onClose();
      }}
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-[#185abd]/10 text-[#185abd] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="export-modal-title" className="font-display text-lg font-bold text-slate-900">
                Export Sheet (PDF)
              </h2>
              {hasSolution && (
                <p
                  data-testid="export-summary-label"
                  className="text-xs text-slate-500 mt-0.5 tabular-nums"
                >
                  {summaryLabel}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={downloading}
            aria-label="Close export dialog"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center shrink-0 disabled:opacity-40"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {!hasSolution ? (
          <p data-testid="export-empty-message" className="text-sm text-slate-600">
            {problems.length > 0
              ? 'No solved questions yet. Click Solve All Qs first to download your PDF sheet.'
              : 'Solve a math problem or load a topic on the whiteboard before downloading a PDF.'}
          </p>
        ) : (
          <div className="space-y-3">
            <button
              type="button"
              data-testid="export-download-pdf-btn"
              disabled={downloading}
              onClick={() => void handleDownloadPdf()}
              className="w-full px-4 py-3.5 rounded-xl bg-[#185abd] hover:bg-[#144a9e] disabled:opacity-65 text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors shadow-sm"
            >
              {downloading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  <span>Creating PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Download PDF</span>
                </>
              )}
            </button>
            <p className="text-xs text-slate-500 text-center">
              Downloads a clean A4 PDF file with textbook-style math and all solved questions only.
            </p>
          </div>
        )}

        {feedback && (
          <div
            data-testid="export-pdf-success"
            className="flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>
    </div>
  );
}
