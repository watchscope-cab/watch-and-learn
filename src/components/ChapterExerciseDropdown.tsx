import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  ChevronRight,
  FolderOpen,
  ListOrdered,
  Sparkles,
} from 'lucide-react';
import type {
  ExtractedReaderBook,
  ReaderChapter,
  ReaderExercise,
  ReaderQuestion,
  ReaderQuestionPart,
} from '../types/bookReader';
import type { MathSolution } from '../types/math';
import {
  containsUrduText,
  expandReaderQuestionToBoardSolutions,
  readerExampleToBoardSolution,
} from '../utils/bookReaderHelpers';
import { parseQuestionPartLabel } from '../utils/exerciseHelpers';

interface ChapterExerciseDropdownProps {
  books: ExtractedReaderBook[];
  activeBookId?: string | null;
  onSelectBookId?: (bookId: string) => void;
  onOpenOnBoard: (
    solutions: MathSolution[],
    sourceLabel: string,
    showList?: boolean,
    initialIndex?: number,
  ) => void;
  onAfterSelect?: () => void;
  variant?: 'light' | 'topbar';
  label?: string;
  testId?: string;
}

export function ChapterExerciseDropdown({
  books,
  activeBookId,
  onSelectBookId,
  onOpenOnBoard,
  onAfterSelect,
  variant = 'light',
  label = 'Chapters & Exercises',
  testId = 'chapter-exercise-dropdown-btn',
}: ChapterExerciseDropdownProps) {
  const [open, setOpen] = useState(false);
  const [localBookId, setLocalBookId] = useState<string | null>(
    activeBookId ?? books[0]?.id ?? null,
  );
  const [expandedChapterIds, setExpandedChapterIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [expandedExerciseIds, setExpandedExerciseIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number }>({
    top: 80,
    left: 12,
    width: 320,
  });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const resolvedBookId = activeBookId ?? localBookId ?? books[0]?.id ?? null;
  const activeBook = useMemo(
    () => books.find((b) => b.id === resolvedBookId) || books[0] || null,
    [books, resolvedBookId],
  );

  const updatePosition = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(348, Math.max(256, window.innerWidth - 16));
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const top = Math.min(Math.round(rect.bottom + 4), window.innerHeight - 120);
    setMenuPos({ top, left, width });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    if (activeBook && activeBook.chapters.length > 0) {
      setExpandedChapterIds((prev) => {
        if (prev.size > 0 && activeBook.chapters.some((c) => prev.has(c.id))) {
          return prev;
        }
        return new Set([activeBook.chapters[0].id]);
      });
    }

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onReposition = () => updatePosition();

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open, activeBook]);

  if (!activeBook || activeBook.chapters.length === 0) return null;

  const toggleChapter = (chapterId: string) => {
    setExpandedChapterIds((prev) => {
      const next = new Set(prev);
      if (next.has(chapterId)) next.delete(chapterId);
      else next.add(chapterId);
      return next;
    });
  };

  const toggleExercise = (exerciseId: string) => {
    setExpandedExerciseIds((prev) => {
      const next = new Set(prev);
      if (next.has(exerciseId)) next.delete(exerciseId);
      else next.add(exerciseId);
      return next;
    });
  };

  const buildExerciseItemsWithOffsets = (ch: ReaderChapter, ex: ReaderExercise) => {
    const items: MathSolution[] = [];
    const questionStartIdx = new Map<string, number>();
    const partIdxMap = new Map<string, number>();
    ex.questions.forEach((q) => {
      questionStartIdx.set(q.id, items.length);
      const expanded = expandReaderQuestionToBoardSolutions(
        q,
        ch,
        ex.title,
        activeBook.classLevel,
      );
      if (q.parts.length > 0) {
        q.parts.forEach((part, pIdx) => {
          partIdxMap.set(part.id, items.length + pIdx);
        });
      }
      items.push(...expanded);
    });
    return { items, questionStartIdx, partIdxMap };
  };

  const handleSelectExercise = (ch: ReaderChapter, ex: ReaderExercise) => {
    const { items } = buildExerciseItemsWithOffsets(ch, ex);
    if (items.length === 0) return;
    setOpen(false);
    onAfterSelect?.();
    onOpenOnBoard(items, `${ch.title} · ${ex.title}`, true, 0);
  };

  const handleSelectQuestion = (
    ch: ReaderChapter,
    ex: ReaderExercise,
    q: ReaderQuestion,
    part?: ReaderQuestionPart,
  ) => {
    const { items, questionStartIdx, partIdxMap } = buildExerciseItemsWithOffsets(ch, ex);
    if (items.length === 0) return;
    const targetIdx = part
      ? partIdxMap.get(part.id) ?? questionStartIdx.get(q.id) ?? 0
      : questionStartIdx.get(q.id) ?? 0;
    setOpen(false);
    onAfterSelect?.();
    onOpenOnBoard(items, `${ch.title} · ${ex.title}`, false, targetIdx);
  };

  const handleSelectExamples = (ch: ReaderChapter) => {
    const items = ch.examples.map((eg) =>
      readerExampleToBoardSolution(eg, ch, activeBook.classLevel),
    );
    if (items.length === 0) return;
    setOpen(false);
    onAfterSelect?.();
    onOpenOnBoard(items, `Chapter ${ch.chapterNumber}: ${ch.title} · Examples`, true, 0);
  };

  const buttonClass =
    variant === 'topbar'
      ? `mobile-landscape-tab relative px-2 sm:px-3 h-8 sm:h-7 text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 rounded-t-[3px] inline-flex items-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset ${
          open
            ? 'bg-white text-[#185abd]'
            : 'bg-white/15 text-white hover:bg-white/25'
        }`
      : `h-8 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#185abd]/40 ${
          open
            ? 'bg-blue-50 border-[#185abd] text-[#185abd]'
            : 'bg-white border-slate-300 text-slate-800 hover:bg-blue-50 hover:border-[#185abd]'
        }`;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        data-testid={testId}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          if (!open) updatePosition();
          setOpen((v) => !v);
        }}
        className={buttonClass}
      >
        <ListOrdered
          className={`w-3.5 h-3.5 shrink-0 ${
            variant === 'topbar' ? (open ? 'text-[#185abd]' : 'text-white') : 'text-[#185abd]'
          }`}
          aria-hidden="true"
        />
        <span>{label}</span>
        <ChevronDown
          className={`w-3 h-3 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            data-testid="chapter-exercise-dropdown-menu"
            aria-label="Chapters and exercises"
            style={{
              position: 'fixed',
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
              maxHeight: 'min(74dvh, 520px)',
              zIndex: 150,
            }}
            className="rounded-lg border border-slate-300 bg-white shadow-2xl flex flex-col overflow-hidden text-slate-900"
          >
            {/* Header + optional book switcher */}
            <div className="px-3 py-2.5 bg-[#f8f9fa] border-b border-slate-200 space-y-2 shrink-0">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#185abd]">
                  Class {activeBook.classLevel} · {activeBook.subject}
                </p>
                <p className="text-xs font-bold text-slate-900 truncate mt-0.5">
                  {activeBook.bookName}
                </p>
                <p className="text-[10.5px] text-slate-500">
                  Click an exercise, question, or part to open it directly on the board.
                </p>
              </div>
              {books.length > 1 && (
                <select
                  aria-label="Select extracted book"
                  value={activeBook.id}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setLocalBookId(nextId);
                    onSelectBookId?.(nextId);
                    const nextBook = books.find((b) => b.id === nextId);
                    setExpandedChapterIds(
                      new Set(nextBook?.chapters[0] ? [nextBook.chapters[0].id] : []),
                    );
                    setExpandedExerciseIds(new Set());
                  }}
                  className="w-full h-7 px-2 rounded border border-slate-300 bg-white text-[11px] font-medium text-slate-800"
                >
                  {books.map((bk) => (
                    <option key={bk.id} value={bk.id}>
                      Class {bk.classLevel} – {bk.bookName}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Expandable Chapter, Exercise & Question/Part List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {activeBook.chapters.map((ch) => {
                const isExpanded = expandedChapterIds.has(ch.id);
                const chDir = containsUrduText(ch.title) ? 'rtl' : 'ltr';
                return (
                  <div key={ch.id}>
                    <button
                      type="button"
                      onClick={() => toggleChapter(ch.id)}
                      aria-expanded={isExpanded}
                      className={`w-full px-3 py-2 text-left flex items-start gap-2 transition-colors ${
                        isExpanded ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      {isExpanded ? (
                        <ChevronDown
                          className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#185abd]"
                          aria-hidden="true"
                        />
                      ) : (
                        <ChevronRight
                          className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400"
                          aria-hidden="true"
                        />
                      )}
                      <FolderOpen
                        className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                          isExpanded ? 'text-[#185abd]' : 'text-amber-600'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1" dir={chDir}>
                        <p className="text-xs font-bold text-slate-900 leading-snug break-words">
                          Chapter {ch.chapterNumber}: {ch.title}
                        </p>
                        <p className="text-[10px] text-slate-500 tabular-nums mt-0.5" dir="ltr">
                          {ch.exercises.length} exercise{ch.exercises.length === 1 ? '' : 's'}
                          {ch.examples.length > 0 ? ` · ${ch.examples.length} examples` : ''}
                        </p>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="bg-[#faf9f8] border-t border-slate-100 py-1.5 px-2 pl-6 space-y-1">
                        {ch.exercises.length === 0 && ch.examples.length === 0 && (
                          <p className="text-[11px] text-slate-500 py-1 pl-2">
                            No exercises found in this chapter.
                          </p>
                        )}

                        {ch.exercises.map((ex) => {
                          const exExpanded = expandedExerciseIds.has(ex.id);
                          const qCount = ex.questions.length;
                          return (
                            <div
                              key={ex.id}
                              className="rounded-md bg-white border border-slate-200 overflow-hidden"
                            >
                              <div className="flex items-stretch">
                                <button
                                  type="button"
                                  onClick={() => toggleExercise(ex.id)}
                                  disabled={qCount === 0}
                                  aria-expanded={exExpanded}
                                  aria-label={`${exExpanded ? 'Hide' : 'Show'} questions in ${ex.title}`}
                                  className="px-1.5 py-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#185abd] disabled:opacity-35 shrink-0 border-r border-slate-100"
                                >
                                  {exExpanded ? (
                                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                                  ) : (
                                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  disabled={qCount === 0}
                                  data-testid={`dropdown-exercise-${ch.chapterNumber}-${ex.number}`}
                                  onClick={() => handleSelectExercise(ch, ex)}
                                  className="flex-1 min-w-0 px-2 py-1.5 hover:bg-[#185abd] hover:text-white text-left text-[11.5px] font-semibold text-slate-800 flex items-center justify-between gap-2 transition-colors disabled:opacity-50 group"
                                >
                                  <span className="truncate flex items-center gap-1.5">
                                    <ListOrdered
                                      className="w-3.5 h-3.5 text-[#185abd] group-hover:text-white shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span className="truncate">{ex.title}</span>
                                  </span>
                                  <span className="text-[10px] font-bold text-slate-500 group-hover:text-blue-100 tabular-nums shrink-0">
                                    {qCount} Q
                                  </span>
                                </button>
                              </div>

                              {exExpanded && ex.questions.length > 0 && (
                                <div className="bg-slate-50/80 border-t border-slate-200/80 divide-y divide-slate-100">
                                  {ex.questions.map((q, qIdx) => {
                                    const qLabel = parseQuestionPartLabel(q.number, qIdx).parentLabel;
                                    const hasParts = q.parts.length > 0;
                                    return (
                                      <div key={q.id}>
                                        <button
                                          type="button"
                                          role="menuitem"
                                          onClick={() => handleSelectQuestion(ch, ex, q)}
                                          className="w-full px-2.5 py-1.5 text-left hover:bg-blue-50 flex items-center gap-1.5 text-[11px] text-slate-800 transition-colors"
                                        >
                                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-white text-[10px] font-bold shrink-0 tabular-nums leading-none">
                                            {qLabel}
                                          </span>
                                          <span className="min-w-0 flex-1 truncate font-medium">
                                            {q.statement || (hasParts ? `${q.parts.length} parts` : qLabel)}
                                          </span>
                                          {hasParts && (
                                            <span className="text-[9.5px] font-semibold text-slate-500 shrink-0 tabular-nums">
                                              {q.parts.length}p
                                            </span>
                                          )}
                                        </button>

                                        {hasParts && (
                                          <div className="ml-4 pl-2 border-l-2 border-blue-200 divide-y divide-slate-100 bg-white">
                                            {q.parts.map((part) => {
                                              const partDisplay = parseQuestionPartLabel(
                                                `${q.number} ${part.label}`,
                                                qIdx,
                                              ).displayLabel;
                                              return (
                                                <button
                                                  key={part.id}
                                                  type="button"
                                                  role="menuitem"
                                                  onClick={() =>
                                                    handleSelectQuestion(ch, ex, q, part)
                                                  }
                                                  className="w-full px-2 py-1 text-left hover:bg-blue-50 flex items-center gap-1.5 text-[10.5px] text-slate-700 transition-colors"
                                                >
                                                  <span className="px-1 py-0.5 rounded bg-blue-50 text-[#185abd] border border-blue-200 text-[10px] font-bold shrink-0 tabular-nums leading-none">
                                                    {partDisplay}
                                                  </span>
                                                  <span className="min-w-0 flex-1 truncate">
                                                    {part.text}
                                                  </span>
                                                </button>
                                              );
                                            })}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {ch.examples.length > 0 && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => handleSelectExamples(ch)}
                            className="w-full px-2.5 py-1.5 rounded-md bg-amber-50/70 hover:bg-amber-100 border border-amber-200/80 text-left text-[11px] font-semibold text-amber-900 flex items-center justify-between gap-2 transition-colors"
                          >
                            <span className="truncate flex items-center gap-1.5">
                              <Sparkles
                                className="w-3 h-3 text-amber-600 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Solved Examples</span>
                            </span>
                            <span className="text-[10px] font-bold text-amber-800 tabular-nums shrink-0">
                              {ch.examples.length}
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
