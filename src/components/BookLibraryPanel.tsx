import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronRight,
  FileText,
  FileUp,
  FolderOpen,
  GraduationCap,
  ListOrdered,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BookChapterGroup,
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
  extractFullBookFromPdfFile,
  groupBookIntoChapters,
  normalizeBookHierarchy,
  parseQuestionParts,
} from '../utils/bookExtractor';
import { formatBookStyleWriting } from '../utils/bookStyleFormat';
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

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getQuestionParts(q: BookQuestionItem): { stem: string; parts: BookQuestionPart[] } {
  const formattedText = formatBookStyleWriting(q.text);
  const parsed = parseQuestionParts(formattedText, q.id);
  const parts =
    Array.isArray(q.parts) && q.parts.length > 0
      ? q.parts.map((part) => ({ ...part, text: formatBookStyleWriting(part.text) }))
      : parsed.parts;
  const stem = parts.length > 0 && parsed.stem ? parsed.stem : formattedText;
  return { stem, parts };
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
  const [openBookId, setOpenBookId] = useState<string | null>(books[0]?.id ?? null);
  const [openChapterKey, setOpenChapterKey] = useState<string | null>(null);
  const [previewExerciseId, setPreviewExerciseId] = useState<string | null>(null);
  const [activeExerciseId, setActiveExerciseId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'chapter' | 'exercise'>('chapter');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPdfFile, setSelectedPdfFile] = useState<File | null>(null);
  const [extracting, setExtracting] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string>('');
  const [progressPct, setProgressPct] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  // Keep every book (including previously saved books) structured cleanly into
  // Chapter (with name) -> Exercise (with number) -> Questions & Parts.
  const structuredBooks = useMemo(
    () => books.map((book) => normalizeBookHierarchy(book).book),
    [books],
  );

  const bookChapterMap = useMemo(() => {
    const map = new Map<string, BookChapterGroup[]>();
    for (const book of structuredBooks) {
      map.set(book.id, groupBookIntoChapters(book));
    }
    return map;
  }, [structuredBooks]);

  const handleToggleBook = (bookId: string) => {
    if (openBookId === bookId) {
      setOpenBookId(null);
      setOpenChapterKey(null);
      setPreviewExerciseId(null);
    } else {
      setOpenBookId(bookId);
      setOpenChapterKey(null);
      setPreviewExerciseId(null);
    }
  };

  const handleToggleChapter = (chapterCompoundKey: string) => {
    setOpenChapterKey((prev) => (prev === chapterCompoundKey ? null : chapterCompoundKey));
    setPreviewExerciseId(null);
  };

  const handleSelectPdfFile = (file: File | undefined) => {
    if (!file) return;
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
      setErrorMsg('Please choose a PDF textbook file (.pdf).');
      return;
    }
    setErrorMsg(null);
    setSelectedPdfFile(file);
  };

  const handleExtractSelectedPdf = async () => {
    if (!selectedPdfFile || extracting) return;
    const classLevel = selectedClass >= 1 && selectedClass <= 12 ? selectedClass : 1;
    setErrorMsg(null);
    setExtracting(true);
    setProgressText('Starting book-style extraction…');
    setProgressPct(4);
    try {
      const extracted = await extractFullBookFromPdfFile(
        selectedPdfFile,
        classLevel,
        (status, pct) => {
          setProgressText(status);
          setProgressPct(pct);
        },
      );
      if (extracted.exercises.length === 0) {
        setErrorMsg(
          'No chapters, exercises, or questions were detected in this PDF. Try a clearer text-based math book PDF.',
        );
        return;
      }
      onAddBook(extracted);
      setOpenBookId(extracted.id);
      setOpenChapterKey(null);
      setPreviewExerciseId(null);
      setActiveExerciseId(null);
      setSearchQuery('');
      setSelectedPdfFile(null);
    } catch {
      setErrorMsg('Could not read this PDF file. Please make sure it is not password-protected.');
    } finally {
      setExtracting(false);
      setProgressText('');
      setProgressPct(0);
    }
  };

  const handleShowExerciseOnBoard = (book: ExtractedBookRecord, exercise: BookExerciseItem) => {
    const questionItems = exercise.questions.flatMap((q) =>
      bookQuestionWithPartsToBoardSolutions(q, exercise.exercise, exercise.chapter, book.classLevel),
    );
    const items =
      questionItems.length > 0
        ? questionItems
        : exercise.relatedExamples.map((eg) =>
            bookExampleToBoardSolution(eg, exercise.exercise, exercise.chapter, book.classLevel),
          );
    if (items.length === 0) return;
    setActiveExerciseId(exercise.id);
    onLoadSolutions(items, 0, `${book.title} · ${exercise.exercise}`, true);
  };

  const handleShowExamplesOnBoard = (book: ExtractedBookRecord, exercise: BookExerciseItem) => {
    if (exercise.relatedExamples.length === 0) return;
    const items = exercise.relatedExamples.map((eg) =>
      bookExampleToBoardSolution(eg, exercise.exercise, exercise.chapter, book.classLevel),
    );
    setActiveExerciseId(exercise.id);
    onLoadSolutions(items, 0, `${book.title} · ${exercise.exercise} Examples`, true);
  };

  const handleLoadQuestion = (
    book: ExtractedBookRecord,
    exercise: BookExerciseItem,
    q: BookQuestionItem,
  ) => {
    const items = bookQuestionWithPartsToBoardSolutions(
      q,
      exercise.exercise,
      exercise.chapter,
      book.classLevel,
    );
    if (items.length === 0) return;
    setActiveExerciseId(exercise.id);
    onLoadSolutions(
      items,
      0,
      `${exercise.exercise} · ${q.questionNumber}`,
      items.length > 1,
    );
  };

  const handleLoadPart = (
    book: ExtractedBookRecord,
    exercise: BookExerciseItem,
    q: BookQuestionItem,
    part: BookQuestionPart,
  ) => {
    const sol = bookQuestionPartToBoardSolution(
      q,
      part,
      exercise.exercise,
      exercise.chapter,
      book.classLevel,
    );
    setActiveExerciseId(exercise.id);
    onLoadSolutions(
      [sol],
      0,
      `${exercise.exercise} · ${q.questionNumber} ${part.partLabel}`,
      false,
    );
  };

  const matchesSearch = (
    book: ExtractedBookRecord,
    ch: BookChapterGroup,
    ex: BookExerciseItem,
  ): boolean => {
    if (!normalizedSearch) return true;
    return (
      book.title.toLowerCase().includes(normalizedSearch) ||
      ch.fullTitle.toLowerCase().includes(normalizedSearch) ||
      ex.exercise.toLowerCase().includes(normalizedSearch) ||
      ex.questions.some(
        (q) =>
          q.text.toLowerCase().includes(normalizedSearch) ||
          (q.parts || []).some((p) => p.text.toLowerCase().includes(normalizedSearch)),
      )
    );
  };

  const filteredBooks = useMemo(() => {
    if (!normalizedSearch) return structuredBooks;
    return structuredBooks.filter((book) => {
      if (book.title.toLowerCase().includes(normalizedSearch)) return true;
      const chs = bookChapterMap.get(book.id) || [];
      return chs.some((ch) =>
        ch.exercises.some((ex) => matchesSearch(book, ch, ex)),
      );
    });
  }, [structuredBooks, bookChapterMap, normalizedSearch]);

  const renderExerciseRow = (
    book: ExtractedBookRecord,
    exercise: BookExerciseItem,
    chapterSubtitle?: string,
  ) => {
    const isActiveOnBoard = activeExerciseId === exercise.id;
    const isPreviewOpen = previewExerciseId === exercise.id;
    const exPartsCount = exercise.questions.reduce(
      (sum, q) => sum + getQuestionParts(q).parts.length,
      0,
    );

    return (
      <div key={exercise.id}>
        <div
          className={`flex items-center gap-1 pr-2 transition-colors ${
            isActiveOnBoard
              ? 'bg-emerald-50 border-l-4 border-l-emerald-600'
              : 'hover:bg-blue-50/70 border-l-4 border-l-transparent'
          }`}
        >
          <button
            type="button"
            data-testid={`exercise-item-btn-${exercise.id}`}
            onClick={() => handleShowExerciseOnBoard(book, exercise)}
            className="flex-1 min-w-0 px-3 py-2 text-left flex items-center gap-2"
          >
            <ListOrdered
              className={`w-3.5 h-3.5 shrink-0 ${
                isActiveOnBoard ? 'text-emerald-700' : 'text-[#185abd]'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p
                className={`text-xs font-bold truncate ${
                  isActiveOnBoard ? 'text-emerald-900' : 'text-slate-900'
                }`}
              >
                {exercise.exercise}
              </p>
              {chapterSubtitle && (
                <p className="text-[10.5px] text-[#185abd] font-medium truncate">
                  {chapterSubtitle}
                </p>
              )}
              <p className="text-[10.5px] text-slate-500 tabular-nums">
                {[
                  `${exercise.questions.length} question${exercise.questions.length === 1 ? '' : 's'}`,
                  exPartsCount > 0
                    ? `${exPartsCount} part${exPartsCount === 1 ? '' : 's'}`
                    : '',
                  (exercise.pageNumber ?? 0) > 0
                    ? `p. ${exercise.pageNumber}`
                    : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </button>

          {exercise.relatedExamples.length > 0 && (
            <button
              type="button"
              onClick={() => handleShowExamplesOnBoard(book, exercise)}
              title={`Show ${exercise.relatedExamples.length} related example${exercise.relatedExamples.length === 1 ? '' : 's'} first`}
              className="px-1.5 py-1 rounded text-[10px] font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 inline-flex items-center gap-1 shrink-0"
            >
              <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>{exercise.relatedExamples.length} Ex</span>
            </button>
          )}

          <button
            type="button"
            data-testid={`exercise-expand-btn-${exercise.id}`}
            onClick={() =>
              setPreviewExerciseId(isPreviewOpen ? null : exercise.id)
            }
            aria-label={`${isPreviewOpen ? 'Hide' : 'Show'} questions and parts of ${exercise.exercise}`}
            className="p-1.5 rounded text-slate-500 hover:text-[#185abd] hover:bg-white shrink-0"
          >
            {isPreviewOpen ? (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* QUESTIONS & PARTS */}
        {isPreviewOpen && (
          <div
            className="bg-white border-t border-slate-200 px-3 py-2 space-y-2"
            data-testid={`exercise-questions-${exercise.id}`}
          >
            {exercise.questions.length === 0 ? (
              <p className="text-[11px] text-slate-500">
                No questions found under {exercise.exercise}.
              </p>
            ) : (
              exercise.questions.map((q) => {
                const { stem, parts } = getQuestionParts(q);
                return (
                  <div
                    key={q.id}
                    className="rounded border border-slate-200 bg-[#faf9f8] overflow-hidden"
                  >
                    <button
                      type="button"
                      data-testid={`question-item-btn-${q.id}`}
                      onClick={() => handleLoadQuestion(book, exercise, q)}
                      className="w-full text-left px-2.5 py-1.5 hover:bg-blue-50/70 text-[11px] text-slate-900 block transition-colors"
                    >
                      <strong className="text-[#185abd] mr-1">
                        {q.questionNumber}.
                      </strong>
                      <MathText text={stem} />
                    </button>

                    {parts.length > 0 && (
                      <div className="border-t border-slate-200/80 bg-white divide-y divide-slate-100 pl-3">
                        {parts.map((part) => (
                          <button
                            key={part.id}
                            type="button"
                            data-testid={`part-item-btn-${part.id}`}
                            onClick={() =>
                              handleLoadPart(book, exercise, q, part)
                            }
                            className="w-full text-left px-2.5 py-1.5 hover:bg-blue-50/70 text-[11px] text-slate-800 block transition-colors"
                          >
                            <strong className="text-indigo-700 mr-1.5">
                              {part.partLabel}
                            </strong>
                            <MathText text={part.text} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header, Class Selector & PDF Upload */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-[#185abd] shrink-0" aria-hidden="true" />
              <span>My Book (PDF)</span>
            </h2>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Choose a PDF book and click Extract to get Chapters, Exercises, Questions, and Parts in book-style writing.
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
            handleSelectPdfFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {selectedPdfFile ? (
          <div className="rounded-lg border border-blue-200 bg-blue-50/60 px-3 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-4 h-4 text-[#185abd] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{selectedPdfFile.name}</p>
                <p className="text-[10.5px] text-slate-600 tabular-nums">
                  {[formatFileSize(selectedPdfFile.size), `Class ${selectedClass >= 1 ? selectedClass : 1}`]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={extracting}
              onClick={() => setSelectedPdfFile(null)}
              aria-label="Remove selected PDF"
              className="p-1 rounded text-slate-500 hover:text-red-600 hover:bg-white shrink-0 disabled:opacity-40"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            data-testid="upload-book-pdf-btn"
            disabled={extracting}
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-2.5 px-4 rounded-lg border-2 border-dashed border-[#185abd]/40 bg-blue-50/50 hover:bg-blue-50 hover:border-[#185abd] text-[#185abd] text-xs font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <FileUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{`Choose Book PDF (Class ${selectedClass >= 1 ? selectedClass : 1})`}</span>
          </button>
        )}

        <div className="flex items-center gap-2">
          {selectedPdfFile && (
            <button
              type="button"
              disabled={extracting}
              onClick={() => fileInputRef.current?.click()}
              className="h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shrink-0 disabled:opacity-50"
            >
              Change PDF
            </button>
          )}
          <button
            type="button"
            data-testid="extract-book-btn"
            disabled={extracting}
            onClick={() => {
              if (selectedPdfFile) {
                void handleExtractSelectedPdf();
              } else {
                fileInputRef.current?.click();
              }
            }}
            className={`flex-1 h-9 px-4 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 ${
              selectedPdfFile
                ? 'bg-[#185abd] hover:bg-[#144ba0] text-white shadow-xs'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            {extracting ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            ) : (
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {extracting
                ? progressText || 'Extracting in book-style writing…'
                : 'Extract'}
            </span>
          </button>
        </div>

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

      {/* Cascading Dropdown Menu: Book -> Chapters -> Exercises -> Questions & Parts */}
      {structuredBooks.length > 0 && (
        <div className="space-y-2.5" data-testid="book-dropdown-library">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chapter, exercise, question, or part…"
              className="w-full h-8 pl-8 pr-3 rounded-md border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#185abd]/25 focus:border-[#185abd]"
            />
          </div>

          {filteredBooks.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-5 text-center text-xs text-slate-500">
              No matching chapter, exercise, or question found.
            </div>
          ) : (
            filteredBooks.map((book) => {
              const allChapters = bookChapterMap.get(book.id) || [];
              const visibleChapters = normalizedSearch
                ? allChapters.filter(
                    (ch) =>
                      book.title.toLowerCase().includes(normalizedSearch) ||
                      ch.fullTitle.toLowerCase().includes(normalizedSearch) ||
                      ch.exercises.some((ex) => matchesSearch(book, ch, ex)),
                  )
                : allChapters;
              const isBookOpen = openBookId === book.id || Boolean(normalizedSearch);
              const totalExercises = allChapters.reduce((sum, ch) => sum + ch.exercises.length, 0);

              return (
                <div
                  key={book.id}
                  data-testid={`book-menu-${book.id}`}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs"
                >
                  {/* LEVEL 1: BOOK DROPDOWN TRIGGER */}
                  <div
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
                      isBookOpen
                        ? 'bg-[#185abd] text-white'
                        : 'bg-[#f8f9fa] hover:bg-blue-50/70 text-slate-900'
                    }`}
                  >
                    <button
                      type="button"
                      data-testid={`book-dropdown-btn-${book.id}`}
                      aria-expanded={isBookOpen}
                      onClick={() => handleToggleBook(book.id)}
                      className="flex-1 min-w-0 flex items-center gap-2 text-left"
                    >
                      {isBookOpen ? (
                        <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-4 h-4 shrink-0 text-slate-500" aria-hidden="true" />
                      )}
                      <BookOpen
                        className={`w-4 h-4 shrink-0 ${isBookOpen ? 'text-white' : 'text-[#185abd]'}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{book.title}</p>
                        <p
                          className={`text-[10.5px] truncate tabular-nums ${
                            isBookOpen ? 'text-blue-100' : 'text-slate-500'
                          }`}
                        >
                          Class {book.classLevel} · {allChapters.length} chapter
                          {allChapters.length === 1 ? '' : 's'} · {totalExercises} exercise
                          {totalExercises === 1 ? '' : 's'}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteBook(book.id);
                        if (openBookId === book.id) {
                          setOpenBookId(null);
                          setOpenChapterKey(null);
                        }
                      }}
                      aria-label={`Delete ${book.title}`}
                      className={`p-1.5 rounded-sm shrink-0 transition-colors ${
                        isBookOpen
                          ? 'text-blue-100 hover:text-white hover:bg-white/15'
                          : 'text-slate-400 hover:text-red-600 hover:bg-red-50'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {/* LEVEL 2: VIEW MODE BUTTONS + CHAPTER-WISE / EXERCISE-WISE LIST */}
                  {isBookOpen && (
                    <div className="border-t border-slate-200">
                      <div
                        role="tablist"
                        aria-label="Browse book mode"
                        className="flex items-center gap-1.5 px-3 py-2 bg-[#f3f2f1] border-b border-slate-200"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={viewMode === 'chapter'}
                          data-testid={`book-chapterwise-btn-${book.id}`}
                          onClick={() => {
                            setViewMode('chapter');
                            setPreviewExerciseId(null);
                          }}
                          className={`flex-1 h-8 px-2.5 rounded-md text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors border ${
                            viewMode === 'chapter'
                              ? 'bg-[#185abd] text-white border-[#185abd] shadow-xs'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50 hover:text-[#185abd]'
                          }`}
                        >
                          <FolderOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Chapter-wise</span>
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={viewMode === 'exercise'}
                          data-testid={`book-exercisewise-btn-${book.id}`}
                          onClick={() => {
                            setViewMode('exercise');
                            setPreviewExerciseId(null);
                          }}
                          className={`flex-1 h-8 px-2.5 rounded-md text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors border ${
                            viewMode === 'exercise'
                              ? 'bg-[#185abd] text-white border-[#185abd] shadow-xs'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50 hover:text-[#185abd]'
                          }`}
                        >
                          <ListOrdered className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Exercise-wise</span>
                        </button>
                      </div>

                      {viewMode === 'exercise' ? (
                        <div
                          data-testid={`book-exercises-dropdown-${book.id}`}
                          className="divide-y divide-slate-200/80 bg-[#faf9f8]"
                        >
                          {(() => {
                            const flatExercises = visibleChapters.flatMap((ch) =>
                              ch.exercises
                                .filter((ex) => matchesSearch(book, ch, ex))
                                .map((ex) => ({ ch, ex })),
                            );
                            if (flatExercises.length === 0) {
                              return (
                                <div className="px-4 py-4 text-xs text-slate-500 bg-white">
                                  No exercises found in this book.
                                </div>
                              );
                            }
                            return flatExercises.map(({ ch, ex }) =>
                              renderExerciseRow(book, ex, `${ch.chapterLabel}: ${ch.chapterName}`),
                            );
                          })()}
                        </div>
                      ) : (
                        <div
                          data-testid={`book-chapters-dropdown-${book.id}`}
                          className="divide-y divide-slate-100"
                        >
                          {visibleChapters.length === 0 ? (
                            <div className="px-4 py-4 text-xs text-slate-500">
                              No chapters found in this book.
                            </div>
                          ) : (
                            visibleChapters.map((ch) => {
                              const compoundKey = `${book.id}::${ch.chapterKey}`;
                              const isChapterOpen =
                                openChapterKey === compoundKey ||
                                (Boolean(normalizedSearch) &&
                                  ch.exercises.some((ex) => matchesSearch(book, ch, ex)));

                              const visibleExercises = ch.exercises.filter((ex) =>
                                matchesSearch(book, ch, ex),
                              );

                              return (
                                <div key={ch.id} data-testid={`chapter-dropdown-${ch.id}`}>
                                  <button
                                    type="button"
                                    data-testid={`chapter-dropdown-btn-${ch.id}`}
                                    aria-expanded={isChapterOpen}
                                    onClick={() => handleToggleChapter(compoundKey)}
                                    className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
                                      isChapterOpen
                                        ? 'bg-blue-50 text-[#185abd]'
                                        : 'bg-white hover:bg-slate-50 text-slate-900'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      {isChapterOpen ? (
                                        <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[#185abd]" aria-hidden="true" />
                                      ) : (
                                        <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                                      )}
                                      <FolderOpen
                                        className={`w-4 h-4 shrink-0 ${
                                          isChapterOpen ? 'text-[#185abd]' : 'text-amber-600'
                                        }`}
                                        aria-hidden="true"
                                      />
                                      <div className="min-w-0">
                                        <p className="text-xs font-bold leading-snug break-words">
                                          {ch.chapterLabel}: {ch.chapterName}
                                        </p>
                                        <p className="text-[10.5px] text-slate-500 tabular-nums">
                                          {[
                                            `${ch.exercises.length} exercise${ch.exercises.length === 1 ? '' : 's'}`,
                                            ch.totalQuestions > 0
                                              ? `${ch.totalQuestions} question${ch.totalQuestions === 1 ? '' : 's'}`
                                              : '',
                                            ch.totalParts > 0
                                              ? `${ch.totalParts} part${ch.totalParts === 1 ? '' : 's'}`
                                              : '',
                                          ]
                                            .filter(Boolean)
                                            .join(' · ')}
                                        </p>
                                      </div>
                                    </div>
                                  </button>

                                  {/* LEVEL 3: EXERCISE LIST */}
                                  {isChapterOpen && (
                                    <div
                                      data-testid={`chapter-exercises-dropdown-${ch.id}`}
                                      className="bg-[#faf9f8] border-t border-slate-100 divide-y divide-slate-200/70 pl-4"
                                    >
                                      {visibleExercises.length === 0 ? (
                                        <p className="px-3 py-2.5 text-[11px] text-slate-500">
                                          No exercises found in this chapter.
                                        </p>
                                      ) : (
                                        visibleExercises.map((exercise) =>
                                          renderExerciseRow(book, exercise),
                                        )
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {books.length === 0 && !extracting && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 text-center space-y-2">
          <p className="text-xs font-semibold text-slate-800">No book uploaded yet</p>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Pick your class (Class 1 to Class 12) and upload your math textbook PDF to extract its Chapters, Exercises, Questions, and Parts.
          </p>
        </div>
      )}
    </div>
  );
}
