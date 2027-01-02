import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  ExternalLink,
  FileDown,
  FileText,
  FolderOpen,
  Loader2,
  Lock,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { ExtractedReaderBook } from '../types/bookReader';
import type { MathSolution } from '../types/math';
import {
  expandExtractedBookToBoardSolutions,
  getReaderBookStats,
} from '../utils/bookReaderHelpers';
import {
  downloadExtractedBookText,
  exportExtractedBookToPdf,
  exportExtractedBookToWord,
} from '../utils/bookReaderExport';
import { formatBookStyleWriting } from '../utils/bookStyleFormat';
import { BookStyleDialog } from './BookStyleDialog';
import { MathText } from './MathText';

interface MyDocumentsModalProps {
  open: boolean;
  books: ExtractedReaderBook[];
  ownerLabel?: string | null;
  isSyncing?: boolean;
  onClose: () => void;
  onOpenReaderTab: () => void;
  onOpenBookInReader?: (bookId: string) => void;
  onUpdateBook: (updated: ExtractedReaderBook) => void;
  onDeleteBook: (bookId: string) => void;
  onDeleteAllBooks?: () => void;
  onOpenOnBoard: (
    solutions: MathSolution[],
    sourceLabel: string,
    showList?: boolean,
    initialIndex?: number,
  ) => void;
}

