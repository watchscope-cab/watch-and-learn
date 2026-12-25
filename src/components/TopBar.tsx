import type { WorkspaceTab } from '../types/math';
import { Download, FileText, PanelLeftClose, PanelLeftOpen, Smartphone } from 'lucide-react';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenExport: () => void;
  showInstallButton?: boolean;
  onOpenInstall?: () => void;
  panelOpen?: boolean;
  onTogglePanel?: () => void;
}

export function TopBar({
  activeTab,
  onSelectTab,
  onOpenExport,
  showInstallButton = false,
  onOpenInstall,
  panelOpen = true,
  onTogglePanel,
}: TopBarProps) {
  const navItems: { id: WorkspaceTab; label: string }[] = [
    { id: 'topics', label: 'Topics' },
    { id: 'practice', label: 'Practice' },
    { id: 'solver', label: 'Solver' },
    { id: 'figures', label: 'Figures' },
    { id: 'classroom', label: 'Classroom' },
  ];

  return (
    <header className="no-print bg-[#185abd] text-white sticky top-0 z-30 shadow-sm">
      <div className="w-full px-3 sm:px-5 min-h-12 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 sm:gap-x-5">
        <div className="order-1 flex items-center gap-2 shrink-0 py-2 sm:py-0">
          {onTogglePanel && (
            <button
              type="button"
              onClick={onTogglePanel}
              aria-pressed={!panelOpen}
              aria-label={panelOpen ? 'Hide side panel' : 'Show side panel'}
              title={panelOpen ? 'Expand board width' : 'Show side panel'}
              className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded hover:bg-white/15 text-white/95 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {panelOpen ? (
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('topics');
            }}
            className="font-display text-sm sm:text-[15px] font-bold tracking-tight text-white whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded px-1"
          >
            <FileText className="w-4 h-4 text-white/95 shrink-0" aria-hidden="true" />
            <span>
              MathBoard<span className="hidden sm:inline"> Studio</span>
            </span>
          </a>
        </div>

        <nav
          aria-label="Workspace views"
          className="order-3 sm:order-2 w-full sm:w-auto flex items-end justify-between sm:justify-start gap-1 sm:gap-1 border-t border-white/15 sm:border-t-0 overflow-x-auto pt-1 sm:pt-2 sm:self-end"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`py-2 sm:py-1.5 px-1.5 sm:px-3.5 text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 rounded-t-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  isActive
                    ? 'bg-[#f3f4f6] text-[#185abd] shadow-sm'
                    : 'text-white/90 hover:bg-white/15 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {showInstallButton && onOpenInstall && (
            <button
              type="button"
              onClick={onOpenInstall}
              className="py-2 sm:py-1.5 px-1.5 sm:px-3 text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 rounded-t-md text-white/90 hover:bg-white/15 hover:text-white inline-flex items-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Smartphone className="w-3.5 h-3.5 hidden sm:inline shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Install App</span>
              <span className="sm:hidden">Install</span>
            </button>
          )}
        </nav>

        <div className="order-2 sm:order-3 shrink-0 py-1.5 sm:py-0">
          <button
            type="button"
            onClick={onOpenExport}
            aria-label="Export Sheet"
            className="px-2.5 sm:px-3.5 py-1.5 rounded bg-white hover:bg-blue-50 text-[#185abd] text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-1 focus-visible:ring-offset-[#185abd]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Export Sheet</span>
            <span className="sm:hidden">Export</span>
          </button>
        </div>
      </div>
    </header>
  );
}
