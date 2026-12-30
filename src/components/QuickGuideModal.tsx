import { useEffect } from 'react';
import {
  BookOpen,
  Camera,
  CheckSquare,
  Download,
  FileText,
  FolderOpen,
  HelpCircle,
  Keyboard,
  Monitor,
  Smartphone,
  Upload,
  Volume2,
  X,
} from 'lucide-react';

interface QuickGuideModalProps {
  open: boolean;
  onClose: () => void;
  onOpenInstall?: () => void;
}

const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ['Space'], label: 'Reveal next step on board' },
  { keys: ['Shift', 'Space'], label: 'Go back one step' },
  { keys: ['←', '→'], label: 'Previous / next question' },
  { keys: ['A'], label: 'Show all steps of current question' },
  { keys: ['R'], label: 'Replay solution from Step 1' },
  { keys: ['Alt', '1 – 7'], label: 'Switch tabs (Home, Reader, Topics, Practice, Figures, Classroom, Solver)' },
  { keys: ['Ctrl', 'Shift', 'D'], label: 'Open My Documents (private files)' },
  { keys: ['Ctrl', 'E'], label: 'Open Export Sheet (print / save)' },
  { keys: ['?', 'or F1'], label: 'Open this Quick Guide & Shortcuts' },
  { keys: ['Esc'], label: 'Close any open popup or menu' },
];

export function QuickGuideModal({ open, onClose, onOpenInstall }: QuickGuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-guide-title"
      data-testid="quick-guide-modal"
      className="no-print fixed inset-0 z-[150] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#185abd] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-lg bg-white/15 inline-flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="quick-guide-title" className="font-display text-base sm:text-lg font-bold leading-tight">
                Quick Guide &amp; Keyboard Shortcuts
              </h2>
              <p className="text-xs text-white/85">
                Easy tips for using Digi-MBS on Windows &amp; Mobile
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Guide"
            className="w-8 h-8 rounded-lg hover:bg-white/15 text-white inline-flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 text-slate-800">
          {/* Quick workflow summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#185abd]">
                <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>1. Read Any File</span>
              </div>
              <p className="text-[11.5px] text-slate-600 leading-relaxed">
                Upload or drag &amp; drop PDF, MS Word (<code>.docx</code>/<code>.doc</code>), text, or photos.
              </p>
            </div>

            <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>2. Learn &amp; Listen</span>
              </div>
              <p className="text-[11.5px] text-slate-600 leading-relaxed">
                Step through textbook-style solutions on the board and tap <Volume2 className="w-3 h-3 inline mx-0.5" aria-hidden="true" /> <strong>Voice</strong> to hear steps aloud.
              </p>
            </div>

            <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                <FolderOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>3. Private &amp; Saved</span>
              </div>
              <p className="text-[11.5px] text-slate-600 leading-relaxed">
                Every book and file you save stays privately inside your own <strong>My Documents</strong> account.
              </p>
            </div>
          </div>

          {/* Windows & Mobile side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Monitor className="w-4 h-4 text-[#185abd] shrink-0" aria-hidden="true" />
                <span>Windows PC Tips</span>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                <li>• <strong>Drag &amp; drop</strong> any PDF, Word file, or image directly onto the app window.</li>
                <li>• Use <strong>File → Export Sheet</strong> or <code>Ctrl+E</code> to print or save a clean worksheet.</li>
                <li>• Right-click the installed <strong>Taskbar icon</strong> to jump straight to Solver, Book Reader, Topics, or Practice.</li>
                <li>• Use the top-left <strong>panel toggle</strong> to widen the whiteboard for classroom projection.</li>
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Smartphone className="w-4 h-4 text-[#185abd] shrink-0" aria-hidden="true" />
                <span>Mobile &amp; Tablet Tips</span>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                <li>• Use the bottom bar to switch between <strong>Home</strong>, <strong>Solver</strong>, <strong>Topics</strong>, <strong>Practice</strong>, and <strong>More</strong>.</li>
                <li>• Tap <strong>More</strong> for quick access to <FileText className="w-3 h-3 inline mx-0.5" aria-hidden="true" /> Book Reader, My Documents, Figures, Classroom, and Export.</li>
                <li>• Tap <strong>Landscape</strong> under My Documents for wide whiteboard split-view while reading.</li>
                <li>• Use <Camera className="w-3 h-3 inline mx-0.5" aria-hidden="true" /> <strong>Scan Camera</strong> to snap a textbook page and solve every question part by part.</li>
              </ul>
            </div>
          </div>

          {/* Keyboard Shortcuts Table (Windows / Desktop) */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Keyboard className="w-4 h-4 text-[#185abd] shrink-0" aria-hidden="true" />
              <span>Keyboard Shortcuts (Windows / Desktop)</span>
            </div>
            <div className="rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
              {SHORTCUTS.map((item) => (
                <div
                  key={item.label}
                  className="px-3.5 py-2 flex items-center justify-between gap-3 bg-white hover:bg-slate-50/80 text-xs"
                >
                  <span className="text-slate-700">{item.label}</span>
                  <span className="inline-flex items-center gap-1 shrink-0">
                    {item.keys.map((key) => (
                      <kbd
                        key={key}
                        className="px-1.5 py-0.5 rounded border border-slate-300 bg-slate-100 font-mono text-[10.5px] font-semibold text-slate-800 shadow-[0_1px_0_rgba(15,23,42,0.08)]"
                      >
                        {key}
                      </kbd>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <CheckSquare className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>Works offline for topics, formulas, practice &amp; solver</span>
          </div>
          <div className="flex items-center gap-2">
            {onOpenInstall && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenInstall();
                }}
                className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#185abd] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Install App</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-[#185abd] hover:bg-[#134a9e] text-white text-xs font-semibold"
            >
              Got It
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
