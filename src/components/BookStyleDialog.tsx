import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  Loader2,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import type { BookQuestionType, ExtractedReaderBook } from '../types/bookReader';
import type { MathSolution, SolutionStep } from '../types/math';
import StepNoteBilingual from './StepNoteBilingual';
import {
  applySolvedStepsToBook,
  containsUrduText,
  expandReaderQuestionToBoardSolutions,
  formatReaderBookAsText,
  readerExampleToBoardSolution,
} from '../utils/bookReaderHelpers';
import {
  downloadExtractedBookText,
  exportExtractedBookToPdf,
  exportExtractedBookToWord,
} from '../utils/bookReaderExport';
import {
  buildSingleReaderSolveTarget,
  collectUnsolvedReaderTargets,
  makeReaderItemKey,
  solveReaderTargets,
} from '../utils/bookReaderSolve';
import { formatBookStyleWriting } from '../utils/bookStyleFormat';
import {
  formatStepForSpeech,
  mathTextToSpeech,
  mathTextToSpeechUr,
  type NarrationSegment,
} from '../utils/mathSpeech';
import { useSpeechNarration } from '../hooks/useSpeechNarration';
import { VoiceLangToggle } from './VoiceLangToggle';
import { ChapterExerciseDropdown } from './ChapterExerciseDropdown';
import { MathText } from './MathText';

interface BookStyleDialogProps {
  open: boolean;
  book: ExtractedReaderBook | null;
  onClose: () => void;
  onUpdateBook?: (updated: ExtractedReaderBook) => void;
  onOpenOnBoard?: (
    solutions: MathSolution[],
    sourceLabel: string,
    showList?: boolean,
    initialIndex?: number,
  ) => void;
}

function formatTypeTag(type: BookQuestionType): string | null {
  switch (type) {
    case 'mcq':
      return 'Multiple Choice';
    case 'fill_blank':
      return 'Fill in the Blanks';
    case 'true_false':
      return 'True / False';
    case 'short':
      return 'Short Question';
    case 'long':
      return 'Long Question';
    case 'word_problem':
      return 'Word Problem';
    case 'numerical':
      return 'Numerical Problem';
    case 'practical':
      return 'Practical Exercise';
    default:
      return null;
  }
}

interface StepByStepBoxProps {
  steps: SolutionStep[];
  answer?: string;
  revealedCount: number;
  onChangeRevealed: (next: number) => void;
  testIdPrefix?: string;
  isSpeakingThis?: boolean;
  onToggleSpeak?: () => void;
}