function formatSavedDate(iso: string): string {
  if (!iso) return '';
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso.slice(0, 10);
    return dt.toLocaleDateString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export function MyDocumentsModal({
  open,
  books,
  ownerLabel,
  isSyncing = false,
  onClose,
  onOpenReaderTab,
  onOpenBookInReader,
  onUpdateBook,
  onDeleteBook,
  onDeleteAllBooks,
  onOpenOnBoard,
}: MyDocumentsModalProps) {
  const [search, setSearch] = useState('');
  const [bookStyleTargetId, setBookStyleTargetId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [exportingPdfId, setExportingPdfId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setPendingDeleteId(null);
      setConfirmDeleteAll(false);
      setBookStyleTargetId(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !bookStyleTargetId) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, bookStyleTargetId, onClose]);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return books;
    return books.filter((b) => {
      const hay = `${b.bookName} ${b.subject} Class ${b.classLevel} ${b.curriculum} ${(b.sourceFiles || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [books, search]);

  const activeBookStyleDoc = useMemo(
    () => books.find((b) => b.id === bookStyleTargetId) || null,
    [books, bookStyleTargetId],
  );

  if (!open) return null;

  return (
    <>
      <div
        className="no-print fixed inset-0 z-[135] bg-slate-900/55 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-labelledby="my-documents-title"
        data-testid="my-documents-modal"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="bg-[#fdfbf7] w-full max-w-4xl max-h-[88vh] rounded-md border border-[#d6cfc0] shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 sm:px-5 py-3 bg-[#185abd] text-white shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-sm bg-white/15 inline-flex items-center justify-center shrink-0">
                <FolderOpen className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 id="my-documents-title" className="text-sm font-bold flex items-center gap-2 truncate">
                  <span>My Documents</span>
                  <span className="text-[11px] font-semibold bg-white/20 px-1.5 py-0.5 rounded-sm">
                    {books.length}
                  </span>
                </h2>
                <p className="text-[11px] text-white/85 flex items-center gap-1 truncate">
                  <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>
                    Saved privately to your account{ownerLabel ? ` (${ownerLabel})` : ''}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isSyncing && (
                <span className="text-[11px] text-white/85 inline-flex items-center gap-1 mr-1">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span className="hidden sm:inline">Syncing…</span>
                </span>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close My Documents"
                data-testid="my-documents-close-btn"
                className="w-8 h-8 rounded-sm hover:bg-white/15 inline-flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Search & Actions Bar */}
          <div className="px-4 sm:px-5 py-2.5 bg-[#f7f3ea] border-b border-[#e3dccd] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search my documents…"
                aria-label="Search my documents"
                data-testid="my-documents-search"
                className="w-full h-8 pl-8 pr-3 rounded-sm border border-[#d6cfc0] bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#185abd]/25 focus:border-[#185abd]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {books.length > 0 &&
                onDeleteAllBooks &&
                (confirmDeleteAll ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-red-700 font-semibold">
                      Delete all {books.length}?
                    </span>
                    <button
                      type="button"
                      data-testid="my-documents-confirm-delete-all-btn"
                      onClick={() => {
                        onDeleteAllBooks();
                        setConfirmDeleteAll(false);
                        setPendingDeleteId(null);
                      }}
                      className="px-2.5 py-1.5 rounded-sm bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold"
                    >
                      Yes, Delete All
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAll(false)}
                      className="px-2 py-1.5 rounded-sm border border-slate-300 bg-white text-[11px] font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid="my-documents-delete-all-btn"
                    onClick={() => setConfirmDeleteAll(true)}
                    className="px-2.5 py-1.5 rounded-sm border border-red-200 bg-white hover:bg-red-50 text-red-700 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete All</span>
                  </button>
                ))}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenReaderTab();
                }}
                data-testid="my-documents-new-btn"
                className="px-3 py-1.5 rounded-sm bg-[#185abd] hover:bg-[#104799] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Extract New Book / File</span>
              </button>
            </div>
          </div>

          {/* Document Cards */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3">
            {filteredBooks.length === 0 ? (
              <div className="rounded-md border border-dashed border-[#d6cfc0] bg-white px-6 py-10 text-center space-y-3">
                <span className="w-11 h-11 rounded-full bg-[#f7f3ea] text-[#185abd] inline-flex items-center justify-center mx-auto">
                  <FolderOpen className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="space-y-1">
                  <p className="font-serif text-base font-bold text-slate-900">
                    {books.length === 0 ? 'No saved documents yet' : 'No matching documents found'}
                  </p>
                  <p className="text-xs text-slate-600 max-w-md mx-auto">
                    {books.length === 0
                      ? 'Every PDF, Word file, or photo you extract in Book Reader is formatted in textbook style and saved privately to your account ID here.'
                      : 'Try searching by title, subject, or class number.'}
                  </p>
                </div>
                {books.length === 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenReaderTab();
                    }}
                    className="px-3.5 py-2 rounded-sm bg-[#185abd] hover:bg-[#104799] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Open Book Reader</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {filteredBooks.map((doc) => {
                  const st = getReaderBookStats(doc);
                  const firstCh = doc.chapters[0];
                  const isConfirming = pendingDeleteId === doc.id;
                  const isPdfBusy = exportingPdfId === doc.id;

                  return (
                    <article
                      key={doc.id}
                      data-testid={`my-doc-card-${doc.id}`}
                      className="rounded-md border border-[#d6cfc0] bg-white p-4 shadow-xs space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <h3 className="font-serif text-base font-bold text-slate-900 leading-snug">
                            <MathText text={formatBookStyleWriting(doc.bookName)} />
                          </h3>
                          <p className="text-[11px] font-sans text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            {doc.classLevel >= 1 && <span>Class {doc.classLevel}</span>}
                            {doc.subject && <span>{formatBookStyleWriting(doc.subject)}</span>}
                            <span>{st.totalChapters} ch</span>
                            <span>{st.totalExamples} examples</span>
                            <span>{st.totalQuestions} questions</span>
                            {doc.extractedAt && (
                              <span className="text-slate-400">Saved {formatSavedDate(doc.extractedAt)}</span>
                            )}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            data-testid={`my-doc-use-board-${doc.id}`}
                            onClick={() => {
                              const items = expandExtractedBookToBoardSolutions(doc);
                              if (items.length === 0) return;
                              onClose();
                              onOpenOnBoard(items, doc.bookName, items.length > 1, 0);
                            }}
                            disabled={st.totalQuestions === 0 && st.totalExamples === 0}
                            className="px-2.5 py-1.5 rounded-sm bg-[#14532d] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors disabled:opacity-40"
                          >
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Use on Board</span>
                          </button>
                          <button
                            type="button"
                            data-testid={`my-doc-bookstyle-${doc.id}`}
                            onClick={() => setBookStyleTargetId(doc.id)}
                            className="px-2.5 py-1.5 rounded-sm bg-[#185abd] hover:bg-[#104799] text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                          >
                            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Book Style</span>
                          </button>
                          <button
                            type="button"
                            data-testid={`my-doc-open-reader-${doc.id}`}
                            onClick={() => {
                              onClose();
                              if (onOpenBookInReader) {
                                onOpenBookInReader(doc.id);
                              } else {
                                onOpenReaderTab();
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-sm border border-[#d6cfc0] bg-[#fdfbf7] hover:bg-[#f7f3ea] text-slate-800 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                          >
                            <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Reader</span>
                          </button>
                        </div>
                      </div>

                      {firstCh && (
                        <div className="rounded-sm border border-[#e3dccd] bg-[#fdfbf7] px-3 py-2 font-serif text-xs text-slate-700 leading-relaxed">
                          <span className="font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-[#0f4799] mr-2">
                            Chapter {formatBookStyleWriting(firstCh.chapterNumber || '1')}
                          </span>
                          <MathText text={formatBookStyleWriting(firstCh.title)} />
                          {firstCh.examples[0]?.statement && (
                            <p className="mt-1 text-slate-600 line-clamp-2">
                              <strong className="font-sans text-[10px] uppercase tracking-wide text-slate-500 mr-1">
                                Example:
                              </strong>
                              <MathText text={formatBookStyleWriting(firstCh.examples[0].statement)} />
                            </p>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isPdfBusy}
                            onClick={async () => {
                              setExportingPdfId(doc.id);
                              try {
                                await exportExtractedBookToPdf(doc);
                              } finally {
                                setExportingPdfId(null);
                              }
                            }}
                            className="px-2 py-1 rounded-sm border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            {isPdfBusy ? (
                              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                            ) : (
                              <FileDown className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => exportExtractedBookToWord(doc)}
                            className="px-2 py-1 rounded-sm border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1"
                          >
                            <FileText className="w-3 h-3" aria-hidden="true" />
                            <span>Word</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadExtractedBookText(doc)}
                            className="px-2 py-1 rounded-sm border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" aria-hidden="true" />
                            <span>Text</span>
                          </button>
                        </div>

                        {isConfirming ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-red-700 font-medium">Delete permanently?</span>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteBook(doc.id);
                                setPendingDeleteId(null);
                              }}
                              className="px-2 py-1 rounded-sm bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold"
                            >
                              Yes, Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="px-2 py-1 rounded-sm border border-slate-200 bg-white text-[11px] font-semibold text-slate-600"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            data-testid={`my-doc-delete-${doc.id}`}
                            onClick={() => setPendingDeleteId(doc.id)}
                            className="px-2 py-1 rounded-sm border border-red-200 bg-white hover:bg-red-50 text-[11px] font-semibold text-red-700 inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <BookStyleDialog
        open={Boolean(activeBookStyleDoc)}
        book={activeBookStyleDoc}
        onClose={() => setBookStyleTargetId(null)}
        onUpdateBook={onUpdateBook}
        onOpenOnBoard={(solutions, sourceLabel, showList, initialIndex) => {
          setBookStyleTargetId(null);
          onClose();
          onOpenOnBoard(solutions, sourceLabel, showList, initialIndex);
        }}
      />
    </>
  );
}
