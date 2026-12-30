import { useEffect } from 'react';
import { GraduationCap, Check, X } from 'lucide-react';
import { ALL_CLASS_LEVELS } from '../utils/curriculumFilters';

interface ClassSelectorModalProps {
  open: boolean;
  selectedClass: number;
  required?: boolean;
  onSelectClass: (classLevel: number) => void;
  onClose?: () => void;
}

export function ClassSelectorModal({
  open,
  selectedClass,
  required = false,
  onSelectClass,
  onClose,
}: ClassSelectorModalProps) {
  useEffect(() => {
    if (!open || required || !onClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, required, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[145] bg-slate-900/55 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="class-selector-title"
      data-testid="class-selector-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget && !required && onClose) onClose();
      }}
    >
      <div className="bg-white w-full max-w-md rounded-md border border-[#c8c6c4] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#185abd] text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <GraduationCap className="w-5 h-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 id="class-selector-title" className="text-sm font-bold truncate">
                Select Your Class
              </h2>
              <p className="text-[11px] text-white/80 truncate">
                {required
                  ? 'Required — all solutions and explanations will match your class'
                  : 'Choose Class 1 to Class 12 so all solutions match your class'}
              </p>
            </div>
          </div>
          {!required && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close class selector"
              className="w-7 h-7 rounded-sm hover:bg-white/15 inline-flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {ALL_CLASS_LEVELS.map((lvl) => {
              const active = selectedClass === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  data-testid={`class-option-${lvl}`}
                  onClick={() => {
                    onSelectClass(lvl);
                    onClose?.();
                  }}
                  className={`relative h-12 rounded-sm border text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-1 ${
                    active
                      ? 'bg-[#185abd] border-[#185abd] text-white shadow-sm'
                      : 'bg-[#faf9f8] hover:bg-blue-50 border-[#c8c6c4] hover:border-[#185abd] text-slate-900'
                  }`}
                >
                  <span>Class {lvl}</span>
                  {active && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500 text-center">
            You can change your class anytime from the top bar.
          </p>
        </div>
      </div>
    </div>
  );
}