function StepByStepBox({
  steps,
  answer,
  revealedCount,
  onChangeRevealed,
  testIdPrefix,
  isSpeakingThis = false,
  onToggleSpeak,
}: StepByStepBoxProps) {
  const total = steps.length;
  const clamped = Math.min(Math.max(0, revealedCount), total);
  const visible = steps.slice(0, clamped);
  const allShown = clamped >= total;

  return (
    <div
      className="mt-1.5 rounded-sm border border-[#d6cfc0] bg-[#f7f3ea] px-3 py-2 space-y-1.5 font-serif"
      data-testid={testIdPrefix ? `${testIdPrefix}-steps-box` : undefined}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e3dccd] pb-1.5">
        <span className="font-sans text-[10px] font-bold uppercase tracking-[0.14em] text-[#0b3a82]">
          Step-by-Step Solution ({clamped}/{total})
        </span>
        <div className="flex items-center gap-1 font-sans">
          {onToggleSpeak && (
            <button
              type="button"
              onClick={onToggleSpeak}
              aria-label={isSpeakingThis ? 'Stop voice' : 'Speak steps aloud'}
              className={`h-6 px-2 rounded text-[10.5px] font-bold inline-flex items-center gap-1 transition-colors ${
                isSpeakingThis
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-[#185abd] hover:bg-[#0f4799] text-white'
              }`}
            >
              {isSpeakingThis ? (
                <>
                  <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3 h-3" aria-hidden="true" />
                  <span>Voice</span>
                </>
              )}
            </button>
          )}
          {!allShown && (
            <button
              type="button"
              onClick={() => onChangeRevealed(clamped + 1)}
              data-testid={testIdPrefix ? `${testIdPrefix}-next-step-btn` : undefined}
              className="h-6 px-2 rounded bg-[#107c41] hover:bg-[#0b6a35] text-white text-[10.5px] font-semibold inline-flex items-center gap-0.5 transition-colors"
            >
              <span>{clamped === 0 ? 'Step 1' : 'Next Step'}</span>
              <ChevronRight className="w-3 h-3" aria-hidden="true" />
            </button>
          )}
          {!allShown && (
            <button
              type="button"
              onClick={() => onChangeRevealed(total)}
              data-testid={testIdPrefix ? `${testIdPrefix}-show-all-btn` : undefined}
              className="h-6 px-2 rounded border border-[#c7beae] bg-white hover:bg-[#efeae0] text-[#3d352d] text-[10.5px] font-semibold inline-flex items-center gap-1 transition-colors"
            >
              <Eye className="w-3 h-3" aria-hidden="true" />
              <span>Show All</span>
            </button>
          )}
          {clamped > 0 && (
            <button
              type="button"
              onClick={() => onChangeRevealed(0)}
              data-testid={testIdPrefix ? `${testIdPrefix}-hide-steps-btn` : undefined}
              className="h-6 px-2 rounded border border-[#c7beae] bg-white hover:bg-[#efeae0] text-[#5c5346] text-[10.5px] font-semibold inline-flex items-center gap-1 transition-colors"
            >
              <EyeOff className="w-3 h-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {clamped === 0 ? (
        <p className="text-[12px] italic text-[#6c6253] py-0.5">
          Click <strong className="font-semibold not-italic">Step 1</strong> or{' '}
          <strong className="font-semibold not-italic">Show All</strong> to reveal the solution step by step.
        </p>
      ) : (
        <ol className="space-y-1.5 pt-0.5">
          {visible.map((st, idx) => {
            const expr = [st.lhs, st.op, st.rhs].filter(Boolean).join(' ').trim();
            return (
              <li
                key={idx}
                className="flex items-start gap-2 text-[13px] sm:text-[13.5px] leading-[1.6] text-[#0b3a82]"
              >
                <span className="font-sans text-[10px] font-bold text-[#0b3a82] bg-blue-50 border border-blue-200 rounded px-1.5 py-0.5 mt-0.5 shrink-0">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  {expr && (
                    <div className="font-semibold break-words text-[#0b3a82]">
                      <MathText text={formatBookStyleWriting(expr)} />
                    </div>
                  )}
                  {(st.note || st.noteUr) && (
                    <StepNoteBilingual
                      step={st}
                      compact
                      className="font-sans text-[11px] text-[#1e3a8a] leading-snug"
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {allShown && answer && (
        <div className="pt-1.5 mt-1 border-t border-emerald-200 text-[13px] sm:text-[13.5px] font-bold text-[#14532d]">
          Answer: <MathText text={formatBookStyleWriting(answer)} />
        </div>
      )}
    </div>
  );
}

export function BookStyleDialog({
  open,
  book,
  onClose,
  onUpdateBook,
  onOpenOnBoard,
}: BookStyleDialogProps) {
  const [selectedChapterId, setSelectedChapterId] = useState<string>('all');
  const [copied, setCopied] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const [solvingAll, setSolvingAll] = useState(false);
  const [solvingKey, setSolvingKey] = useState<string | null>(null);
  const [solveStatus, setSolveStatus] = useState<string | null>(null);
  const [solveProgress, setSolveProgress] = useState<{ done: number; total: number } | null>(null);
  const [solveError, setSolveError] = useState<string | null>(null);
  const [revealedSteps, setRevealedSteps] = useState<Record<string, number>>({});
  const narration = useSpeechNarration();

  // Keep latest book reference so incremental batch updates never overwrite earlier batches
  const bookRef = useRef<ExtractedReaderBook | null>(book);
  useEffect(() => {
    bookRef.current = book;
  }, [book]);

  useEffect(() => {
    if (!open) {
      narration.stop();
      return;
    }
    setSelectedChapterId('all');
    setCopied(false);
    setExportError(null);
    setSolveError(null);
    setSolveStatus(null);
    setSolveProgress(null);
    setSolvingAll(false);
    setSolvingKey(null);
    setRevealedSteps({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, book?.id]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const visibleChapters = useMemo(() => {
    if (!book) return [];
    if (selectedChapterId === 'all') return book.chapters;
    return book.chapters.filter((ch) => ch.id === selectedChapterId);
  }, [book, selectedChapterId]);

  const unsolvedCount = useMemo(() => {
    if (!book) return 0;
    return collectUnsolvedReaderTargets(visibleChapters, book.classLevel).length;
  }, [book, visibleChapters]);

  const bookForExport = useMemo<ExtractedReaderBook | null>(() => {
    if (!book) return null;
    if (selectedChapterId === 'all') return book;
    return {
      ...book,
      chapters: visibleChapters,
    };
  }, [book, selectedChapterId, visibleChapters]);

  if (!open || !book || typeof document === 'undefined') return null;

  const commitSolvedUpdates = (
    updates: Parameters<typeof applySolvedStepsToBook>[1],
    autoRevealFirstStep: boolean,
  ) => {
    const current = bookRef.current;
    if (!current || updates.length === 0) return;
    const updated = applySolvedStepsToBook(current, updates);
    bookRef.current = updated;
    onUpdateBook?.(updated);
    if (autoRevealFirstStep) {
      setRevealedSteps((prev) => {
        const next = { ...prev };
        for (const u of updates) {
          const key = makeReaderItemKey(u.chapterId, u.exerciseId, u.questionId, u.partId);
          if (next[key] === undefined) {
            next[key] = 1;
          }
        }
        return next;
      });
    }
  };

  const handleSolveAll = async () => {
    if (solvingAll || solvingKey) return;
    const targets = collectUnsolvedReaderTargets(visibleChapters, book.classLevel);
    if (targets.length === 0) {
      setSolveStatus('All visible questions already have step-by-step solutions.');
      setRevealedSteps((prev) => {
        const next = { ...prev };
        for (const ch of visibleChapters) {
          for (const ex of ch.exercises) {
            for (const q of ex.questions) {
              if (q.parts.length > 0) {
                for (const p of q.parts) {
                  if (p.steps && p.steps.length > 0) {
                    const key = makeReaderItemKey(ch.id, ex.id, q.id, p.id);
                    if (next[key] === undefined) next[key] = 1;
                  }
                }
              } else if (q.steps && q.steps.length > 0) {
                const key = makeReaderItemKey(ch.id, ex.id, q.id);
                if (next[key] === undefined) next[key] = 1;
              }
            }
          }
        }
        return next;
      });
      return;
    }

    setSolvingAll(true);
    setSolveError(null);
    setSolveProgress({ done: 0, total: targets.length });
    setSolveStatus(`Preparing ${targets.length} question(s) for step-by-step solving…`);

    try {
      const result = await solveReaderTargets(targets, {
        onProgress: (done, total, statusText) => {
          setSolveProgress({ done, total });
          setSolveStatus(statusText);
        },
        onBatchResolved: (batchUpdates) => {
          commitSolvedUpdates(batchUpdates, true);
        },
      });
      if (result.error) {
        setSolveError(result.error);
      }
      if (result.solvedCount > 0) {
        setSolveStatus(
          result.failedCount > 0
            ? `Solved ${result.solvedCount} of ${targets.length} items step-by-step.`
            : `All ${result.solvedCount} items solved step-by-step! Click Next Step or Show All below.`,
        );
      } else {
        setSolveStatus(null);
      }
    } finally {
      setSolvingAll(false);
      setSolveProgress(null);
    }
  };

  const handleSolveSingle = async (
    ch: ExtractedReaderBook['chapters'][number],
    ex: ExtractedReaderBook['chapters'][number]['exercises'][number],
    q: ExtractedReaderBook['chapters'][number]['exercises'][number]['questions'][number],
    part?: ExtractedReaderBook['chapters'][number]['exercises'][number]['questions'][number]['parts'][number],
  ) => {
    if (solvingAll || solvingKey) return;
    const target = buildSingleReaderSolveTarget(ch, ex, q, book.classLevel, part);
    if (!target) return;

    setSolvingKey(target.key);
    setSolveError(null);
    try {
      const result = await solveReaderTargets([target], {
        onBatchResolved: (batchUpdates) => {
          commitSolvedUpdates(batchUpdates, true);
        },
      });
      if (result.error) {
        setSolveError(result.error);
      }
    } finally {
      setSolvingKey(null);
    }
  };

  const handleCopy = async () => {
    if (!bookForExport) return;
    try {
      const text = formatReaderBookAsText(bookForExport);
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setExportError('Could not copy to clipboard. Use Download (.txt) instead.');
    }
  };

  const handleExportPdf = async () => {
    if (!bookForExport || exportingPdf) return;
    setExportingPdf(true);
    setExportError(null);
    try {
      await exportExtractedBookToPdf(bookForExport);
    } catch {
      setExportError('Could not export PDF. Please try Download (.txt) or Word.');
    } finally {
      setExportingPdf(false);
    }
  };

  const setItemRevealed = (key: string, next: number) => {
    setRevealedSteps((prev) => ({ ...prev, [key]: next }));
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[140] bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      data-testid="book-style-dialog-backdrop"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-style-dialog-title"
        data-testid="book-style-dialog"
        className="w-full max-w-4xl h-[92dvh] max-h-[92dvh] bg-[#e9e6df] rounded-xl shadow-2xl border border-[#cfc9bd] flex flex-col overflow-hidden"
      >
        {/* Dialog Header & Toolbar */}
        <div className="bg-white border-b border-slate-200 px-3.5 sm:px-5 py-2.5 shrink-0 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-md bg-blue-50 text-[#185abd] inline-flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="book-style-dialog-title"
                className="font-display text-sm font-bold text-slate-900 truncate"
              >
                Extracted Book Style View
              </h2>
              <p className="text-[11px] text-slate-500 truncate">
                Class {book.classLevel} · {book.subject} — {book.bookName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <VoiceLangToggle
              voiceLang={narration.voiceLang}
              onChange={narration.setVoiceLang}
              testId="book-style-voice-lang-selector"
              compact
            />
            <button
              type="button"
              data-testid="book-style-voice-btn"
              onClick={() => {
                if (narration.activeTargetKey === 'book-all' && narration.isSpeaking) {
                  narration.stop();
                  return;
                }
                const vl = narration.voiceLang;
                const toSpoken = (t: string) => (vl === 'ur' ? mathTextToSpeechUr(t) : mathTextToSpeech(t));
                const segs: NarrationSegment[] = [];
                for (const ch of visibleChapters) {
                  segs.push({
                    id: 'book-all',
                    kind: 'question',
                    lang: vl,
                    text: vl === 'ur'
                      ? `باب ${ch.chapterNumber}۔ ${toSpoken(ch.title)}۔`
                      : `Chapter ${ch.chapterNumber}. ${toSpoken(ch.title)}.`,
                  });
                  for (const eg of ch.examples) {
                    segs.push({
                      id: 'book-all',
                      kind: 'question',
                      lang: vl,
                      text: `${eg.label}. ${toSpoken(eg.statement)}.`,
                    });
                    if (eg.solution) {
                      segs.push({
                        id: 'book-all',
                        kind: 'step',
                        lang: vl,
                        text: vl === 'ur' ? `حل۔ ${toSpoken(eg.solution)}۔` : `Solution. ${toSpoken(eg.solution)}.`,
                      });
                    }
                    if (eg.answer) {
                      segs.push({
                        id: 'book-all',
                        kind: 'answer',
                        lang: vl,
                        text: vl === 'ur' ? `جواب۔ ${toSpoken(eg.answer)}۔` : `Answer. ${toSpoken(eg.answer)}.`,
                      });
                    }
                  }
                  for (const ex of ch.exercises) {
                    segs.push({
                      id: 'book-all',
                      kind: 'question',
                      lang: vl,
                      text: `${toSpoken(ex.title)}.`,
                    });
                    for (const q of ex.questions) {
                      segs.push({
                        id: 'book-all',
                        kind: 'question',
                        lang: vl,
                        text: `${q.number}. ${toSpoken(q.statement)}.`,
                      });
                      if (q.parts.length > 0) {
                        for (const p of q.parts) {
                          segs.push({
                            id: 'book-all',
                            kind: 'question',
                            lang: vl,
                            text: vl === 'ur'
                              ? `جزو ${p.label.replace(/[()]/g, '')}۔ ${toSpoken(p.text)}۔`
                              : `Part ${p.label.replace(/[()]/g, '')}. ${toSpoken(p.text)}.`,
                          });
                          (p.steps || []).forEach((st, idx) => {
                            segs.push({
                              id: 'book-all',
                              kind: 'step',
                              lang: vl,
                              text: formatStepForSpeech(st, idx, vl),
                            });
                          });
                          if (p.answer) {
                            segs.push({
                              id: 'book-all',
                              kind: 'answer',
                              lang: vl,
                              text: vl === 'ur' ? `جواب۔ ${toSpoken(p.answer)}۔` : `Answer. ${toSpoken(p.answer)}.`,
                            });
                          }
                        }
                      } else {
                        (q.steps || []).forEach((st, idx) => {
                          segs.push({
                            id: 'book-all',
                            kind: 'step',
                            lang: vl,
                            text: formatStepForSpeech(st, idx, vl),
                          });
                        });
                        if (q.answer) {
                          segs.push({
                            id: 'book-all',
                            kind: 'answer',
                            lang: vl,
                            text: vl === 'ur' ? `جواب۔ ${toSpoken(q.answer)}۔` : `Answer. ${toSpoken(q.answer)}.`,
                          });
                        }
                      }
                    }
                  }
                }
                narration.speakSequence(segs);
              }}
              className={`h-8 px-2.5 rounded-md text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors ${
                narration.isSpeaking
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-[#185abd] hover:bg-[#0f4799]'
              }`}
              title={narration.isSpeaking ? 'Stop voice narration' : 'Click Voice to speak aloud'}
            >
              {narration.isSpeaking ? (
                <>
                  <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Voice</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={solvingAll || Boolean(solvingKey)}
              onClick={() => void handleSolveAll()}
              data-testid="book-style-solve-all-btn"
              className="h-8 px-2.5 rounded-md bg-[#107c41] hover:bg-[#0b6a35] text-white text-[11px] font-bold inline-flex items-center gap-1.5 disabled:opacity-60 transition-colors"
              title="Solve all extracted questions step by step"
            >
              {solvingAll ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>
                    {solveProgress ? `Solving ${solveProgress.done}/${solveProgress.total}…` : 'Solving…'}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {unsolvedCount > 0 ? `Solve All (${unsolvedCount})` : 'Step-by-Step'}
                  </span>
                </>
              )}
            </button>

            {onOpenOnBoard && (
              <ChapterExerciseDropdown
                books={[book]}
                activeBookId={book.id}
                onOpenOnBoard={onOpenOnBoard}
                onAfterSelect={onClose}
                label="Exercises"
                testId="book-style-exercises-dropdown-btn"
              />
            )}

            {book.chapters.length > 1 && (
              <select
                aria-label="Filter chapter in book style dialog"
                value={selectedChapterId}
                onChange={(e) => setSelectedChapterId(e.target.value)}
                data-testid="book-style-chapter-select"
                className="h-8 px-2 rounded-md border border-slate-300 bg-white text-[11px] font-semibold text-slate-800 max-w-[180px] focus:outline-none focus:border-[#185abd]"
              >
                <option value="all">All Chapters ({book.chapters.length})</option>
                {book.chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    Ch {ch.chapterNumber}: {ch.title}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => void handleCopy()}
              data-testid="book-style-copy-btn"
              className="h-8 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-800 inline-flex items-center gap-1"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span className="text-emerald-700">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                  <span className="hidden sm:inline">Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => bookForExport && downloadExtractedBookText(bookForExport)}
              className="h-8 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-800 inline-flex items-center gap-1"
              title="Download as text file"
            >
              <Download className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
              <span className="hidden md:inline">Text</span>
            </button>

            <button
              type="button"
              disabled={exportingPdf}
              onClick={() => void handleExportPdf()}
              className="h-8 px-2.5 rounded-md border border-red-200 bg-red-50/80 hover:bg-red-100 text-[11px] font-bold text-red-800 inline-flex items-center gap-1 disabled:opacity-50"
              title="Export to PDF"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{exportingPdf ? 'Exporting…' : 'PDF'}</span>
            </button>

            <button
              type="button"
              onClick={() => bookForExport && exportExtractedBookToWord(bookForExport)}
              className="h-8 px-2.5 rounded-md border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[11px] font-bold text-[#185abd] inline-flex items-center gap-1"
              title="Export to Word"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Word</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close book style dialog"
              data-testid="book-style-close-btn"
              className="h-8 w-8 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {solveStatus && (
          <div className="px-4 py-2 bg-blue-50 border-b border-blue-200 text-xs text-[#0f4799] flex items-center justify-between gap-2 shrink-0">
            <span className="flex items-center gap-1.5">
              {solvingAll && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />}
              <span>{solveStatus}</span>
            </span>
            {!solvingAll && (
              <button
                type="button"
                onClick={() => setSolveStatus(null)}
                className="text-[11px] font-bold hover:underline shrink-0"
              >
                Dismiss
              </button>
            )}
          </div>
        )}

        {narration.error && (
          <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2 shrink-0">
            <span>{narration.error}</span>
            <button
              type="button"
              onClick={narration.clearError}
              className="text-[11px] font-bold hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {solveError && (
          <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2 shrink-0">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
              <span>{solveError}</span>
            </span>
            <button
              type="button"
              onClick={() => setSolveError(null)}
              className="text-[11px] font-bold hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {exportError && (
          <div className="px-4 py-2 bg-red-50 border-b border-red-200 text-xs text-red-800 flex items-center justify-between gap-2 shrink-0">
            <span>{exportError}</span>
            <button
              type="button"
              onClick={() => setExportError(null)}
              className="text-[11px] font-bold hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Scrollable Printed Book Page */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 sm:py-6">
          <article className="mx-auto max-w-[780px] bg-[#fdfbf7] text-[#1f1c18] font-serif rounded-sm border border-[#d6cfc0] shadow-[0_10px_28px_rgba(31,28,24,0.12)] px-5 sm:px-10 py-7 sm:py-10 space-y-8">
            {/* Running Book Header */}
            <header className="border-b-2 border-double border-[#2c2520] pb-5 text-center space-y-2">
              <p className="font-sans text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#5c5346]">
                Book Information
              </p>
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1a1612] leading-snug break-words">
                {book.bookName}
              </h3>
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-1 text-xs sm:text-[13px] text-[#3d352d]">
                <span>
                  <strong className="font-bold">Class:</strong> Class {book.classLevel}
                </span>
                <span aria-hidden="true" className="text-[#a59b8a]">|</span>
                <span>
                  <strong className="font-bold">Subject:</strong> {book.subject}
                </span>
                <span aria-hidden="true" className="text-[#a59b8a]">|</span>
                <span>
                  <strong className="font-bold">Total Chapters:</strong> {book.chapters.length}
                </span>
              </div>
              {book.warnings.length > 0 && (
                <div className="mt-3 text-left font-sans rounded bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 space-y-1">
                  {book.warnings.map((w, i) => (
                    <p key={i} className="flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{w}</span>
                    </p>
                  ))}
                </div>
              )}
            </header>

            {/* Chapters Written in Authentic Textbook Style */}
            {visibleChapters.map((ch, chIdx) => {
              const chDir = containsUrduText(ch.title) ? 'rtl' : 'ltr';
              return (
                <section
                  key={ch.id}
                  className={chIdx > 0 ? 'pt-8 border-t-2 border-double border-[#c7beae] space-y-6' : 'space-y-6'}
                >
                  {/* Chapter Heading */}
                  <div className="text-center space-y-1 pb-3 border-b border-[#d5cdbe]" dir={chDir}>
                    <p className="font-sans text-[10.5px] font-bold uppercase tracking-[0.25em] text-[#185abd]">
                      Chapter {ch.chapterNumber}
                    </p>
                    <h4 className="text-lg sm:text-xl font-bold text-[#1a1612] leading-snug break-words">
                      <MathText text={formatBookStyleWriting(ch.title)} />
                    </h4>
                  </div>

                  {/* Solved Examples */}
                  {ch.examples.length > 0 && (
                    <div className="space-y-4">
                      <h5 className="text-sm font-bold uppercase tracking-[0.14em] text-[#6b4408] border-b border-amber-200/90 pb-1">
                        Solved Examples
                      </h5>
                      <div className="space-y-4">
                        {ch.examples.map((eg) => {
                          const isUrdu = containsUrduText(eg.statement);
                          const egKey = `eg::${ch.id}::${eg.id}`;
                          const egSteps: SolutionStep[] = eg.solution
                            ? eg.solution
                                .split('\n')
                                .map((l) => l.trim())
                                .filter(Boolean)
                                .map((line) => ({ lhs: '', op: '', rhs: line, note: '' }))
                            : [];
                          return (
                            <div
                              key={eg.id}
                              dir={isUrdu ? 'rtl' : 'ltr'}
                              className="pl-3.5 pr-2 py-2.5 border-l-[3px] border-amber-600/70 bg-amber-50/40 rounded-r-sm space-y-1.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  disabled={!onOpenOnBoard}
                                  onClick={() => {
                                    if (!onOpenOnBoard) return;
                                    const sol = readerExampleToBoardSolution(eg, ch, book.classLevel);
                                    onClose();
                                    onOpenOnBoard([sol], `${ch.title} · ${eg.label}`, false, 0);
                                  }}
                                  title={onOpenOnBoard ? `Show ${eg.label} on board` : undefined}
                                  className={`flex-1 text-left text-[13.5px] sm:text-[14.5px] leading-[1.7] text-[#1f1c18] whitespace-pre-line rounded px-1 -mx-1 ${
                                    onOpenOnBoard ? 'hover:bg-amber-100/70 cursor-pointer' : 'cursor-default'
                                  }`}
                                >
                                  <strong className="font-bold text-[#5e3b06] mr-1.5">
                                    {eg.label}:
                                  </strong>
                                  <MathText text={formatBookStyleWriting(eg.statement)} />
                                  {eg.pageRef && (
                                    <span
                                      dir="ltr"
                                      className="font-sans text-[10px] text-[#7a6f5f] ml-2 whitespace-nowrap"
                                    >
                                      [p. {eg.pageRef}]
                                    </span>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (narration.activeTargetKey === egKey && narration.isSpeaking) {
                                      narration.stop();
                                    } else {
                                      const vl = narration.voiceLang;
                                      const toSpoken = (t: string) => (vl === 'ur' ? mathTextToSpeechUr(t) : mathTextToSpeech(t));
                                      const segs: NarrationSegment[] = [
                                        { id: egKey, kind: 'question', lang: vl, text: `${eg.label}. ${toSpoken(eg.statement)}.` },
                                        ...egSteps.map((st, idx) => ({ id: egKey, kind: 'step' as const, lang: vl, text: formatStepForSpeech(st, idx, vl) })),
                                        ...(eg.answer ? [{ id: egKey, kind: 'answer' as const, lang: vl, text: vl === 'ur' ? `جواب۔ ${toSpoken(eg.answer)}۔` : `Answer. ${toSpoken(eg.answer)}.` }] : []),
                                      ];
                                      narration.speakSequence(segs);
                                    }
                                  }}
                                  className={`font-sans h-6 px-2 mt-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors ${
                                    narration.activeTargetKey === egKey && narration.isSpeaking
                                      ? 'bg-rose-600 text-white'
                                      : 'bg-[#185abd] hover:bg-[#0f4799] text-white'
                                  }`}
                                >
                                  {narration.activeTargetKey === egKey && narration.isSpeaking ? (
                                    <>
                                      <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                                      <span>Stop</span>
                                    </>
                                  ) : (
                                    <>
                                      <Volume2 className="w-3 h-3" aria-hidden="true" />
                                      <span>Voice</span>
                                    </>
                                  )}
                                </button>
                              </div>

                              {egSteps.length > 0 && (
                                <StepByStepBox
                                  steps={egSteps}
                                  answer={eg.answer}
                                  revealedCount={revealedSteps[egKey] ?? 0}
                                  onChangeRevealed={(next) => setItemRevealed(egKey, next)}
                                  testIdPrefix={eg.id}
                                  isSpeakingThis={narration.activeTargetKey === `${egKey}-steps` && narration.isSpeaking}
                                  onToggleSpeak={() => {
                                    const sKey = `${egKey}-steps`;
                                    if (narration.activeTargetKey === sKey && narration.isSpeaking) {
                                      narration.stop();
                                    } else {
                                      const vl = narration.voiceLang;
                                      const toSpoken = (t: string) => (vl === 'ur' ? mathTextToSpeechUr(t) : mathTextToSpeech(t));
                                      const segs: NarrationSegment[] = [
                                        ...egSteps.map((st, idx) => ({ id: sKey, kind: 'step' as const, lang: vl, text: formatStepForSpeech(st, idx, vl) })),
                                        ...(eg.answer ? [{ id: sKey, kind: 'answer' as const, lang: vl, text: vl === 'ur' ? `جواب۔ ${toSpoken(eg.answer)}۔` : `Answer. ${toSpoken(eg.answer)}.` }] : []),
                                      ];
                                      narration.speakSequence(segs);
                                    }
                                  }}
                                />
                              )}

                              {egSteps.length === 0 && eg.answer && (
                                <p className="text-[13px] sm:text-[14px] text-[#14532d] pl-2 font-semibold">
                                  Answer: <MathText text={formatBookStyleWriting(eg.answer)} />
                                </p>
                              )}

                              {eg.diagramNote && (
                                <p className="text-[12px] italic text-[#5c5346] pl-2">
                                  [Diagram: {eg.diagramNote}]
                                </p>
                              )}

                              {eg.unclear && (
                                <p className="font-sans text-[10.5px] font-semibold text-amber-900 bg-amber-100 border border-amber-200 inline-block px-1.5 py-0.5 rounded">
                                  [Text unclear – check original page]
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Exercises */}
                  {ch.exercises.length > 0 && (
                    <div className="space-y-6">
                      <h5 className="text-sm font-bold uppercase tracking-[0.14em] text-[#0f4799] border-b border-blue-200/90 pb-1">
                        Exercises
                      </h5>

                      {ch.exercises.map((ex) => (
                        <div key={ex.id} className="space-y-3.5">
                          <div className="text-center pt-1">
                            <h6 className="inline-block text-sm sm:text-[15px] font-bold text-[#1a1612] border-b-2 border-[#185abd] pb-0.5 px-3">
                              {ex.title}
                            </h6>
                            {ex.pageRef && (
                              <span className="font-sans text-[10px] text-[#7a6f5f] ml-2">
                                [p. {ex.pageRef}]
                              </span>
                            )}
                          </div>

                          <div className="space-y-4">
                            {ex.questions.map((q) => {
                              const isUrdu = containsUrduText(q.statement);
                              const typeTag = formatTypeTag(q.type);
                              const numLabel = /^q/i.test(q.number.trim())
                                ? q.number.trim()
                                : `Question ${q.number.trim()}`;
                              const qKey = makeReaderItemKey(ch.id, ex.id, q.id);
                              const hasParts = q.parts.length > 0;
                              const qHasSteps = Boolean(q.steps && q.steps.length > 0);
                              const openQuestionOnBoard = (partIdx = 0) => {
                                if (!onOpenOnBoard) return;
                                const items = expandReaderQuestionToBoardSolutions(
                                  q,
                                  ch,
                                  ex.title,
                                  book.classLevel,
                                );
                                onClose();
                                onOpenOnBoard(items, `${ex.title} · ${q.number}`, false, partIdx);
                              };
                              return (
                                <div key={q.id} dir={isUrdu ? 'rtl' : 'ltr'} className="space-y-1.5">
                                  <div className="flex items-start justify-between gap-2">
                                    <button
                                      type="button"
                                      disabled={!onOpenOnBoard}
                                      onClick={() => openQuestionOnBoard(0)}
                                      title={onOpenOnBoard ? `Show ${numLabel} on board` : undefined}
                                      className={`flex-1 text-left rounded px-1.5 py-1 -mx-1.5 transition-colors text-[13.5px] sm:text-[14.5px] leading-[1.72] text-[#c81e1e] font-semibold whitespace-pre-line ${
                                        onOpenOnBoard ? 'hover:bg-rose-50/90 cursor-pointer' : 'cursor-default'
                                      }`}
                                    >
                                      <strong className="font-bold text-[#c81e1e] mr-1.5">
                                        {numLabel}.
                                      </strong>
                                      <MathText text={formatBookStyleWriting(q.statement)} />
                                      {typeTag && (
                                        <span
                                          dir="ltr"
                                          className="font-sans text-[9.5px] font-semibold text-[#5c5346] bg-[#efeae0] border border-[#ddd5c5] px-1.5 py-0.5 rounded ml-2 align-middle whitespace-nowrap"
                                        >
                                          {typeTag}
                                        </span>
                                      )}
                                      {q.pageRef && (
                                        <span
                                          dir="ltr"
                                          className="font-sans text-[10px] text-[#7a6f5f] ml-1.5 whitespace-nowrap"
                                        >
                                          [p. {q.pageRef}]
                                        </span>
                                      )}
                                    </button>

                                    <div className="flex items-center gap-1 shrink-0 mt-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (narration.activeTargetKey === qKey && narration.isSpeaking) {
                                            narration.stop();
                                          } else {
                                            const vl = narration.voiceLang;
                                            const toSpoken = (t: string) => (vl === 'ur' ? mathTextToSpeechUr(t) : mathTextToSpeech(t));
                                            const segs: NarrationSegment[] = [
                                              { id: qKey, kind: 'question', lang: vl, text: `${numLabel}. ${toSpoken(q.statement)}.` },
                                              ...(q.steps || []).map((st, idx) => ({ id: qKey, kind: 'step' as const, lang: vl, text: formatStepForSpeech(st, idx, vl) })),
                                              ...(q.answer ? [{ id: qKey, kind: 'answer' as const, lang: vl, text: vl === 'ur' ? `جواب۔ ${toSpoken(q.answer)}۔` : `Answer. ${toSpoken(q.answer)}.` }] : []),
                                            ];
                                            narration.speakSequence(segs);
                                          }
                                        }}
                                        data-testid={`voice-btn-${q.id}`}
                                        className={`font-sans h-7 px-2 rounded text-[10.5px] font-bold inline-flex items-center gap-1 transition-colors ${
                                          narration.activeTargetKey === qKey && narration.isSpeaking
                                            ? 'bg-rose-600 text-white'
                                            : 'bg-[#185abd] hover:bg-[#0f4799] text-white'
                                        }`}
                                      >
                                        {narration.activeTargetKey === qKey && narration.isSpeaking ? (
                                          <>
                                            <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                                            <span>Stop</span>
                                          </>
                                        ) : (
                                          <>
                                            <Volume2 className="w-3 h-3" aria-hidden="true" />
                                            <span>Voice</span>
                                          </>
                                        )}
                                      </button>
                                      {!hasParts && !qHasSteps && (
                                        <button
                                          type="button"
                                          disabled={solvingAll || Boolean(solvingKey)}
                                          onClick={() => void handleSolveSingle(ch, ex, q)}
                                          data-testid={`solve-btn-${q.id}`}
                                          className="font-sans h-7 px-2.5 rounded border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#0f4799] text-[10.5px] font-bold inline-flex items-center gap-1 disabled:opacity-50"
                                        >
                                          {solvingKey === qKey ? (
                                            <>
                                              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                                              <span>Solving…</span>
                                            </>
                                          ) : (
                                            <>
                                              <Sparkles className="w-3 h-3" aria-hidden="true" />
                                              <span>Solve</span>
                                            </>
                                          )}
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  {/* MCQ Options stacked cleanly */}
                                  {q.options && q.options.length > 0 && (
                                    <div className="pl-6 sm:pl-8 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-[13px] sm:text-[14px] leading-[1.6] text-[#2c2520]">
                                      {q.options.map((opt, idx) => (
                                        <div key={idx}>
                                          <MathText text={formatBookStyleWriting(opt)} />
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  {/* Single question step-by-step box */}
                                  {!hasParts && qHasSteps && q.steps && (
                                    <div className="pl-5 sm:pl-6">
                                      <StepByStepBox
                                        steps={q.steps}
                                        answer={q.answer}
                                        revealedCount={revealedSteps[qKey] ?? 0}
                                        onChangeRevealed={(next) => setItemRevealed(qKey, next)}
                                        testIdPrefix={q.id}
                                        isSpeakingThis={narration.activeTargetKey === `${qKey}-steps` && narration.isSpeaking}
                                        onToggleSpeak={() => {
                                          const sKey = `${qKey}-steps`;
                                          if (narration.activeTargetKey === sKey && narration.isSpeaking) {
                                            narration.stop();
                                          } else {
                                            const vl = narration.voiceLang;
                                            const toSpoken = (t: string) => (vl === 'ur' ? mathTextToSpeechUr(t) : mathTextToSpeech(t));
                                            const segs: NarrationSegment[] = [
                                              ...(q.steps || []).map((st, idx) => ({ id: sKey, kind: 'step' as const, lang: vl, text: formatStepForSpeech(st, idx, vl) })),
                                              ...(q.answer ? [{ id: sKey, kind: 'answer' as const, lang: vl, text: vl === 'ur' ? `جواب۔ ${toSpoken(q.answer)}۔` : `Answer. ${toSpoken(q.answer)}.` }] : []),
                                            ];
                                            narration.speakSequence(segs);
                                          }
                                        }}
                                      />
                                    </div>
                                  )}

                                  {/* Sub-parts kept together under the parent question */}
                                  {hasParts && (
                                    <div className="pl-6 sm:pl-8 space-y-2 text-[13px] sm:text-[14px] leading-[1.65] text-[#2c2520]">
                                      {q.parts.map((part, pIdx) => {
                                        const pKey = makeReaderItemKey(ch.id, ex.id, q.id, part.id);
                                        const pHasSteps = Boolean(part.steps && part.steps.length > 0);
                                        return (
                                          <div key={part.id} className="space-y-1">
                                            <div className="flex items-start justify-between gap-2">
                                              <button
                                                type="button"
                                                disabled={!onOpenOnBoard}
                                                onClick={() => openQuestionOnBoard(pIdx)}
                                                title={
                                                  onOpenOnBoard
                                                    ? `Show ${q.number} ${part.label} on board`
                                                    : undefined
                                                }
                                                className={`flex-1 text-left flex items-baseline gap-2 rounded px-1.5 py-0.5 -mx-1.5 transition-colors text-[#c81e1e] font-semibold ${
                                                  onOpenOnBoard
                                                    ? 'hover:bg-rose-50/90 cursor-pointer'
                                                    : 'cursor-default'
                                                }`}
                                              >
                                                <strong className="font-bold text-[#c81e1e] shrink-0 min-w-[1.6rem]">
                                                  {part.label}
                                                </strong>
                                                <span className="flex-1 whitespace-pre-line">
                                                  <MathText text={formatBookStyleWriting(part.text)} />
                                                </span>
                                              </button>

                                              <div className="flex items-center gap-1 shrink-0 mt-0.5">
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    if (narration.activeTargetKey === pKey && narration.isSpeaking) {
                                                      narration.stop();
                                                    } else {
                                                      const vl = narration.voiceLang;
                                                      const toSpoken = (t: string) => (vl === 'ur' ? mathTextToSpeechUr(t) : mathTextToSpeech(t));
                                                      const segs: NarrationSegment[] = [
                                                        { id: pKey, kind: 'question', lang: vl, text: vl === 'ur' ? `جزو ${part.label.replace(/[()]/g, '')}۔ ${toSpoken(part.text)}۔` : `Part ${part.label.replace(/[()]/g, '')}. ${toSpoken(part.text)}.` },
                                                        ...(part.steps || []).map((st, idx) => ({ id: pKey, kind: 'step' as const, lang: vl, text: formatStepForSpeech(st, idx, vl) })),
                                                        ...(part.answer ? [{ id: pKey, kind: 'answer' as const, lang: vl, text: vl === 'ur' ? `جواب۔ ${toSpoken(part.answer)}۔` : `Answer. ${toSpoken(part.answer)}.` }] : []),
                                                      ];
                                                      narration.speakSequence(segs);
                                                    }
                                                  }}
                                                  data-testid={`voice-btn-${part.id}`}
                                                  className={`font-sans h-6 px-2 rounded text-[10px] font-bold inline-flex items-center gap-1 transition-colors ${
                                                    narration.activeTargetKey === pKey && narration.isSpeaking
                                                      ? 'bg-rose-600 text-white'
                                                      : 'bg-[#185abd] hover:bg-[#0f4799] text-white'
                                                  }`}
                                                >
                                                  {narration.activeTargetKey === pKey && narration.isSpeaking ? (
                                                    <>
                                                      <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                                                      <span>Stop</span>
                                                    </>
                                                  ) : (
                                                    <>
                                                      <Volume2 className="w-2.5 h-2.5" aria-hidden="true" />
                                                      <span>Voice</span>
                                                    </>
                                                  )}
                                                </button>
                                                {!pHasSteps && (
                                                  <button
                                                    type="button"
                                                    disabled={solvingAll || Boolean(solvingKey)}
                                                    onClick={() => void handleSolveSingle(ch, ex, q, part)}
                                                    data-testid={`solve-btn-${part.id}`}
                                                    className="font-sans h-6 px-2 rounded border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#0f4799] text-[10px] font-bold inline-flex items-center gap-1 disabled:opacity-50"
                                                  >
                                                    {solvingKey === pKey ? (
                                                      <>
                                                        <Loader2 className="w-2.5 h-2.5 animate-spin" aria-hidden="true" />
                                                        <span>Solving…</span>
                                                      </>
                                                    ) : (
                                                      <>
                                                        <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                                                        <span>Solve</span>
                                                      </>
                                                    )}
                                                  </button>
                                                )}
                                              </div>
                                            </div>

                                            {pHasSteps && part.steps && (
                                              <div className="pl-6">
                                                <StepByStepBox
                                                  steps={part.steps}
                                                  answer={part.answer}
                                                  revealedCount={revealedSteps[pKey] ?? 0}
                                                  onChangeRevealed={(next) => setItemRevealed(pKey, next)}
                                                  testIdPrefix={part.id}
                                                  isSpeakingThis={narration.activeTargetKey === `${pKey}-steps` && narration.isSpeaking}
                                                  onToggleSpeak={() => {
                                                    const sKey = `${pKey}-steps`;
                                                    if (narration.activeTargetKey === sKey && narration.isSpeaking) {
                                                      narration.stop();
                                                    } else {
                                                      const vl = narration.voiceLang;
                                                      const toSpoken = (t: string) => (vl === 'ur' ? mathTextToSpeechUr(t) : mathTextToSpeech(t));
                                                      const segs: NarrationSegment[] = [
                                                        ...(part.steps || []).map((st, idx) => ({ id: sKey, kind: 'step' as const, lang: vl, text: formatStepForSpeech(st, idx, vl) })),
                                                        ...(part.answer ? [{ id: sKey, kind: 'answer' as const, lang: vl, text: vl === 'ur' ? `جواب۔ ${toSpoken(part.answer)}۔` : `Answer. ${toSpoken(part.answer)}.` }] : []),
                                                      ];
                                                      narration.speakSequence(segs);
                                                    }
                                                  }}
                                                />
                                              </div>
                                            )}

                                            {!pHasSteps && part.answer && (
                                              <p className="pl-6 text-[12.5px] font-bold text-[#14532d]">
                                                Answer: <MathText text={formatBookStyleWriting(part.answer)} />
                                              </p>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {q.diagramNote && (
                                    <p className="pl-6 text-[12px] italic text-[#5c5346]">
                                      [Diagram: {q.diagramNote}]
                                    </p>
                                  )}

                                  {!qHasSteps && q.answer && (
                                    <p className="pl-6 text-[13px] font-bold text-[#14532d]">
                                      Answer: <MathText text={formatBookStyleWriting(q.answer)} />
                                    </p>
                                  )}

                                  {q.unclear && (
                                    <p className="ml-6 font-sans text-[10.5px] font-semibold text-amber-900 bg-amber-100 border border-amber-200 inline-block px-1.5 py-0.5 rounded">
                                      [Text unclear – check original page]
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}

            <footer className="pt-4 border-t border-[#d6cfc0] flex items-center justify-between text-[10.5px] font-sans text-[#7a6f5f]">
              <span>Class {book.classLevel} · {book.subject}</span>
              <span>{book.bookName}</span>
            </footer>
          </article>
        </div>
      </div>
    </div>,
    document.body,
  );
}
