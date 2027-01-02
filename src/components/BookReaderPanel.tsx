import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Camera,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  FileDown,
  FileImage,
  FileText,
  FileUp,
  FolderOpen,
  GraduationCap,
  Images,
  ListOrdered,
  Loader2,
  Menu,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BookQuestionType,
  ExtractedReaderBook,
  ReaderChapter,
  ReaderExample,
  ReaderExercise,
  ReaderQuestion,
} from '../types/bookReader';
import type { MathSolution } from '../types/math';
import {
  containsUrduText,
  detectDocumentFileType,
  expandReaderQuestionToBoardSolutions,
  getReaderBookStats,
  readerExampleToBoardSolution,
} from '../utils/bookReaderHelpers';
import { explicitlyRequestsDefinitionsOrExamples } from '../utils/exerciseHelpers';
import {
  downloadExtractedBookText,
  exportExtractedBookToPdf,
  exportExtractedBookToWord,
} from '../utils/bookReaderExport';
import {
  extractEducationalBookFilesBatch,
  extractEducationalBookFromText,
} from '../utils/bookReaderPipeline';
import { formatBookStyleWriting } from '../utils/bookStyleFormat';
import { BookStyleDialog } from './BookStyleDialog';
import { ChapterExerciseDropdown } from './ChapterExerciseDropdown';
import { MathText } from './MathText';

interface BookReaderPanelProps {
  selectedClass: number;
  books: ExtractedReaderBook[];
  initialActiveBookId?: string | null;
  onSaveBook: (book: ExtractedReaderBook) => void;
  onDeleteBook: (bookId: string) => void;
  onChangeClass?: (classLevel: number) => void;
  onOpenClassPicker?: () => void;
  onOpenOnBoard: (
    solutions: MathSolution[],
    sourceLabel: string,
    showList?: boolean,
    initialIndex?: number,
  ) => void;
}

const PAKISTAN_SUBJECTS = [
  'Auto-detect',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'General Science',
  'Computer Science',
  'English',
  'Urdu',
  'Islamiat',
  'Pakistan Studies',
  'Economics',
  'Accounting',
];

type ContentFilter = 'all' | 'examples' | 'exercises' | 'mcq' | 'short_long' | 'blanks_tf' | 'unclear';

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function questionTypeLabel(type: BookQuestionType): string {
  switch (type) {
    case 'mcq':
      return 'MCQ';
    case 'fill_blank':
      return 'Fill in Blank';
    case 'true_false':
      return 'True / False';
    case 'short':
      return 'Short Question';
    case 'long':
      return 'Long Question';
    case 'word_problem':
      return 'Word Problem';
    case 'numerical':
      return 'Numerical';
    case 'practical':
      return 'Practical';
    default:
      return 'Exercise';
  }
}

