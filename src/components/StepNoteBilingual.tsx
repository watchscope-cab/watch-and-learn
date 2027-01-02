import type { CSSProperties } from 'react';
import type { SolutionStep } from '../types/math.ts';
import { getStepNoteUrdu, hasUrduScript } from '../utils/bilingualStepNote.ts';
import { MathText } from './MathText';

interface StepNoteBilingualProps {
  step: Pick<SolutionStep, 'note' | 'noteUr'>;
  className?: string;
  style?: CSSProperties;
  urduClassName?: string;
  compact?: boolean;
}

/**
 * Displays a step's explanation in BOTH English and Urdu at the same time
 * (English LTR + Urdu Nastaliq RTL directly underneath) so students read both together.
 */
export default function StepNoteBilingual({
  step,
  className = '',
  style,
  urduClassName = '',
  compact = false,
}: StepNoteBilingualProps) {
  const enNote = String(step.note ?? '').trim();
  const urNote = getStepNoteUrdu(step);
  const enAlreadyHasUrdu = hasUrduScript(enNote);

  if (!enNote && !urNote) return null;

  return (
    <div className={`space-y-0.5 ${className}`} style={style}>
      {enNote && (
        <div
          className={
            enAlreadyHasUrdu
              ? 'font-urdu text-right leading-relaxed'
              : 'leading-relaxed'
          }
          dir={enAlreadyHasUrdu ? 'rtl' : 'ltr'}
          lang={enAlreadyHasUrdu ? 'ur' : 'en'}
        >
          <MathText text={enNote} />
        </div>
      )}
      {urNote && urNote !== enNote && (
        <div
          lang="ur"
          dir="rtl"
          className={`font-urdu text-right opacity-95 ${
            compact ? 'text-[11px] leading-relaxed' : 'text-[12.5px] sm:text-[13.5px] leading-[2]'
          } ${urduClassName}`}
        >
          <MathText text={urNote} />
        </div>
      )}
    </div>
  );
}
