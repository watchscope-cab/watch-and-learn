import { useCallback, useEffect, useRef, useState } from 'react';
import {
  detectSpeechLang,
  hasUrduVoice,
  pickPreferredVoice,
  type NarrationSegment,
  type VoiceLanguage,
} from '../utils/mathSpeech';
import { getActiveStorageUserScope, scopedStorageKey } from '../utils/offlineStorage';

export const STORAGE_VOICE_PREFS_KEY = 'digimbs_voice_prefs_v1';
const VOICE_LANG_EVENT = 'digimbs:voice-lang-change';

function getVoicePrefsKey(): string | null {
  return scopedStorageKey(STORAGE_VOICE_PREFS_KEY, getActiveStorageUserScope());
}

interface VoicePrefs {
  autoNarrate: boolean;
  rate: number;
  voiceURI: string | null;
  voiceLang: VoiceLanguage;
}

const DEFAULT_PREFS: VoicePrefs = {
  autoNarrate: false,
  rate: 0.95,
  voiceURI: null,
  voiceLang: 'en',
};

function loadVoicePrefs(): VoicePrefs {
  try {
    const key = getVoicePrefsKey();
    if (!key) return DEFAULT_PREFS;
    if (typeof window === 'undefined' || !window.localStorage) return DEFAULT_PREFS;
    const raw = window.localStorage.getItem(key);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<VoicePrefs>;
    const rate =
      typeof parsed.rate === 'number' && Number.isFinite(parsed.rate) && parsed.rate >= 0.5 && parsed.rate <= 2
        ? parsed.rate
        : DEFAULT_PREFS.rate;
    return {
      // Never auto-play speech on load; user must explicitly click Allow Auto each session.
      autoNarrate: false,
      rate,
      voiceURI: typeof parsed.voiceURI === 'string' && parsed.voiceURI.trim() ? parsed.voiceURI : null,
      voiceLang: parsed.voiceLang === 'ur' ? 'ur' : 'en',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function saveVoicePrefs(prefs: VoicePrefs): void {
  try {
    const key = getVoicePrefsKey();
    if (!key) return;
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(
        key,
        JSON.stringify({
          autoNarrate: false,
          rate: prefs.rate,
          voiceURI: prefs.voiceURI,
          voiceLang: prefs.voiceLang,
        }),
      );
    }
  } catch {
    // Ignore storage quota / privacy errors
  }
}

function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function useSpeechNarration() {
  const supported = isSpeechSupported();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [prefs, setPrefs] = useState<VoicePrefs>(loadVoicePrefs);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeTargetKey, setActiveTargetKey] = useState<string | null>(null);

  const runIdRef = useRef(0);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const voicesRef = useRef(voices);
  voicesRef.current = voices;
  const [error, setError] = useState<string | null>(null);

  // Load voices (many browsers populate voices asynchronously on 'voiceschanged')
  useEffect(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    const updateVoices = () => {
      const list = synth.getVoices() || [];
      setVoices(list);
    };
    updateVoices();
    synth.addEventListener?.('voiceschanged', updateVoices);
    return () => {
      synth.removeEventListener?.('voiceschanged', updateVoices);
    };
  }, [supported]);

  const stop = useCallback(() => {
    runIdRef.current += 1;
    activeUtteranceRef.current = null;
    if (supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser cancel errors
      }
    }
    setIsSpeaking(false);
    setIsPaused(false);
    setActiveTargetKey(null);
  }, [supported]);

  // Cancel any active narration on unmount
  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      activeUtteranceRef.current = null;
      if (isSpeechSupported()) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  const updatePrefs = useCallback((patch: Partial<VoicePrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveVoicePrefs(next);
      return next;
    });
  }, []);

  const setAutoNarrate = useCallback(
    (enabled: boolean) => {
      updatePrefs({ autoNarrate: enabled });
    },
    [updatePrefs],
  );

  const setRate = useCallback(
    (rate: number) => {
      updatePrefs({ rate });
    },
    [updatePrefs],
  );

  const setVoiceURI = useCallback(
    (voiceURI: string | null) => {
      updatePrefs({ voiceURI });
    },
    [updatePrefs],
  );

  const setVoiceLang = useCallback(
    (voiceLang: VoiceLanguage) => {
      const normalized: VoiceLanguage = voiceLang === 'ur' ? 'ur' : 'en';
      updatePrefs({ voiceLang: normalized, voiceURI: null });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent<VoiceLanguage>(VOICE_LANG_EVENT, { detail: normalized }));
      }
    },
    [updatePrefs],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onLangEvent = (evt: Event) => {
      const next = (evt as CustomEvent<VoiceLanguage>).detail;
      if (next !== 'en' && next !== 'ur') return;
      setPrefs((prev) => (prev.voiceLang === next ? prev : { ...prev, voiceLang: next, voiceURI: null }));
    };
    window.addEventListener(VOICE_LANG_EVENT, onLangEvent);
    return () => window.removeEventListener(VOICE_LANG_EVENT, onLangEvent);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const speakSequence = useCallback(
    (segments: NarrationSegment[], options?: { onComplete?: () => void }) => {
      if (!supported) {
        setError('Voice narration is not supported in this browser.');
        return;
      }
      const valid = segments.filter((seg) => seg.text.trim().length > 0);
      if (valid.length === 0) return;

      setError(null);
      const synth = window.speechSynthesis;
      const wasBusy = synth.speaking || synth.pending;

      runIdRef.current += 1;
      const myRunId = runIdRef.current;
      activeUtteranceRef.current = null;

      if (wasBusy) {
        try {
          synth.cancel();
        } catch {
          // Ignore
        }
      }
      if (synth.paused) {
        try {
          synth.resume();
        } catch {
          // Ignore
        }
      }

      const speakAt = (idx: number) => {
        if (runIdRef.current !== myRunId) return;
        if (idx >= valid.length) {
          activeUtteranceRef.current = null;
          setIsSpeaking(false);
          setIsPaused(false);
          setActiveTargetKey(null);
          options?.onComplete?.();
          return;
        }

        const seg = valid[idx];
        const explicitLang = seg.lang === 'ur' || seg.lang === 'ur-PK'
          ? 'ur-PK'
          : seg.lang === 'en' || seg.lang === 'en-US'
            ? 'en-US'
            : null;
        const lang =
          explicitLang ||
          (prefsRef.current.voiceLang === 'ur' ? 'ur-PK' : detectSpeechLang(seg.text));
        const liveVoices = voicesRef.current.length > 0 ? voicesRef.current : synth.getVoices() || [];
        const voice = pickPreferredVoice(liveVoices, lang, prefsRef.current.voiceURI);

        const utterance = new SpeechSynthesisUtterance(seg.text);
        utterance.lang = voice?.lang || lang;
        if (voice) utterance.voice = voice;
        utterance.rate = prefsRef.current.rate;
        utterance.pitch = 1;
        utterance.volume = 1;

        activeUtteranceRef.current = utterance;

        utterance.onstart = () => {
          if (runIdRef.current !== myRunId) return;
          setIsSpeaking(true);
          setIsPaused(false);
          setActiveTargetKey(seg.id);
        };
        utterance.onend = () => {
          if (runIdRef.current !== myRunId) return;
          speakAt(idx + 1);
        };
        utterance.onerror = (evt) => {
          if (runIdRef.current !== myRunId) return;
          const errCode = (evt as SpeechSynthesisErrorEvent | undefined)?.error;
          if (errCode === 'canceled' || errCode === 'interrupted') {
            activeUtteranceRef.current = null;
            setIsSpeaking(false);
            setIsPaused(false);
            setActiveTargetKey(null);
            return;
          }
          if (errCode === 'not-allowed') {
            activeUtteranceRef.current = null;
            setIsSpeaking(false);
            setIsPaused(false);
            setActiveTargetKey(null);
            setError('Audio was blocked by the browser. Click the Voice button again to allow speech.');
            return;
          }
          speakAt(idx + 1);
        };

        setIsSpeaking(true);
        setIsPaused(false);
        setActiveTargetKey(seg.id);

        try {
          synth.speak(utterance);
        } catch {
          activeUtteranceRef.current = null;
          setIsSpeaking(false);
          setIsPaused(false);
          setActiveTargetKey(null);
          setError('Could not start voice narration in this browser.');
        }
      };

      // Speak synchronously inside the user click gesture so browsers allow audio immediately!
      speakAt(0);
    },
    [supported],
  );

  const speakText = useCallback(
    (text: string, targetKey = 'single', langOverride?: VoiceLanguage) => {
      if (!supported) {
        setError('Voice narration is not supported in this browser.');
        return;
      }
      if (!text.trim()) return;
      speakSequence([{ id: targetKey, kind: 'step', text, lang: langOverride }]);
    },
    [supported, speakSequence],
  );

  const pause = useCallback(() => {
    if (!supported || !isSpeaking) return;
    try {
      window.speechSynthesis.pause();
      setIsPaused(true);
    } catch {
      // Ignore
    }
  }, [supported, isSpeaking]);

  const resume = useCallback(() => {
    if (!supported || !isSpeaking) return;
    try {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } catch {
      // Ignore
    }
  }, [supported, isSpeaking]);

  const urduVoiceAvailable = hasUrduVoice(voices);

  return {
    supported,
    voices,
    urduVoiceAvailable,
    error,
    clearError,
    autoNarrate: prefs.autoNarrate,
    rate: prefs.rate,
    voiceURI: prefs.voiceURI,
    voiceLang: prefs.voiceLang,
    isSpeaking,
    isPaused,
    activeTargetKey,
    setAutoNarrate,
    setRate,
    setVoiceURI,
    setVoiceLang,
    speakText,
    speakSequence,
    pause,
    resume,
    stop,
  };
}
