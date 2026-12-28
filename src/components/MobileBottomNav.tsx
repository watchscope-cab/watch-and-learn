import { BookOpen, CheckSquare, GraduationCap, Home, StepForward } from 'lucide-react';
import type { WorkspaceTab } from '../types/math';

interface MobileBottomNavProps {
  activeTab: WorkspaceTab;
  canNextStep: boolean;
  onSelectTab: (tab: WorkspaceTab) => void;
  onNextStep: () => void;
}

export function MobileBottomNav({
  activeTab,
  canNextStep,
  onSelectTab,
  onNextStep,
}: MobileBottomNavProps) {
  const tabs: { id: WorkspaceTab; label: string; icon: typeof BookOpen }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'topics', label: 'Topics', icon: BookOpen },
    { id: 'book', label: 'My Book', icon: GraduationCap },
    { id: 'practice', label: 'Practice', icon: CheckSquare },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden mobile-landscape-hide no-print fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 shadow-[0_-2px_10px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-14 max-w-lg mx-auto px-0.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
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
          onClick={onNextStep}
          disabled={!canNextStep}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10.5px] sm:text-[11px] font-semibold text-[#107c41] disabled:text-slate-400 active:bg-emerald-50 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
        >
          <StepForward className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
          <span>Next Step</span>
        </button>
      </div>
    </nav>
  );
}
