import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  ChevronRight,
  FileUp,
  FolderOpen,
  GraduationCap,
  Lightbulb,
  Loader2,
  Play,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  BookChapterGroup,
  BookExampleItem,
  BookExerciseItem,
  BookQuestionItem,
  BookQuestionPart,
  ExtractedBookRecord,
  MathSolution,
} from '../types/math';
import {
  bookExampleToBoardSolution,
  bookQuestionPartToBoardSolution,
  bookQuestionWithPartsToBoardSolutions,
  buildLessonBoardSolutions,
  extractFullBookFromPdfFile,
  formatExerciseNumberLabel,
  groupBookIntoChapters,
  parseQuestionParts,
} from '../utils/bookExtractor';
import { MathText } from './MathText';

interface BookLibraryPanelProps {
  selectedClass: number;
  books: ExtractedBookRecord[];
  onOpenClassPicker: () => void;
  onAddBook: (book: ExtractedBookRecord) => void;
  onDeleteBook: (bookId: string) => void;
  onLoadSolutions: (
    solutions: MathSolution[],
    startIndex?: number,
    sourceLabel?: string | null,
    showList?: boolean,
  ) => void;
}

export function BookLibraryPanel({
  selectedClass,
  books,
  onOpenClassPicker,
  onAddBook,
  onDeleteBook,
  onLoadSolutions,
}: BookLibraryPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedBookId, setSelectedBookId] = useState<string>(books[0]?.id || '');
  const [selectedChapterKey, setSelectedChapterKey] = useState<string | null>(null);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [showExamplesOpen, setShowExamplesOpen] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [extracting, setExtracting] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string>('');
  const [progressPct, setProgressPct] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeBook = useMemo(() => {
    if (books.length === 0) return null;
    return books.find((b) => b.id === selectedBookId) || books[0];
  }, [books, selectedBookId]);

  const chapters: BookChapterGroup[] = useMemo(() => {
    if (!activeBook) return [];
    return groupBookIntoChapters(activeBook);
  }, [activeBook]);

  const activeChapter: BookChapterGroup | null = useMemo(() => {
    if (!selectedChapterKey) return null;
    return chapters.find((ch) => ch.chapterKey === selectedChapterKey) || null;
  }, [chapters, selectedChapterKey]);

  const activeExercise: BookExerciseItem | null = useMemo(() => {
    if (!activeChapter || !selectedExerciseId) return null;
    return activeChapter.exercises.find((ex) => ex.id === selectedExerciseId) || null;
  }, [activeChapter, selectedExerciseId]);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const matchingChapters = useMemo(() => {
    if (!normalizedSearch) return chapters;
    return chapters.filter((ch) => {
      if (ch.fullTitle.toLowerCase().includes(normalizedSearch) || ch.chapterName.toLowerCase().includes(normalizedSearch)) {
        return true;
      }
      return ch.exercises.some(
        (ex) =>
          ex.exercise.toLowerCase().includes(normalizedSearch) ||
          ex.questions.some((q) => q.text.toLowerCase().includes(normalizedSearch)),
      );
    });
  }, [chapters, normalizedSearch]);

  const matchingExercises = useMemo(() => {
    if (!activeChapter) return [];
    if (!normalizedSearch) return activeChapter.exercises;
    return activeChapter.exercises.filter((ex) => {
      if (ex.exercise.toLowerCase().includes(normalizedSearch)) return true;
      return ex.questions.some((q) => q.text.toLowerCase().includes(normalizedSearch));
    });
  }, [activeChapter, normalizedSearch]);

  const handleSelectBook = (bookId: string) => {
    setSelectedBookId(bookId);
    setSelectedChapterKey(null);
    setSelectedExerciseId(null);
    setSearchQuery('');
  };

  const handleSelectChapter = (chapterKey: string) => {
    setSelectedChapterKey(chapterKey);
    setSelectedExerciseId(null);
    setSearchQuery('');
  };

  const handleSelectExercise = (exerciseId: string) => {
    setSelectedExerciseId(exerciseId);
    setShowExamplesOpen(true);
    setSearchQuery('');
  };

  const handleUploadPdf = async (file: File | undefined) => {
    if (!file) return;
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
      setErrorMsg('Please choose a PDF textbook file (.pdf).');
      return;
    }
    const classLevel = selectedClass >= 1 && selectedClass <= 12 ? selectedClass : 1;
    setErrorMsg(null);
    setExtracting(true);
    setProgressText('Starting PDF extraction…');
    setProgressPct(4);
    try {
      const extracted = await extractFullBookFromPdfFile(file, classLevel, (status, pct) => {
        setProgressText(status);
        setProgressPct(pct);
      });
      if (extracted.exercises.length === 0) {
        setErrorMsg(
          'No chapters or exercises were detected in this PDF. Try a clearer text-based math book PDF.',
        );
        return;
      }
      onAddBook(extracted);
      setSelectedBookId(extracted.id);
      setSelectedChapterKey(null);
      setSelectedExerciseId(null);
      setSearchQuery('');
    } catch {
      setErrorMsg('Could not read this PDF file. Please make sure it is not password-protected.');
    } finally {
      setExtracting(false);
      setProgressText('');
      setProgressPct(0);
    }
  };

  const handleLoadFullLesson = (ex: BookExerciseItem) => {
    if (!activeBook) return;
    const lesson = buildLessonBoardSolutions(ex, activeBook.classLevel);
    if (lesson.length === 0) return;
    const exNum = formatExerciseNumberLabel(ex.exercise);
    onLoadSolutions(
      lesson,
      0,
      `${activeBook.title} · ${exNum} (Examples → Exercise)`,
      true,
    );
  };

  const handleLoadExamplesOnly = (ex: BookExerciseItem) => {
    if (!activeBook || ex.relatedExamples.length === 0) return;
    const exNum = formatExerciseNumberLabel(ex.exercise);
    const list = ex.relatedExamples.map((eg) =>
      bookExampleToBoardSolution(eg, exNum, ex.chapter, activeBook.classLevel),
    );
    onLoadSolutions(list, 0, `${exNum} — Related Examples`, true);
  };

  const handleLoadSingleExample = (ex: BookExerciseItem, eg: BookExampleItem) => {
    if (!activeBook) return;
    const exNum = formatExerciseNumberLabel(ex.exercise);
    const sol = bookExampleToBoardSolution(eg, exNum, ex.chapter, activeBook.classLevel);
    onLoadSolutions([sol], 0, `${exNum} · ${eg.label}`, false);
  };

  const handleLoadQuestion = (ex: BookExerciseItem, q: BookQuestionItem) => {
    if (!activeBook) return;
    const exNum = formatExerciseNumberLabel(ex.exercise);
    const solutions = bookQuestionWithPartsToBoardSolutions(
      q,
      exNum,
      ex.chapter,
      activeBook.classLevel,
    );
    const showList = solutions.length > 1;
    onLoadSolutions(solutions, 0, `${exNum} · ${q.questionNumber}`, showList);
  };

  const handleLoadQuestionPart = (
    ex: BookExerciseItem,
    q: BookQuestionItem,
    part: BookQuestionPart,
  ) => {
    if (!activeBook) return;
    const exNum = formatExerciseNumberLabel(ex.exercise);
    const sol = bookQuestionPartToBoardSolution(
      q,
      part,
      exNum,
      ex.chapter,
      activeBook.classLevel,
    );
    onLoadSolutions([sol], 0, `${exNum} · ${q.questionNumber} ${part.partLabel}`, false);
  };

  return (
    <div className="space-y-4">
      {/* Header & Class Picker Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-[#185abd] shrink-0" aria-hidden="true" />
              <span>My Book (PDF)</span>
            </h2>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Book → Chapters → Exercises → Questions &amp; Parts. Tap any question to show on board.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenClassPicker}
            data-testid="book-panel-class-btn"
            className="px-2.5 py-1.5 rounded-sm bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#185abd] text-[11px] font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
          >
            <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{selectedClass >= 1 ? `Class ${selectedClass}` : 'Select Class'}</span>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          data-testid="book-pdf-file-input"
          onChange={(e) => {
            void handleUploadPdf(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          data-testid="upload-book-pdf-btn"
          disabled={extracting}
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-2.5 px-4 rounded-lg border-2 border-dashed border-[#185abd]/40 bg-blue-50/50 hover:bg-blue-50 hover:border-[#185abd] text-[#185abd] text-xs font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
        >
          {extracting ? (
            <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
          ) : (
            <FileUp className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>
            {extracting
              ? progressText || 'Extracting book PDF…'
              : `Upload Full Book PDF (Class ${selectedClass >= 1 ? selectedClass : 1})`}
          </span>
        </button>

        {extracting && (
          <div className="space-y-1">
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-[#185abd] transition-all duration-300"
                style={{ width: `${Math.max(4, Math.min(100, progressPct))}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 text-right tabular-nums">{progressPct}%</p>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-sm bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Saved Books Shelf */}
      {books.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
            Saved Books ({books.length})
          </h3>
          <div className="space-y-1.5 max-h-36 overflow-y-auto">
            {books.map((b) => {
              const active = activeBook?.id === b.id;
              return (
                <div
                  key={b.id}
                  className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 transition-colors ${
                    active
                      ? 'bg-blue-50 border-[#185abd]/50'
                      : 'bg-slate-50/70 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectBook(b.id)}
                    className="flex-1 text-left min-w-0"
                  >
                    <p className="text-xs font-bold text-slate-900 truncate">{b.title}</p>
                    <p className="text-[10.5px] text-slate-500 truncate">
                      Class {b.classLevel} · {b.chapters.length} chapter{b.chapters.length === 1 ? '' : 's'} ·{' '}
                      {b.exercises.length} exercise{b.exercises.length === 1 ? '' : 's'}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteBook(b.id)}
                    aria-label={`Delete ${b.title}`}
                    className="p-1.5 rounded-sm text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Drill-down Navigator: Chapters -> Exercises -> Questions & Parts */}
      {activeBook && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          {/* Active Book Breadcrumb Header */}
          <div className="px-3.5 py-3 bg-[#f8f9fa] border-b border-slate-200 space-y-2">
            <div className="flex flex-wrap items-center gap-1 text-[11px] font-semibold">
              <button
                type="button"
                data-testid="book-crumb-chapters"
                onClick={() => {
                  setSelectedChapterKey(null);
                  setSelectedExerciseId(null);
                  setSearchQuery('');
                }}
                className={`hover:underline ${
                  !activeChapter ? 'text-slate-900 font-bold' : 'text-[#185abd]'
                }`}
              >
                Chapters ({chapters.length})
              </button>
              {activeChapter && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    data-testid="book-crumb-exercises"
                    onClick={() => {
                      setSelectedExerciseId(null);
                      setSearchQuery('');
                    }}
                    className={`truncate max-w-[140px] hover:underline ${
                      !activeExercise ? 'text-slate-900 font-bold' : 'text-[#185abd]'
                    }`}
                    title={activeChapter.fullTitle}
                  >
                    {activeChapter.chapterLabel}
                  </button>
                </>
              )}
              {activeExercise && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="text-slate-900 font-bold truncate">
                    {formatExerciseNumberLabel(activeExercise.exercise)}
                  </span>
                </>
              )}
            </div>

            {!activeExercise && (
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={activeChapter ? 'Search exercise number…' : 'Search chapter name…'}
                  className="w-full h-8 pl-8 pr-3 rounded-sm border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#185abd]/25 focus:border-[#185abd]"
                />
              </div>
            )}
          </div>

          {/* LEVEL 1: CHAPTERS LIST (with Chapter Name) */}
          {!activeChapter && (
            <div className="divide-y divide-slate-100" data-testid="book-chapters-list">
              {matchingChapters.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No chapters match your search.
                </div>
              ) : (
                matchingChapters.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    data-testid={`book-chapter-item-${ch.id}`}
                    onClick={() => handleSelectChapter(ch.chapterKey)}
                    className="w-full px-3.5 py-3 text-left hover:bg-blue-50/50 transition-colors flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-md bg-blue-50 border border-blue-200 text-[#185abd] inline-flex items-center justify-center shrink-0 mt-0.5">
                        <FolderOpen className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[10.5px] font-bold uppercase tracking-wide text-[#185abd]">
                          {ch.chapterLabel}
                        </p>
                        <p className="text-xs font-bold text-slate-900 leading-snug break-words">
                          {ch.chapterName}
                        </p>
                        <p className="text-[10.5px] text-slate-500 mt-0.5 tabular-nums">
                          {ch.exercises.length} exercise{ch.exercises.length === 1 ? '' : 's'} ·{' '}
                          {ch.totalQuestions} question{ch.totalQuestions === 1 ? '' : 's'}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  </button>
                ))
              )}
            </div>
          )}

          {/* LEVEL 2: EXERCISES LIST ONLY (with Exercise Number) */}
          {activeChapter && !activeExercise && (
            <div data-testid="book-exercises-list">
              <div className="px-3.5 py-2.5 bg-blue-50/50 border-b border-blue-100 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#185abd]">
                    {activeChapter.chapterLabel}
                  </p>
                  <h3 className="text-xs font-bold text-slate-900 truncate">
                    {activeChapter.chapterName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedChapterKey(null);
                    setSearchQuery('');
                  }}
                  className="px-2 py-1 rounded border border-blue-200 bg-white hover:bg-blue-50 text-[#185abd] text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0"
                >
                  <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                  <span>Chapters</span>
                </button>
              </div>

              {matchingExercises.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No exercises match your search.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {matchingExercises.map((ex) => {
                    const exNumber = formatExerciseNumberLabel(ex.exercise);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        data-testid={`book-exercise-item-${ex.id}`}
                        onClick={() => handleSelectExercise(ex.id)}
                        className="w-full px-3.5 py-3 text-left hover:bg-blue-50/50 transition-colors flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 truncate">{exNumber}</h4>
                          <p className="text-[10.5px] text-slate-500 mt-0.5 tabular-nums">
                            {ex.questions.length} question{ex.questions.length === 1 ? '' : 's'}
                            {ex.relatedExamples.length > 0
                              ? ` · ${ex.relatedExamples.length} example${ex.relatedExamples.length === 1 ? '' : 's'}`
                              : ''}
                            {ex.pageNumber ? ` · p.${ex.pageNumber}` : ''}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* LEVEL 3: QUESTIONS & PARTS OF SELECTED EXERCISE */}
          {activeChapter && activeExercise && (
            <div className="p-3.5 space-y-3" data-testid="book-questions-view">
              <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold text-[#185abd] truncate">
                    {activeChapter.fullTitle}
                  </p>
                  <h3 className="text-sm font-bold text-slate-900">
                    {formatExerciseNumberLabel(activeExercise.exercise)}
                  </h3>
                  <p className="text-[10.5px] text-slate-500 tabular-nums">
                    {activeExercise.questions.length} question{activeExercise.questions.length === 1 ? '' : 's'}
                    {activeExercise.pageNumber ? ` · Page ${activeExercise.pageNumber}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedExerciseId(null)}
                  className="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0"
                >
                  <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                  <span>Exercises</span>
                </button>
              </div>

              <button
                type="button"
                data-testid="load-examples-then-exercise-btn"
                onClick={() => handleLoadFullLesson(activeExercise)}
                className="w-full py-2 px-3 rounded-sm bg-[#185abd] hover:bg-[#134a9e] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Show Examples First → Exercise on Board</span>
              </button>

              {/* Related Examples Placed BEFORE Exercise Questions */}
              {activeExercise.relatedExamples.length > 0 && (
                <section
                  className="rounded-md border border-amber-200 bg-amber-50/60 p-2.5 space-y-2"
                  aria-label="Related examples"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setShowExamplesOpen((v) => !v)}
                      className="text-[11px] font-bold text-amber-900 inline-flex items-center gap-1.5"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                      <span>Related Examples ({activeExercise.relatedExamples.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadExamplesOnly(activeExercise)}
                      className="text-[10.5px] font-semibold text-amber-900 hover:underline whitespace-nowrap"
                    >
                      All on Board
                    </button>
                  </div>
                  {showExamplesOpen && (
                    <ul className="space-y-1.5">
                      {activeExercise.relatedExamples.map((eg) => (
                        <li key={eg.id}>
                          <button
                            type="button"
                            onClick={() => handleLoadSingleExample(activeExercise, eg)}
                            className="w-full text-left rounded-sm bg-white hover:bg-amber-50 border border-amber-200/80 p-2 text-xs space-y-0.5 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-amber-900">{eg.label}</span>
                              <span className="text-[10px] font-semibold text-[#185abd]">Board →</span>
                            </div>
                            <div className="text-slate-800 leading-snug">
                              <MathText text={eg.question} />
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}

              {/* Questions & All Parts (Click any Question OR Part to show on board) */}
              <section className="space-y-2" aria-label="Exercise questions and parts">
                <h4 className="text-[11px] font-bold text-slate-800 uppercase tracking-wide">
                  Questions &amp; Parts ({activeExercise.questions.length})
                </h4>

                {activeExercise.questions.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    No numbered questions detected under this exercise.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeExercise.questions.map((q) => {
                      const parsed =
                        Array.isArray(q.parts) && q.parts.length > 0
                          ? { stem: parseQuestionParts(q.text, q.id).stem, parts: q.parts }
                          : parseQuestionParts(q.text, q.id);
                      const hasParts = parsed.parts.length > 0;
                      return (
                        <div
                          key={q.id}
                          data-testid={`book-question-card-${q.id}`}
                          className="rounded-md border border-slate-200 bg-[#faf9f8] overflow-hidden"
                        >
                          <button
                            type="button"
                            data-testid={`book-question-btn-${q.id}`}
                            onClick={() => handleLoadQuestion(activeExercise, { ...q, parts: parsed.parts })}
                            className="w-full text-left px-3 py-2.5 hover:bg-blue-50/60 transition-colors flex items-start justify-between gap-2"
                          >
                            <div className="min-w-0 text-xs leading-snug text-slate-900">
                              <span className="inline-block px-1.5 py-0.5 rounded bg-[#185abd] text-white text-[10px] font-bold mr-1.5 align-middle">
                                {q.questionNumber}
                              </span>
                              <span className="align-middle font-medium">
                                <MathText text={hasParts && parsed.stem ? parsed.stem : q.text} />
                              </span>
                            </div>
                            <span className="text-[10.5px] font-semibold text-[#185abd] shrink-0 mt-0.5 whitespace-nowrap">
                              {hasParts ? `All (${parsed.parts.length})` : 'Board →'}
                            </span>
                          </button>

                          {hasParts && (
                            <ul className="border-t border-slate-200 bg-white divide-y divide-slate-100">
                              {parsed.parts.map((part) => (
                                <li key={part.id}>
                                  <button
                                    type="button"
                                    data-testid={`book-part-btn-${part.id}`}
                                    onClick={() => handleLoadQuestionPart(activeExercise, q, part)}
                                    className="w-full text-left pl-6 pr-3 py-2 hover:bg-blue-50/60 transition-colors flex items-start justify-between gap-2 text-xs"
                                  >
                                    <div className="min-w-0 text-slate-800 leading-snug">
                                      <span className="font-bold text-[#185abd] mr-1.5">
                                        {part.partLabel}
                                      </span>
                                      <MathText text={part.text} />
                                    </div>
                                    <span className="text-[10px] font-semibold text-[#185abd] shrink-0 mt-0.5">
                                      Board →
                                    </span>
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}

      {books.length === 0 && !extracting && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 text-center space-y-2">
          <p className="text-xs font-semibold text-slate-800">No book uploaded yet</p>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Pick your class (Class 1 to Class 12) and upload your math textbook PDF. Your book will be organized into Chapters, Exercises, Questions, and Parts.
          </p>
        </div>
      )}
    </div>
  );
}
