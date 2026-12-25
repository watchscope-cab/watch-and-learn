import { BookOpen, Calculator, CheckSquare, GraduationCap, StepForward } from 'lucide-react';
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
    { id: 'topics', label: 'Topics', icon: BookOpen },
    { id: 'practice', label: 'Practice', icon: CheckSquare },
    { id: 'solver', label: 'Solver', icon: Calculator },
    { id: 'classroom', label: 'Classroom', icon: GraduationCap },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden no-print fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-14 max-w-lg mx-auto px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md ${
                isActive ? 'text-blue-700 font-semibold' : 'text-slate-600'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onNextStep}
          disabled={!canNextStep}
          className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-blue-700 disabled:text-slate-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
        >
          <StepForward className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Next Step</span>
        </button>
      </div>
    </nav>
  );
}
