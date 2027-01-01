import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileDown,
  FileText,
  Loader2,
  MessageCircle,
  Settings,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { ExtractedReaderBook } from '../types/bookReader';
import {
  downloadExtractedBookText,
  exportExtractedBookToPdf,
  exportExtractedBookToWord,
} from '../utils/bookReaderExport';
import {
  buildDefaultWhatsAppMessage,
  buildOwnerDocShareMessage,
  buildWhatsAppShareUrl,
  DEFAULT_SHARED_APP_URL,
  WHATSAPP_MESSAGE_MAX_LENGTH,
  WHATSAPP_URL_MAX_LENGTH,
} from '../utils/whatsappShare';

interface OwnerShareDocsModalProps {
  open: boolean;
  ownerEmail?: string | null;
  books: ExtractedReaderBook[];
  onClose: () => void;
  onCustomizeWhatsApp?: () => void;
}

function countBookQuestions(book: ExtractedReaderBook): number {
  let total = 0;
  for (const ch of book.chapters || []) {
    for (const ex of ch.exercises || []) {
      for (const q of ex.questions || []) {
        total += q.parts && q.parts.length > 0 ? q.parts.length : 1;
      }
    }
  }
  return total;
}

export function OwnerShareDocsModal({
  open,
  ownerEmail,
  books,
  onClose,
  onCustomizeWhatsApp,
}: OwnerShareDocsModalProps) {
  const [selectedDocId, setSelectedDocId] = useState<string>('__app__');
  const [shareUrl, setShareUrl] = useState<string>(DEFAULT_SHARED_APP_URL);
  const [message, setMessage] = useState<string>(() =>
    buildDefaultWhatsAppMessage(DEFAULT_SHARED_APP_URL),
  );
  const [copied, setCopied] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success'; text: string } | null>(
    null,
  );

  const selectedBook = useMemo(
    () => (selectedDocId === '__app__' ? null : books.find((b) => b.id === selectedDocId) || null),
    [books, selectedDocId],
  );

  useEffect(() => {
    if (!open) return;
    setFeedback(null);
    setCopied(false);
    const defaultUrl =
      shareUrl.trim() && /^https?:\/\//i.test(shareUrl.trim())
        ? shareUrl.trim()
        : DEFAULT_SHARED_APP_URL;
    if (selectedBook) {
      setMessage(
        buildOwnerDocShareMessage({
          bookName: selectedBook.bookName,
          subject: selectedBook.subject,
          classLevel: selectedBook.classLevel,
          chapterCount: selectedBook.chapters?.length || 0,
          questionCount: countBookQuestions(selectedBook),
          appUrl: defaultUrl,
        }),
      );
    } else {
      setMessage(buildDefaultWhatsAppMessage(defaultUrl));
    }
  }, [open, selectedBook, shareUrl]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const trimmedUrl = shareUrl.trim();
  const urlValid = /^https?:\/\/.+/i.test(trimmedUrl);
  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const waUrl = buildWhatsAppShareUrl(message);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(message);
      } else {
        const ta = document.createElement('textarea');
        ta.value = message;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopied(true);
      setFeedback({ kind: 'success', text: 'Share message and link copied.' });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback({ kind: 'error', text: 'Could not copy automatically. Please select and copy the text.' });
    }
  };

  const handleDeviceShare = async () => {
    if (!canNativeShare) {
      await handleCopy();
      return;
    }
    try {
      await navigator.share({
        title: selectedBook ? `Digi-MBS — ${selectedBook.bookName}` : 'Digi-MBS Documents',
        text: message,
        ...(urlValid ? { url: trimmedUrl } : {}),
      });
      setFeedback({ kind: 'success', text: 'Shared successfully.' });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setFeedback({ kind: 'error', text: 'Device share was unavailable. Use Copy or WhatsApp instead.' });
    }
  };

  const handleExportPdf = async () => {
    if (!selectedBook) return;
    setExportingPdf(true);
    setFeedback(null);
    try {
      await exportExtractedBookToPdf(selectedBook);
      setFeedback({ kind: 'success', text: `Downloaded PDF for "${selectedBook.bookName}".` });
    } catch {
      setFeedback({ kind: 'error', text: 'Could not create PDF right now.' });
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="owner-share-docs-title"
        data-testid="owner-share-docs-modal"
        className="w-full max-w-lg rounded-md bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="bg-[#185abd] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded bg-white/15 border border-white/25 inline-flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="owner-share-docs-title" className="text-sm font-bold leading-tight truncate">
                Share Digi-MBS Documents
              </h2>
              <p className="text-[11px] text-blue-100 truncate flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Owner only{ownerEmail ? ` · ${ownerEmail}` : ''}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Share Digi-MBS Documents dialog"
            className="p-1.5 rounded hover:bg-white/15 text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 overflow-y-auto">
          <div>
            <label
              htmlFor="owner-share-doc-select"
              className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1"
            >
              Choose what to share
            </label>
            <select
              id="owner-share-doc-select"
              data-testid="owner-share-doc-select"
              value={selectedDocId}
              onChange={(e) => {
                setSelectedDocId(e.target.value);
                setFeedback(null);
              }}
              className="w-full h-9 px-2.5 rounded border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#185abd]/40 focus:border-[#185abd]"
            >
              <option value="__app__">Digi-MBS App Link &amp; Overview</option>
              {books.map((book) => (
                <option key={book.id} value={book.id}>
                  {book.bookName}
                  {book.classLevel ? ` (Class ${book.classLevel})` : ''}
                </option>
              ))}
            </select>
            {books.length === 0 && (
              <p className="mt-1 text-[11px] text-slate-500">
                Save a document in My Documents to download and share it as PDF, Word, or text.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="owner-share-url-input"
              className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1"
            >
              Digi-MBS Share Link
            </label>
            <input
              id="owner-share-url-input"
              type="url"
              maxLength={WHATSAPP_URL_MAX_LENGTH}
              value={shareUrl}
              onChange={(e) => setShareUrl(e.target.value)}
              placeholder={DEFAULT_SHARED_APP_URL}
              className="w-full h-9 px-2.5 rounded border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#185abd]/40 focus:border-[#185abd]"
            />
          </div>

          <div>
            <label
              htmlFor="owner-share-message-input"
              className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1"
            >
              Message to send
            </label>
            <textarea
              id="owner-share-message-input"
              rows={5}
              maxLength={WHATSAPP_MESSAGE_MAX_LENGTH}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-2.5 rounded border border-slate-300 bg-slate-50 text-xs text-slate-800 leading-relaxed focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#185abd]/40 focus:border-[#185abd]"
            />
          </div>

          {selectedBook && (
            <div className="rounded border border-blue-200 bg-blue-50/70 p-2.5 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0f4799]">
                <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Download file to attach for people</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    exportExtractedBookToWord(selectedBook);
                    setFeedback({ kind: 'success', text: `Downloaded Word file for "${selectedBook.bookName}".` });
                  }}
                  className="h-8 px-2.5 rounded border border-blue-300 bg-white hover:bg-blue-50 text-[#185abd] text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                >
                  <Download className="w-3 h-3" aria-hidden="true" />
                  <span>Word (.doc)</span>
                </button>
                <button
                  type="button"
                  disabled={exportingPdf}
                  onClick={() => void handleExportPdf()}
                  className="h-8 px-2.5 rounded border border-emerald-300 bg-white hover:bg-emerald-50 text-[#14532d] text-[11px] font-bold inline-flex items-center gap-1 transition-colors disabled:opacity-50"
                >
                  {exportingPdf ? (
                    <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileDown className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadExtractedBookText(selectedBook);
                    setFeedback({ kind: 'success', text: `Downloaded text file for "${selectedBook.bookName}".` });
                  }}
                  className="h-8 px-2.5 rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                >
                  <FileText className="w-3 h-3" aria-hidden="true" />
                  <span>Text (.txt)</span>
                </button>
              </div>
            </div>
          )}

          {feedback && (
            <p
              role="status"
              className={`text-xs font-medium px-2.5 py-1.5 rounded border ${
                feedback.kind === 'error'
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}
            >
              {feedback.text}
            </p>
          )}

          <p className="text-[10.5px] text-slate-500 leading-snug">
            Only your own saved Digi-MBS Documents appear here. Other users&apos; accounts and
            documents stay completely private.
          </p>
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2 shrink-0">
          {onCustomizeWhatsApp && (
            <button
              type="button"
              data-testid="owner-share-whatsapp-settings-btn"
              onClick={onCustomizeWhatsApp}
              className="mr-auto h-9 px-2.5 rounded text-[#128c7e] hover:bg-emerald-50 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
            >
              <Settings className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>WhatsApp Settings</span>
            </button>
          )}
          <button
            type="button"
            data-testid="owner-share-copy-btn"
            onClick={() => void handleCopy()}
            className="h-9 px-3 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Copy Message'}</span>
          </button>

          {canNativeShare && (
            <button
              type="button"
              data-testid="owner-share-device-btn"
              onClick={() => void handleDeviceShare()}
              className="h-9 px-3 rounded bg-[#185abd] hover:bg-[#104799] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Share</span>
            </button>
          )}

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="owner-share-whatsapp-link"
            className="h-9 px-3 rounded bg-[#25d366] hover:bg-[#1ebe5a] text-slate-950 border border-emerald-400/70 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
