import { useEffect, useState } from 'react';
import {
  BookOpen,
  Calculator,
  CheckSquare,
  Download,
  FileText,
  FolderOpen,
  HelpCircle,
  Home,
  LayoutGrid,
  MoreHorizontal,
  RotateCw,
  Shapes,
  Smartphone,
  StepForward,
  Users,
  X,
} from 'lucide-react';
import type { WorkspaceTab } from '../types/math';

interface MobileBottomNavProps {
  activeTab: WorkspaceTab;
  canNextStep: boolean;
  onSelectTab: (tab: WorkspaceTab) => void;
  onNextStep: () => void;
  myDocsCount?: number;
  isSignedIn?: boolean;
  showInstallButton?: boolean;
  landscapeMode?: boolean;
  onOpenMyDocuments?: () => void;
  onOpenExport?: () => void;
  onToggleLandscape?: () => void;
  onOpenInstall?: () => void;
  onOpenQuickGuide?: () => void;
}

export function MobileBottomNav({
  activeTab,
  canNextStep,
  onSelectTab,
  onNextStep,
  myDocsCount = 0,
  isSignedIn = false,
  showInstallButton = false,
  landscapeMode = false,
  onOpenMyDocuments,
  onOpenExport,
  onToggleLandscape,
  onOpenInstall,
  onOpenQuickGuide,
}: MobileBottomNavProps) {
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moreOpen]);

  const primaryTabs: { id: WorkspaceTab; label: string; icon: typeof BookOpen }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'solver', label: 'Solver', icon: Calculator },
    { id: 'topics', label: 'Topics', icon: BookOpen },
    { id: 'practice', label: 'Practice', icon: CheckSquare },
  ];

  const isMoreActive =
    activeTab === 'reader' || activeTab === 'figures' || activeTab === 'classroom';

  return (
    <>
      {/* Mobile "More" Action Sheet — thumb-friendly access to every feature */}
      {moreOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="More workspace options"
          data-testid="mobile-more-sheet"
          className="lg:hidden no-print fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMoreOpen(false);
          }}
        >
          <div className="w-full bg-white rounded-t-2xl border-t border-slate-200 shadow-2xl pb-[calc(0.75rem+env(safe-area-inset-bottom))] max-h-[82vh] overflow-y-auto">
            <div className="flex justify-center pt-2 pb-1">
              <span className="w-10 h-1 rounded-full bg-slate-300" aria-hidden="true" />
            </div>
            <div className="px-4 py-2 flex items-center justify-between border-b border-slate-100">
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-[#185abd]" aria-hidden="true" />
                <span className="text-sm font-bold text-slate-900">All Tools &amp; Pages</span>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-500 inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onSelectTab('reader');
                }}
                className={`min-h-[54px] px-3 py-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-colors ${
                  activeTab === 'reader'
                    ? 'border-[#185abd] bg-blue-50 text-[#185abd]'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800 active:bg-slate-100'
                }`}
              >
                <FileText className="w-4.5 h-4.5 shrink-0 text-indigo-700" aria-hidden="true" />
                <span className="text-xs font-semibold leading-tight">Book Reader</span>
              </button>

              {isSignedIn && onOpenMyDocuments && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onOpenMyDocuments();
                  }}
                  className="min-h-[54px] px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 active:bg-slate-100 text-slate-800 text-left flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <FolderOpen className="w-4.5 h-4.5 shrink-0 text-amber-700" aria-hidden="true" />
                    <span className="text-xs font-semibold leading-tight truncate">My Documents</span>
                  </span>
                  {myDocsCount > 0 && (
                    <span className="min-w-[18px] h-4.5 px-1 rounded-full bg-[#185abd] text-white text-[10px] font-bold inline-flex items-center justify-center shrink-0">
                      {myDocsCount}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onSelectTab('figures');
                }}
                className={`min-h-[54px] px-3 py-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-colors ${
                  activeTab === 'figures'
                    ? 'border-[#185abd] bg-blue-50 text-[#185abd]'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800 active:bg-slate-100'
                }`}
              >
                <Shapes className="w-4.5 h-4.5 shrink-0 text-teal-700" aria-hidden="true" />
                <span className="text-xs font-semibold leading-tight">Geometry Figures</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onSelectTab('classroom');
                }}
                className={`min-h-[54px] px-3 py-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-colors ${
                  activeTab === 'classroom'
                    ? 'border-[#185abd] bg-blue-50 text-[#185abd]'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800 active:bg-slate-100'
                }`}
              >
                <Users className="w-4.5 h-4.5 shrink-0 text-emerald-700" aria-hidden="true" />
                <span className="text-xs font-semibold leading-tight">Classroom</span>
              </button>

              {onOpenExport && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onOpenExport();
                  }}
                  className="min-h-[54px] px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 active:bg-slate-100 text-slate-800 text-left flex items-center gap-2.5"
                >
                  <Download className="w-4.5 h-4.5 shrink-0 text-[#185abd]" aria-hidden="true" />
                  <span className="text-xs font-semibold leading-tight">Export Sheet</span>
                </button>
              )}

              {onToggleLandscape && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onToggleLandscape();
                  }}
                  className={`min-h-[54px] px-3 py-2.5 rounded-xl border text-left flex items-center gap-2.5 ${
                    landscapeMode
                      ? 'border-[#185abd] bg-blue-50 text-[#185abd]'
                      : 'border-slate-200 bg-slate-50/70 text-slate-800 active:bg-slate-100'
                  }`}
                >
                  <RotateCw className="w-4.5 h-4.5 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold leading-tight">
                    {landscapeMode ? 'Portrait View' : 'Landscape View'}
                  </span>
                </button>
              )}

              {showInstallButton && onOpenInstall && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onOpenInstall();
                  }}
                  className="min-h-[54px] px-3 py-2.5 rounded-xl border border-blue-200 bg-blue-50/80 active:bg-blue-100 text-[#185abd] text-left flex items-center gap-2.5"
                >
                  <Smartphone className="w-4.5 h-4.5 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold leading-tight">Install App</span>
                </button>
              )}

              {onOpenQuickGuide && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onOpenQuickGuide();
                  }}
                  className="min-h-[54px] px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 active:bg-slate-100 text-slate-800 text-left flex items-center gap-2.5"
                >
                  <HelpCircle className="w-4.5 h-4.5 shrink-0 text-slate-600" aria-hidden="true" />
                  <span className="text-xs font-semibold leading-tight">Quick Guide</span>
                </button>
              )}
            </div>

            {canNextStep && (
              <div className="px-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onNextStep();
                  }}
                  className="w-full min-h-[46px] rounded-xl bg-[#107c41] active:bg-[#0d6535] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  <StepForward className="w-4 h-4" aria-hidden="true" />
                  <span>Reveal Next Step on Board</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Persistent Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden mobile-landscape-hide no-print fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 shadow-[0_-2px_10px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-14 max-w-lg mx-auto px-0.5">
          {primaryTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onSelectTab(tab.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10.5px] sm:text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md ${
                  isActive ? 'text-[#185abd] font-semibold' : 'text-slate-600 active:bg-slate-100'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 h-[2.5px] rounded-b bg-[#185abd]"
                  />
                )}
                <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            data-testid="mobile-nav-more-btn"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((v) => !v)}
            className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10.5px] sm:text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md ${
              moreOpen || isMoreActive
                ? 'text-[#185abd] font-semibold'
                : 'text-slate-600 active:bg-slate-100'
            }`}
          >
            {(moreOpen || isMoreActive) && (
              <span
                aria-hidden="true"
                className="absolute top-0 inset-x-3 h-[2.5px] rounded-b bg-[#185abd]"
              />
            )}
            <MoreHorizontal className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
