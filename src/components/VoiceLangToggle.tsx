import type { VoiceLanguage } from '../utils/mathSpeech';

interface VoiceLangToggleProps {
  voiceLang: VoiceLanguage;
  onChange: (lang: VoiceLanguage) => void;
  testId?: string;
  compact?: boolean;
  dark?: boolean;
}

export function VoiceLangToggle({
  voiceLang,
  onChange,
  testId = 'voice-lang-selector',
  compact = false,
  dark = false,
}: VoiceLangToggleProps) {
  const pad = compact ? 'px-1.5 py-0.5 text-[10.5px]' : 'px-2 py-1 sm:py-0.5 text-[11px]';
  const wrapClass = dark
    ? 'border-white/25 bg-white/10'
    : 'border-[#c8c6c4] bg-white';
  const inactiveClass = dark
    ? 'text-slate-100 hover:bg-white/15'
    : 'text-slate-700 hover:bg-slate-100';

  return (
    <div
      role="group"
      aria-label="Voice language"
      data-testid={testId}
      className={`inline-flex items-center rounded-sm border overflow-hidden shrink-0 ${wrapClass}`}
    >
      <button
        type="button"
        data-testid={`${testId}-en`}
        aria-pressed={voiceLang === 'en'}
        title="English voice"
        onClick={() => onChange('en')}
        className={`${pad} font-sans font-bold whitespace-nowrap transition-colors ${
          voiceLang === 'en' ? 'bg-[#185abd] text-white' : inactiveClass
        }`}
      >
        EN
      </button>
      <button
        type="button"
        data-testid={`${testId}-ur`}
        aria-pressed={voiceLang === 'ur'}
        title="Urdu voice (اردو آواز)"
        onClick={() => onChange('ur')}
        lang="ur"
        className={`${pad} font-urdu-inline whitespace-nowrap border-l transition-colors ${
          dark ? 'border-white/20' : 'border-slate-200'
        } ${
          voiceLang === 'ur' ? 'bg-emerald-700 text-white' : inactiveClass
        }`}
      >
        اردو
      </button>
    </div>
  );
}