export function BookReaderPanel({
  selectedClass,
  books,
  initialActiveBookId = null,
  onSaveBook,
  onDeleteBook,
  onChangeClass,
  onOpenClassPicker,
  onOpenOnBoard,
}: BookReaderPanelProps) {
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const wordInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const multiPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [classChoice, setClassChoice] = useState<number>(
    selectedClass >= 1 && selectedClass <= 12 ? selectedClass : 0,
  );
  const [subjectChoice, setSubjectChoice] = useState<string>('Auto-detect');
  const [extracting, setExtracting] = useState(false);
  const [progressStage, setProgressStage] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  const [activeBookId, setActiveBookId] = useState<string | null>(books[0]?.id ?? null);
  const [openChapterIds, setOpenChapterIds] = useState<Set<string>>(() => new Set());
  const [selectedNavChapterId, setSelectedNavChapterId] = useState<string | null>(null);
  const [selectedNavSection, setSelectedNavSection] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<ContentFilter>('all');
  const [bookStyleOpen, setBookStyleOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [pastedTitle, setPastedTitle] = useState('');
  const [pageFrom, setPageFrom] = useState('');
  const [pageTo, setPageTo] = useState('');
  const [uploadClearedView, setUploadClearedView] = useState(false);
  const extractRunIdRef = useRef(0);

  useEffect(() => {
    if (selectedClass >= 1 && selectedClass <= 12) {
      setClassChoice(selectedClass);
    }
  }, [selectedClass]);

  useEffect(() => {
    if (initialActiveBookId && books.some((b) => b.id === initialActiveBookId)) {
      setActiveBookId(initialActiveBookId);
      setUploadClearedView(false);
    }
  }, [initialActiveBookId, books]);

  const activeBook = useMemo(() => {
    if (uploadClearedView && !activeBookId) return null;
    if (activeBookId) {
      return books.find((b) => b.id === activeBookId) || null;
    }
    return books[0] || null;
  }, [books, activeBookId, uploadClearedView]);

  const stats = useMemo(() => (activeBook ? getReaderBookStats(activeBook) : null), [activeBook]);

  const ensureReaderClassSelected = (): boolean => {
    if (classChoice >= 1 && classChoice <= 12) return true;
    setErrorMsg('Please select your class (Class 1 to Class 12) first so extraction and solutions match your class.');
    onOpenClassPicker?.();
    return false;
  };

  const addFilesToQueue = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    // Auto-save the previous active document into My Documents before replacing with the new upload
    if (activeBook) {
      onSaveBook(activeBook);
    }
    // Cancel any previous in-flight extraction and auto-remove previous upload file & view
    extractRunIdRef.current += 1;
    const incoming = Array.from(list);
    const seen = new Set<string>();
    const next: File[] = [];
    for (const file of incoming) {
      const key = `${file.name}::${file.size}::${file.lastModified}`;
      if (!seen.has(key)) {
        seen.add(key);
        next.push(file);
      }
    }
    setExtracting(false);
    setProgressStage('');
    setProgressPct(0);
    setErrorMsg(null);
    setPastedText('');
    setPastedTitle('');
    setPasteOpen(false);
    setPageFrom('');
    setPageTo('');
    setSearchQuery('');
    setFilterMode('all');
    setBookStyleOpen(false);
    setOpenChapterIds(new Set());
    setSelectedNavChapterId(null);
    setSelectedNavSection(null);
    setActiveBookId(null);
    setUploadClearedView(true);
    setQueuedFiles(next);
    if (classChoice < 1 || classChoice > 12) {
      setErrorMsg('Please select your class (Class 1 to Class 12) before extracting.');
      onOpenClassPicker?.();
    }
  };

  const hasQueuedPdf = queuedFiles.some((f) => detectDocumentFileType(f) === 'pdf');

  const handleExtract = async () => {
    if (!ensureReaderClassSelected()) return;
    const hasPaste = pasteOpen && pastedText.trim().length > 0;
    if (queuedFiles.length === 0 && !hasPaste) {
      setErrorMsg('Upload a PDF, Word document, image, photo — or paste textbook text first.');
      return;
    }
    const runId = ++extractRunIdRef.current;
    const filesSnapshot = [...queuedFiles];
    setErrorMsg(null);
    setExtracting(true);
    setProgressStage(hasPaste && filesSnapshot.length === 0 ? 'Reading pasted text…' : 'Reading uploaded files…');
    setProgressPct(4);
    try {
      const fromNum = Number(pageFrom);
      const toNum = Number(pageTo);
      const pageRange =
        hasQueuedPdf && ((Number.isFinite(fromNum) && fromNum >= 1) || (Number.isFinite(toNum) && toNum >= 1))
          ? {
              ...(Number.isFinite(fromNum) && fromNum >= 1 ? { from: Math.floor(fromNum) } : {}),
              ...(Number.isFinite(toNum) && toNum >= 1 ? { to: Math.floor(toNum) } : {}),
            }
          : undefined;

      const rawBooks =
        hasPaste && filesSnapshot.length === 0
          ? [
              await extractEducationalBookFromText(pastedText, {
                bookName: pastedTitle.trim() || undefined,
                classHint: classChoice >= 1 && classChoice <= 12 ? classChoice : undefined,
                subjectHint: subjectChoice !== 'Auto-detect' ? subjectChoice : undefined,
                onProgress: ({ stage, percent }) => {
                  if (runId !== extractRunIdRef.current) return;
                  setProgressStage(stage);
                  setProgressPct(percent);
                },
              }),
            ]
          : await extractEducationalBookFilesBatch(filesSnapshot, {
              classHint: classChoice >= 1 && classChoice <= 12 ? classChoice : undefined,
              subjectHint: subjectChoice !== 'Auto-detect' ? subjectChoice : undefined,
              pageRange,
              onProgress: ({ stage, percent }) => {
                if (runId !== extractRunIdRef.current) return;
                setProgressStage(stage);
                setProgressPct(percent);
              },
            });
      if (runId !== extractRunIdRef.current) return;
      const nonEmptyBooks = rawBooks.filter((b) => b.chapters.length > 0);
      if (nonEmptyBooks.length === 0) {
        setErrorMsg(
          'No solved examples or exercise questions were detected. Try clearer pages, another page range, or paste text directly.',
        );
        return;
      }
      const userAskedTheory =
        hasPaste &&
        filesSnapshot.length === 0 &&
        explicitlyRequestsDefinitionsOrExamples(pastedText);
      const cleanedBooks = nonEmptyBooks.map((book) => {
        const hasAnyExercise = book.chapters.some((ch) =>
          ch.exercises.some((ex) => ex.questions.length > 0),
        );
        return hasAnyExercise && !userAskedTheory
          ? {
              ...book,
              chapters: book.chapters.map((ch) => ({
                ...ch,
                examples: [],
              })),
            }
          : book;
      });
      // Save each file as its own separate book so files never mix into one another
      for (let i = cleanedBooks.length - 1; i >= 0; i--) {
        onSaveBook(cleanedBooks[i]);
      }
      const cleanedResult = cleanedBooks[0];
      setUploadClearedView(false);
      setActiveBookId(cleanedResult.id);
      setOpenChapterIds(new Set(cleanedResult.chapters.slice(0, 2).map((ch) => ch.id)));
      setSelectedNavChapterId(cleanedResult.chapters[0]?.id ?? null);
      setSelectedNavSection(null);
      setQueuedFiles([]);
      setPageFrom('');
      setPageTo('');
      if (hasPaste && filesSnapshot.length === 0) {
        setPastedText('');
        setPastedTitle('');
        setPasteOpen(false);
      }
      setSearchQuery('');
      setFilterMode('all');
      setBookStyleOpen(true);
    } catch (err) {
      if (runId !== extractRunIdRef.current) return;
      setErrorMsg(
        err instanceof Error ? err.message : 'Extraction failed. Please try again.',
      );
    } finally {
      if (runId === extractRunIdRef.current) {
        setExtracting(false);
        setProgressStage('');
        setProgressPct(0);
      }
    }
  };

  const toggleChapterOpen = (chId: string) => {
    setOpenChapterIds((prev) => {
      const next = new Set(prev);
      if (next.has(chId)) next.delete(chId);
      else next.add(chId);
      return next;
    });
  };

  const jumpToChapter = (chId: string, sectionKey?: string) => {
    setSelectedNavChapterId(chId);
    setSelectedNavSection(sectionKey || null);
    setOpenChapterIds((prev) => {
      const next = new Set(prev);
      next.add(chId);
      return next;
    });
    setMobileNavOpen(false);
    window.setTimeout(() => {
      const elId = sectionKey ? `reader-sec-${sectionKey}` : `reader-ch-${chId}`;
      document.getElementById(elId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleExportPdf = async () => {
    if (!activeBook || exportingPdf) return;
    setExportingPdf(true);
    try {
      await exportExtractedBookToPdf(activeBook);
    } catch {
      setErrorMsg('Could not export PDF. Please try downloading text or Word instead.');
    } finally {
      setExportingPdf(false);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesQuestionFilter = (q: ReaderQuestion): boolean => {
    if (filterMode === 'examples') return false;
    if (filterMode === 'mcq' && q.type !== 'mcq') return false;
    if (filterMode === 'short_long' && q.type !== 'short' && q.type !== 'long') return false;
    if (filterMode === 'blanks_tf' && q.type !== 'fill_blank' && q.type !== 'true_false') return false;
    if (
      filterMode === 'unclear' &&
      !q.unclear &&
      !/\[text unclear/i.test(q.statement) &&
      !q.parts.some((p) => p.unclear || /\[text unclear/i.test(p.text))
    ) {
      return false;
    }
    if (!normalizedQuery) return true;
    const hay = [
      q.number,
      q.statement,
      q.pageRef ? `p.${q.pageRef} page ${q.pageRef}` : '',
      ...(q.options || []),
      ...q.parts.map((p) => `${p.label} ${p.text}`),
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(normalizedQuery);
  };

  const matchesExampleFilter = (eg: ReaderExample): boolean => {
    if (filterMode === 'exercises' || filterMode === 'mcq' || filterMode === 'short_long' || filterMode === 'blanks_tf') {
      return false;
    }
    if (filterMode === 'unclear' && !eg.unclear && !/\[text unclear/i.test(eg.statement)) {
      return false;
    }
    if (!normalizedQuery) return true;
    const hay = `${eg.label} ${eg.statement} ${eg.solution || ''} ${eg.answer || ''} ${eg.pageRef ? `page ${eg.pageRef}` : ''}`.toLowerCase();
    return hay.includes(normalizedQuery);
  };

  const filteredChapters = useMemo<ReaderChapter[]>(() => {
    if (!activeBook) return [];
    return activeBook.chapters
      .map((ch) => {
        const chMatches =
          !normalizedQuery ||
          `chapter ${ch.chapterNumber} ${ch.title}`.toLowerCase().includes(normalizedQuery);
        const examples = ch.examples.filter((eg) =>
          normalizedQuery && chMatches ? true : matchesExampleFilter(eg),
        );
        const exercises: ReaderExercise[] = ch.exercises
          .map((ex) => {
            const exMatches = ex.title.toLowerCase().includes(normalizedQuery);
            const questions = ex.questions.filter((q) =>
              exMatches && filterMode === 'all' ? true : matchesQuestionFilter(q),
            );
            return { ...ex, questions };
          })
          .filter((ex) => ex.questions.length > 0);
        return { ...ch, examples, exercises };
      })
      .filter((ch) => {
        if (filterMode === 'all' && !normalizedQuery) return true;
        return ch.examples.length > 0 || ch.exercises.length > 0;
      });
  }, [activeBook, filterMode, normalizedQuery]);

  const openChapterAllOnBoard = (ch: ReaderChapter) => {
    if (!activeBook) return;
    const exerciseItems: MathSolution[] = ch.exercises.flatMap((ex) =>
      ex.questions.flatMap((q) =>
        expandReaderQuestionToBoardSolutions(q, ch, ex.title, activeBook.classLevel),
      ),
    );
    const items: MathSolution[] =
      exerciseItems.length > 0
        ? exerciseItems
        : ch.examples.map((eg) => readerExampleToBoardSolution(eg, ch, activeBook.classLevel));
    if (items.length === 0) return;
    onOpenOnBoard(items, `Chapter ${ch.chapterNumber}: ${ch.title}`, true);
  };

  const openExerciseAllOnBoard = (ch: ReaderChapter, ex: ReaderExercise) => {
    if (!activeBook) return;
    const items = ex.questions.flatMap((q) =>
      expandReaderQuestionToBoardSolutions(q, ch, ex.title, activeBook.classLevel),
    );
    if (items.length === 0) return;
    onOpenOnBoard(items, `${activeBook.bookName} · ${ex.title}`, true);
  };

  return (
    <div
      className="w-full h-full flex flex-col bg-[#f3f2f1] overflow-hidden relative"
      data-testid="book-reader-workspace"
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
          if (!isDragging) setIsDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target || !e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDragging(false);
        }
      }}
      onDrop={(e) => {
        if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
          e.preventDefault();
          setIsDragging(false);
          addFilesToQueue(e.dataTransfer.files);
        }
      }}
    >
      {isDragging && (
        <div className="absolute inset-0 z-50 bg-[#185abd]/15 backdrop-blur-[1px] border-4 border-dashed border-[#185abd] flex items-center justify-center pointer-events-none">
          <div className="bg-white rounded-xl shadow-xl px-6 py-4 text-center space-y-1 border border-blue-200">
            <FileUp className="w-8 h-8 text-[#185abd] mx-auto" aria-hidden="true" />
            <p className="text-sm font-bold text-slate-900">Drop PDF, Word, images, or photos here</p>
            <p className="text-xs text-slate-500">Replaces any previous upload for chapter &amp; exercise extraction.</p>
          </div>
        </div>
      )}
      {/* Hidden File Inputs */}
      <input
        ref={pdfInputRef}
        type="file"
        accept=".pdf,application/pdf"
        multiple
        className="hidden"
        data-testid="reader-pdf-input"
        onChange={(e) => {
          addFilesToQueue(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={wordInputRef}
        type="file"
        accept=".doc,.docx,.rtf,.txt,.md,.csv,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/rtf,text/*"
        multiple
        className="hidden"
        data-testid="reader-word-input"
        onChange={(e) => {
          addFilesToQueue(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*,.jpg,.jpeg,.png,.webp,.bmp,.gif,.heic,.heif,.tif,.tiff,.avif"
        multiple
        className="hidden"
        data-testid="reader-image-input"
        onChange={(e) => {
          addFilesToQueue(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={multiPhotoInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        data-testid="reader-multiphoto-input"
        onChange={(e) => {
          addFilesToQueue(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        data-testid="reader-camera-input"
        onChange={(e) => {
          addFilesToQueue(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Top Action Ribbon */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 shrink-0 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {activeBook && (
              <button
                type="button"
                onClick={() => setMobileNavOpen((v) => !v)}
                aria-label="Toggle chapter navigation"
                className="lg:hidden h-8 w-8 rounded-md border border-slate-300 bg-white hover:bg-slate-50 inline-flex items-center justify-center shrink-0"
              >
                <Menu className="w-4 h-4 text-slate-700" aria-hidden="true" />
              </button>
            )}
            <BookOpen className="w-4 h-4 text-[#185abd] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h1 className="font-display text-sm font-bold text-slate-900 truncate">
                AI Book Reader &amp; Exercise Extractor
              </h1>
              <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                Pakistan Curriculum (Class 1–12) · English &amp; Urdu · Examples &amp; Exercises Only
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <select
              aria-label="Select class"
              value={classChoice}
              onChange={(e) => {
                const next = Number(e.target.value);
                setClassChoice(next);
                if (next >= 1 && next <= 12) {
                  setErrorMsg(null);
                  onChangeClass?.(next);
                }
              }}
              className={`h-8 px-2 rounded-md border text-[11px] font-semibold focus:outline-none focus:border-[#185abd] ${
                classChoice >= 1 && classChoice <= 12
                  ? 'border-slate-300 bg-white text-slate-800'
                  : 'border-amber-400 bg-amber-50 text-amber-950'
              }`}
            >
              <option value={0} disabled>
                Select Class *
              </option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((lvl) => (
                <option key={lvl} value={lvl}>
                  Class {lvl}
                </option>
              ))}
            </select>
            <select
              aria-label="Select subject"
              value={subjectChoice}
              onChange={(e) => setSubjectChoice(e.target.value)}
              className="h-8 px-2 rounded-md border border-slate-300 bg-white text-[11px] font-semibold text-slate-800 focus:outline-none focus:border-[#185abd]"
            >
              {PAKISTAN_SUBJECTS.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Upload Buttons + Extract Content */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={extracting}
            onClick={() => pdfInputRef.current?.click()}
            data-testid="reader-upload-pdf-btn"
            className="h-8 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-blue-50 hover:border-[#185abd] text-[11px] font-semibold text-slate-800 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <FileUp className="w-3.5 h-3.5 text-[#185abd]" aria-hidden="true" />
            <span>Upload PDF</span>
          </button>

          <button
            type="button"
            disabled={extracting}
            onClick={() => wordInputRef.current?.click()}
            data-testid="reader-upload-word-btn"
            className="h-8 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-blue-50 hover:border-[#185abd] text-[11px] font-semibold text-slate-800 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5 text-indigo-700" aria-hidden="true" />
            <span>Upload Word</span>
          </button>

          <button
            type="button"
            disabled={extracting}
            onClick={() => imageInputRef.current?.click()}
            data-testid="reader-upload-image-btn"
            className="h-8 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-blue-50 hover:border-[#185abd] text-[11px] font-semibold text-slate-800 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <FileImage className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
            <span>Upload Images</span>
          </button>

          <button
            type="button"
            disabled={extracting}
            onClick={() => multiPhotoInputRef.current?.click()}
            data-testid="reader-upload-photos-btn"
            className="h-8 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-blue-50 hover:border-[#185abd] text-[11px] font-semibold text-slate-800 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Images className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
            <span>Multiple Photos</span>
          </button>

          <button
            type="button"
            disabled={extracting}
            onClick={() => cameraInputRef.current?.click()}
            data-testid="reader-scan-pages-btn"
            className="h-8 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-blue-50 hover:border-[#185abd] text-[11px] font-semibold text-slate-800 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Camera className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
            <span>Scan Book Pages</span>
          </button>

          <button
            type="button"
            disabled={extracting}
            onClick={() => setPasteOpen((v) => !v)}
            data-testid="reader-paste-text-btn"
            className={`h-8 px-2.5 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 ${
              pasteOpen
                ? 'bg-blue-50 border-[#185abd] text-[#185abd]'
                : 'border-slate-300 bg-white hover:bg-blue-50 hover:border-[#185abd] text-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
            <span>Paste Text</span>
          </button>

          <button
            type="button"
            disabled={extracting || (queuedFiles.length === 0 && (!pasteOpen || !pastedText.trim()))}
            onClick={() => void handleExtract()}
            data-testid="reader-extract-btn"
            className="h-8 px-3.5 rounded-md bg-[#185abd] hover:bg-[#144ba0] text-white text-[11px] font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50 ml-auto"
          >
            {extracting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{extracting ? 'Extracting…' : 'Extract Content'}</span>
          </button>
        </div>

        {/* Optional Paste Textbook Text Box */}
        {pasteOpen && (
          <div className="pt-2 border-t border-slate-100 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={pastedTitle}
                onChange={(e) => setPastedTitle(e.target.value)}
                placeholder="Book or chapter title (optional)"
                className="flex-1 min-w-[180px] h-7 px-2.5 rounded border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#185abd]"
              />
              <button
                type="button"
                onClick={() => setPasteOpen(false)}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
              >
                Hide
              </button>
            </div>
            <textarea
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              rows={4}
              placeholder="Paste chapter text, solved examples, or exercise questions (English or Urdu)… then click Extract Content."
              data-testid="reader-paste-textarea"
              className="w-full p-2.5 rounded-md border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#185abd] resize-y"
            />
          </div>
        )}

        {/* Queued files strip + optional PDF page range */}
        {queuedFiles.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-100">
            <span className="text-[10.5px] font-bold text-slate-600 uppercase tracking-wide mr-1">
              Ready ({queuedFiles.length}):
            </span>
            {queuedFiles.map((file, idx) => {
              const kind = detectDocumentFileType(file);
              return (
                <span
                  key={`${file.name}-${idx}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[11px] text-slate-800 max-w-[220px]"
                >
                  <span className="text-[9.5px] font-bold uppercase text-[#185abd] shrink-0">
                    {kind}
                  </span>
                  <span className="truncate">{file.name}</span>
                  <span className="text-[10px] text-slate-500 shrink-0 hidden sm:inline">
                    {formatFileSize(file.size)}
                  </span>
                  <button
                    type="button"
                    disabled={extracting}
                    onClick={() => setQueuedFiles((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label={`Remove ${file.name}`}
                    className="text-slate-400 hover:text-red-600 shrink-0"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              );
            })}
            {hasQueuedPdf && (
              <div className="flex items-center gap-1 ml-1 text-[10.5px] text-slate-600">
                <span className="font-semibold">Pages:</span>
                <input
                  type="number"
                  min={1}
                  value={pageFrom}
                  onChange={(e) => setPageFrom(e.target.value)}
                  placeholder="From"
                  aria-label="Start page"
                  className="w-14 h-6 px-1.5 rounded border border-slate-300 bg-white text-[11px] tabular-nums"
                />
                <span>–</span>
                <input
                  type="number"
                  min={1}
                  value={pageTo}
                  onChange={(e) => setPageTo(e.target.value)}
                  placeholder="To"
                  aria-label="End page"
                  className="w-14 h-6 px-1.5 rounded border border-slate-300 bg-white text-[11px] tabular-nums"
                />
              </div>
            )}
            <button
              type="button"
              disabled={extracting}
              onClick={() => {
                setQueuedFiles([]);
                setPageFrom('');
                setPageTo('');
              }}
              className="text-[10.5px] font-semibold text-red-600 hover:underline ml-1"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Progress Bar */}
        {extracting && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-600">
              <span>{progressStage || 'Analyzing textbook…'}</span>
              <span className="tabular-nums font-semibold">{progressPct}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-[#185abd] transition-all duration-300"
                style={{ width: `${Math.max(4, Math.min(100, progressPct))}%` }}
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Main Split Area: Left Chapter Navigation + Right Structured Output */}
      {!activeBook ? (
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex items-center justify-center">
          <div className="max-w-xl w-full bg-white rounded-xl border border-slate-200 p-6 sm:p-8 text-center space-y-4 shadow-xs">
            <span className="w-12 h-12 rounded-xl bg-blue-50 text-[#185abd] inline-flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" aria-hidden="true" />
            </span>
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Upload a Textbook to Extract Examples &amp; Exercises
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Supports Class 1 to Class 12 (Pakistan Curriculum) in English and Urdu. Upload a full PDF, Word (.doc/.docx), scanned PDF, or multiple book page photos—then press <strong>Extract Content</strong>.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-[11px] font-semibold text-slate-700">
              <div className="rounded-md bg-[#faf9f8] border border-slate-200 p-2.5">Solved Examples</div>
              <div className="rounded-md bg-[#faf9f8] border border-slate-200 p-2.5">Exercises &amp; Parts</div>
              <div className="rounded-md bg-[#faf9f8] border border-slate-200 p-2.5">MCQs &amp; Blanks</div>
              <div className="rounded-md bg-[#faf9f8] border border-slate-200 p-2.5">Short &amp; Long Qs</div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                className="h-9 px-4 rounded-md bg-[#185abd] hover:bg-[#144ba0] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <FileUp className="w-4 h-4" aria-hidden="true" />
                <span>Upload PDF Book</span>
              </button>
              <button
                type="button"
                onClick={() => multiPhotoInputRef.current?.click()}
                className="h-9 px-4 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Images className="w-4 h-4 text-amber-700" aria-hidden="true" />
                <span>Upload Book Photos</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex relative overflow-hidden">
          {/* Mobile Overlay Backdrop */}
          {mobileNavOpen && (
            <button
              type="button"
              aria-label="Close chapter navigation"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden fixed inset-0 z-30 bg-slate-900/35"
            />
          )}

          {/* LEFT-SIDE CHAPTER NAVIGATION PANEL */}
          <aside
            aria-label="Chapter navigation"
            className={`${
              mobileNavOpen
                ? 'fixed inset-y-0 left-0 z-40 w-72 shadow-2xl flex'
                : 'hidden lg:flex w-72 shrink-0'
            } flex-col bg-white border-r border-slate-200 overflow-hidden`}
          >
            {/* Book Info Summary */}
            <div className="p-3 border-b border-slate-200 bg-[#f8f9fa] space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-[#185abd] uppercase">
                    <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Class {activeBook.classLevel} · {activeBook.subject}</span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 mt-0.5 leading-snug break-words">
                    {activeBook.bookName}
                  </p>
                  <p className="text-[10.5px] text-slate-500 mt-0.5 tabular-nums">
                    {activeBook.chapters.length} chapter{activeBook.chapters.length === 1 ? '' : 's'}
                    {stats ? ` · ${stats.totalExamples} ex · ${stats.totalQuestions} Qs` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close chapter panel"
                  className="lg:hidden p-1 rounded text-slate-500 hover:bg-slate-200"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {books.length > 1 && (
                <select
                  aria-label="Switch saved book"
                  value={activeBook.id}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setActiveBookId(nextId);
                    const nextBook = books.find((b) => b.id === nextId);
                    setOpenChapterIds(new Set(nextBook?.chapters.slice(0, 2).map((c) => c.id) || []));
                    setSelectedNavChapterId(null);
                    setSelectedNavSection(null);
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

            {/* Chapter Tree */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {activeBook.chapters.map((ch) => {
                const isOpen = openChapterIds.has(ch.id);
                const isSelected = selectedNavChapterId === ch.id;
                const chDir = containsUrduText(ch.title) ? 'rtl' : 'ltr';

                return (
                  <div key={ch.id}>
                    <button
                      type="button"
                      onClick={() => {
                        toggleChapterOpen(ch.id);
                        setSelectedNavChapterId(ch.id);
                        setSelectedNavSection(null);
                        document
                          .getElementById(`reader-ch-${ch.id}`)
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className={`w-full px-3 py-2.5 text-left flex items-start gap-2 transition-colors ${
                        isSelected && !selectedNavSection
                          ? 'bg-blue-50 text-[#185abd]'
                          : 'hover:bg-slate-50 text-slate-900'
                      }`}
                    >
                      {isOpen ? (
                        <ChevronDown className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#185abd]" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                      )}
                      <FolderOpen
                        className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                          isOpen ? 'text-[#185abd]' : 'text-amber-600'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1" dir={chDir}>
                        <p className="text-[11.5px] font-bold leading-snug break-words">
                          Chapter {ch.chapterNumber}: {ch.title}
                        </p>
                        <p className="text-[10px] text-slate-500 tabular-nums mt-0.5" dir="ltr">
                          {ch.examples.length} examples · {ch.exercises.length} exercises
                        </p>
                      </div>
                    </button>

                    {isOpen && (
                      <div className="bg-[#faf9f8] border-t border-slate-100 py-1 pl-7 pr-2 space-y-0.5">
                        {ch.examples.length > 0 && (
                          <button
                            type="button"
                            onClick={() => jumpToChapter(ch.id, `${ch.id}-examples`)}
                            className={`w-full px-2 py-1.5 rounded text-left text-[11px] flex items-center justify-between gap-2 ${
                              selectedNavSection === `${ch.id}-examples`
                                ? 'bg-amber-100 text-amber-900 font-bold'
                                : 'text-slate-700 hover:bg-white'
                            }`}
                          >
                            <span className="truncate flex items-center gap-1.5">
                              <Sparkles className="w-3 h-3 text-amber-600 shrink-0" aria-hidden="true" />
                              <span>Solved Examples</span>
                            </span>
                            <span className="text-[10px] text-slate-500 tabular-nums">
                              {ch.examples.length}
                            </span>
                          </button>
                        )}
                        {ch.exercises.map((ex) => (
                          <button
                            key={ex.id}
                            type="button"
                            onClick={() => jumpToChapter(ch.id, ex.id)}
                            className={`w-full px-2 py-1.5 rounded text-left text-[11px] flex items-center justify-between gap-2 ${
                              selectedNavSection === ex.id
                                ? 'bg-blue-100 text-[#0f4799] font-bold'
                                : 'text-slate-700 hover:bg-white'
                            }`}
                          >
                            <span className="truncate flex items-center gap-1.5">
                              <ListOrdered className="w-3 h-3 text-[#185abd] shrink-0" aria-hidden="true" />
                              <span className="truncate">{ex.title}</span>
                            </span>
                            <span className="text-[10px] text-slate-500 tabular-nums shrink-0">
                              {ex.questions.length}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="p-2.5 border-t border-slate-200 bg-[#f8f9fa]">
              <button
                type="button"
                onClick={() => {
                  onDeleteBook(activeBook.id);
                  const remaining = books.filter((b) => b.id !== activeBook.id);
                  setActiveBookId(remaining[0]?.id ?? null);
                }}
                className="w-full h-8 px-3 rounded border border-red-200 bg-white hover:bg-red-50 text-red-700 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Delete This Book</span>
              </button>
            </div>
          </aside>

          {/* MAIN STRUCTURED OUTPUT */}
          <div className="flex-1 min-w-0 overflow-y-auto p-3 sm:p-5 space-y-4">
            {/* Search, Filters & Export Bar */}
            <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search
                    className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search questions, parts, examples, MCQs, or page…"
                    data-testid="reader-search-input"
                    className="w-full h-8 pl-8 pr-3 rounded-md border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#185abd]"
                  />
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <ChapterExerciseDropdown
                    books={books}
                    activeBookId={activeBook.id}
                    onSelectBookId={(nextId) => {
                      setActiveBookId(nextId);
                      const nextBook = books.find((b) => b.id === nextId);
                      setOpenChapterIds(
                        new Set(nextBook?.chapters.slice(0, 2).map((c) => c.id) || []),
                      );
                      setSelectedNavChapterId(null);
                      setSelectedNavSection(null);
                    }}
                    onOpenOnBoard={onOpenOnBoard}
                    label="Chapters & Exercises"
                    testId="reader-chapter-exercise-dropdown-btn"
                  />
                  <button
                    type="button"
                    onClick={() => setBookStyleOpen(true)}
                    data-testid="reader-book-style-btn"
                    className="h-8 px-2.5 rounded-md bg-[#185abd] hover:bg-[#144ba0] text-[11px] font-bold text-white inline-flex items-center gap-1 shadow-xs"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Book Style View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadExtractedBookText(activeBook)}
                    data-testid="reader-download-txt-btn"
                    className="h-8 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-800 inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    disabled={exportingPdf}
                    onClick={() => void handleExportPdf()}
                    data-testid="reader-export-pdf-btn"
                    className="h-8 px-2.5 rounded-md border border-red-200 bg-red-50/70 hover:bg-red-100 text-[11px] font-bold text-red-800 inline-flex items-center gap-1 disabled:opacity-50"
                  >
                    <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{exportingPdf ? 'Exporting…' : 'Export PDF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportExtractedBookToWord(activeBook)}
                    data-testid="reader-export-word-btn"
                    className="h-8 px-2.5 rounded-md border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[11px] font-bold text-[#185abd] inline-flex items-center gap-1"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Export Word</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1 flex-wrap">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'examples', label: 'Examples' },
                      { id: 'exercises', label: 'Exercises' },
                      { id: 'mcq', label: 'MCQs' },
                      { id: 'short_long', label: 'Short / Long' },
                      { id: 'blanks_tf', label: 'Blanks / T-F' },
                      { id: 'unclear', label: `Unclear (${stats?.unclearCount ?? 0})` },
                    ] as Array<{ id: ContentFilter; label: string }>
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilterMode(tab.id)}
                      className={`h-7 px-2.5 rounded-md text-[11px] font-semibold transition-colors border ${
                        filterMode === tab.id
                          ? 'bg-[#185abd] text-white border-[#185abd]'
                          : 'bg-[#faf9f8] text-slate-700 border-slate-200 hover:bg-blue-50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                {activeBook.chapters.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const allOpen = activeBook.chapters.every((c) => openChapterIds.has(c.id));
                      setOpenChapterIds(
                        allOpen ? new Set() : new Set(activeBook.chapters.map((c) => c.id)),
                      );
                    }}
                    className="h-7 px-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 whitespace-nowrap"
                  >
                    {activeBook.chapters.every((c) => openChapterIds.has(c.id))
                      ? 'Collapse All'
                      : 'Expand All'}
                  </button>
                )}
              </div>
            </div>

            {/* Section 9: BOOK INFORMATION CARD */}
            <section className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-4 py-2.5 bg-[#185abd] text-white flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider">Book Information</h2>
                <span className="text-[10.5px] text-blue-100">
                  {activeBook.usedAi ? 'AI Extracted' : 'Offline Extracted'}
                  {activeBook.usedOcr ? ' · OCR' : ''}
                </span>
              </div>
              <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase">Class</p>
                  <p className="font-bold text-slate-900 mt-0.5">Class {activeBook.classLevel}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase">Subject</p>
                  <p className="font-bold text-slate-900 mt-0.5">{activeBook.subject}</p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-[10px] font-semibold text-slate-500 uppercase">Book Name</p>
                  <p className="font-bold text-slate-900 mt-0.5 break-words">{activeBook.bookName}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase">Total Chapters</p>
                  <p className="font-bold text-[#185abd] mt-0.5 tabular-nums">{activeBook.chapters.length}</p>
                </div>
              </div>
              {activeBook.warnings.length > 0 && (
                <div className="px-4 pb-3 space-y-1">
                  {activeBook.warnings.map((w, idx) => (
                    <div
                      key={idx}
                      className="rounded-md bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[11px] text-amber-900 flex items-start gap-1.5"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Chapters Output */}
            {filteredChapters.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
                No matching examples or questions found. Try clearing your search or filter.
              </div>
            ) : (
              filteredChapters.map((ch) => {
                const isExpanded =
                  openChapterIds.has(ch.id) || Boolean(normalizedQuery) || filterMode !== 'all';
                const chDir = containsUrduText(ch.title) ? 'rtl' : 'ltr';

                return (
                  <section
                    key={ch.id}
                    id={`reader-ch-${ch.id}`}
                    className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs scroll-mt-4"
                  >
                    <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#f8f9fa] border-b border-slate-200">
                      <button
                        type="button"
                        onClick={() => toggleChapterOpen(ch.id)}
                        className="flex-1 min-w-0 flex items-center gap-2 text-left"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-[#185abd] shrink-0" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                        )}
                        <div className="min-w-0 flex-1" dir={chDir}>
                          <h3 className="font-display text-sm font-bold text-[#0f4799] break-words">
                            CHAPTER {ch.chapterNumber}: {ch.title}
                          </h3>
                          <p className="text-[11px] text-slate-500 tabular-nums" dir="ltr">
                            {ch.examples.length} solved example{ch.examples.length === 1 ? '' : 's'} ·{' '}
                            {ch.exercises.length} exercise{ch.exercises.length === 1 ? '' : 's'}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => openChapterAllOnBoard(ch)}
                        className="h-7 px-2.5 rounded border border-blue-200 bg-white hover:bg-blue-50 text-[#185abd] text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        <span>Board</span>
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="p-4 space-y-5">
                        {/* SOLVED EXAMPLES */}
                        {ch.examples.length > 0 && (
                          <div id={`reader-sec-${ch.id}-examples`} className="space-y-2.5 scroll-mt-4">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                              <span>Solved Examples ({ch.examples.length})</span>
                            </h4>
                            <div className="space-y-2">
                              {ch.examples.map((eg) => {
                                const isUrdu = containsUrduText(eg.statement);
                                return (
                                  <div
                                    key={eg.id}
                                    className="rounded-lg border border-amber-200/80 bg-amber-50/40 p-3 space-y-1.5"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-xs font-bold text-amber-900">
                                          {eg.label}
                                        </span>
                                        {eg.pageRef && (
                                          <span className="text-[10px] text-slate-500 tabular-nums">
                                            Page {eg.pageRef}
                                          </span>
                                        )}
                                        {eg.unclear && (
                                          <span className="text-[10px] font-bold text-amber-900 bg-amber-200/80 px-1.5 py-0.5 rounded">
                                            Text unclear
                                          </span>
                                        )}
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onOpenOnBoard(
                                            [readerExampleToBoardSolution(eg, ch, activeBook.classLevel)],
                                            `${ch.title} · ${eg.label}`,
                                            false,
                                          )
                                        }
                                        className="text-[10.5px] font-semibold text-[#185abd] hover:underline shrink-0"
                                      >
                                        Open on Board
                                      </button>
                                    </div>
                                    <button
                                      type="button"
                                      dir={isUrdu ? 'rtl' : 'ltr'}
                                      onClick={() =>
                                        onOpenOnBoard(
                                          [readerExampleToBoardSolution(eg, ch, activeBook.classLevel)],
                                          `${ch.title} · ${eg.label}`,
                                          false,
                                          0,
                                        )
                                      }
                                      title={`Show ${eg.label} on board`}
                                      className="w-full text-left font-serif text-[13px] text-slate-900 leading-relaxed whitespace-pre-line rounded px-1.5 py-1 -mx-1.5 hover:bg-amber-100/70 transition-colors cursor-pointer"
                                    >
                                      <MathText text={formatBookStyleWriting(eg.statement)} />
                                    </button>
                                    {eg.solution && (
                                      <p
                                        dir={isUrdu ? 'rtl' : 'ltr'}
                                        className="font-serif text-[12.5px] text-slate-800 leading-relaxed whitespace-pre-line pt-1 border-t border-amber-200/60"
                                      >
                                        <strong className="font-sans text-[11px] uppercase tracking-wide text-slate-900 mr-1">Solution:</strong>
                                        <MathText text={formatBookStyleWriting(eg.solution)} />
                                      </p>
                                    )}
                                    {eg.answer && (
                                      <p className="font-serif text-[12.5px] font-bold text-emerald-800">
                                        Answer: <MathText text={formatBookStyleWriting(eg.answer)} />
                                      </p>
                                    )}
                                    {eg.diagramNote && (
                                      <p className="font-serif text-[11.5px] italic text-slate-600">
                                        [Diagram: {formatBookStyleWriting(eg.diagramNote)}]
                                      </p>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* EXERCISES */}
                        {ch.exercises.length > 0 && (
                          <div className="space-y-4">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-[#0f4799] flex items-center gap-1.5">
                              <ListOrdered className="w-3.5 h-3.5 text-[#185abd]" aria-hidden="true" />
                              <span>Exercises ({ch.exercises.length})</span>
                            </h4>

                            {ch.exercises.map((ex) => (
                              <div
                                key={ex.id}
                                id={`reader-sec-${ex.id}`}
                                className="rounded-lg border border-slate-200 overflow-hidden scroll-mt-4"
                              >
                                <div className="px-3.5 py-2 bg-[#f3f2f1] border-b border-slate-200 flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-xs font-bold text-slate-900 truncate">
                                      {ex.title}
                                    </span>
                                    {ex.pageRef && (
                                      <span className="text-[10px] text-slate-500 tabular-nums shrink-0">
                                        Page {ex.pageRef}
                                      </span>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => openExerciseAllOnBoard(ch, ex)}
                                    className="text-[10.5px] font-bold text-[#185abd] hover:underline shrink-0"
                                  >
                                    Show all on Board
                                  </button>
                                </div>

                                <div className="divide-y divide-slate-200/80 bg-white">
                                  {ex.questions.map((q) => {
                                    const isUrdu = containsUrduText(q.statement);
                                    const openQuestionOnBoard = (partIdx = 0) => {
                                      const items = expandReaderQuestionToBoardSolutions(
                                        q,
                                        ch,
                                        ex.title,
                                        activeBook.classLevel,
                                      );
                                      onOpenOnBoard(
                                        items,
                                        `${ex.title} · ${q.number}`,
                                        false,
                                        partIdx,
                                      );
                                    };
                                    return (
                                      <div key={q.id} className="p-3.5 space-y-2">
                                        <div className="flex items-start justify-between gap-2">
                                          <button
                                            type="button"
                                            onClick={() => openQuestionOnBoard(0)}
                                            title={`Show ${q.number} on board`}
                                            className="flex items-center gap-2 flex-wrap text-left hover:opacity-80 transition-opacity cursor-pointer"
                                          >
                                            <span className="text-xs font-bold text-[#185abd]">
                                              {q.number}
                                            </span>
                                            {q.type !== 'exercise' && (
                                              <span className="text-[10px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                                                {questionTypeLabel(q.type)}
                                              </span>
                                            )}
                                            {q.pageRef && (
                                              <span className="text-[10px] text-slate-500 tabular-nums">
                                                p. {q.pageRef}
                                              </span>
                                            )}
                                            {q.unclear && (
                                              <span className="text-[10px] font-bold text-amber-900 bg-amber-100 border border-amber-200 px-1.5 py-0.5 rounded">
                                                Text unclear
                                              </span>
                                            )}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => openQuestionOnBoard(0)}
                                            className="text-[10.5px] font-semibold text-[#185abd] hover:underline shrink-0"
                                          >
                                            Board
                                          </button>
                                        </div>

                                        <button
                                          type="button"
                                          dir={isUrdu ? 'rtl' : 'ltr'}
                                          onClick={() => openQuestionOnBoard(0)}
                                          title={`Show ${q.number} on board`}
                                          className="w-full text-left font-serif text-[13px] text-[#c81e1e] font-semibold leading-relaxed whitespace-pre-line rounded px-1.5 py-1 -mx-1.5 hover:bg-rose-50/80 transition-colors cursor-pointer"
                                        >
                                          <MathText text={formatBookStyleWriting(q.statement)} />
                                        </button>

                                        {/* MCQ Options */}
                                        {q.options && q.options.length > 0 && (
                                          <div
                                            dir={isUrdu ? 'rtl' : 'ltr'}
                                            className="pl-3 space-y-1 font-serif text-[12.5px] text-slate-800"
                                          >
                                            {q.options.map((opt, idx) => (
                                              <div key={idx}>
                                                <MathText text={formatBookStyleWriting(opt)} />
                                              </div>
                                            ))}
                                          </div>
                                        )}

                                        {/* Sub-parts (a), (b), (c), (d)... kept together under parent question */}
                                        {q.parts.length > 0 && (
                                          <div
                                            dir={isUrdu ? 'rtl' : 'ltr'}
                                            className="pl-3 space-y-1.5 border-l-2 border-blue-200"
                                          >
                                            {q.parts.map((part, pIdx) => (
                                              <div
                                                key={part.id}
                                                className="flex items-start justify-between gap-2 font-serif text-[12.5px] text-slate-800 rounded px-1.5 py-1 -mx-1.5 hover:bg-blue-50/80 transition-colors"
                                              >
                                                <button
                                                  type="button"
                                                  onClick={() => openQuestionOnBoard(pIdx)}
                                                  title={`Show ${q.number} ${part.label} on board`}
                                                  className="flex-1 min-w-0 text-left leading-relaxed cursor-pointer text-[#c81e1e] font-semibold"
                                                >
                                                  <strong className="font-sans text-[11.5px] text-[#c81e1e] mr-1.5">
                                                    {formatBookStyleWriting(part.label)}
                                                  </strong>
                                                  <MathText text={formatBookStyleWriting(part.text)} />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => openQuestionOnBoard(pIdx)}
                                                  className="text-[10px] font-sans font-semibold text-slate-500 hover:text-[#185abd] shrink-0"
                                                >
                                                  Board
                                                </button>
                                              </div>
                                            ))}
                                          </div>
                                        )}

                                        {q.diagramNote && (
                                          <p className="font-serif text-[11.5px] italic text-slate-600">
                                            [Diagram: {formatBookStyleWriting(q.diagramNote)}]
                                          </p>
                                        )}
                                        {q.answer && (
                                          <p className="font-serif text-[12.5px] font-bold text-[#0b3a82]">
                                            Answer: <MathText text={formatBookStyleWriting(q.answer)} />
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
                      </div>
                    )}
                  </section>
                );
              })
            )}
          </div>
        </div>
      )}

      <BookStyleDialog
        open={bookStyleOpen}
        book={activeBook}
        onClose={() => setBookStyleOpen(false)}
        onOpenOnBoard={onOpenOnBoard}
        onUpdateBook={onSaveBook}
      />
    </div>
  );
}
