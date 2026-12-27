import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Laptop,
  Monitor,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import type { AppPlatform } from '../utils/pwaHelpers';
import { MATH_TOPICS } from '../data/curriculum';

interface InstallAppModalProps {
  open: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  platform: AppPlatform;
  onInstall: () => Promise<boolean>;
  onClose: () => void;
}

export function InstallAppModal({
  open,
  isInstallable,
  isInstalled,
  platform,
  onInstall,
  onClose,
}: InstallAppModalProps) {
  const [installing, setInstalling] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (document.documentElement.dataset.offlineReady === 'true') {
      setOfflineReady(true);
      return;
    }
    if ('serviceWorker' in navigator) {
      let active = true;
      void navigator.serviceWorker.ready
        .then((reg) => {
          if (active && (reg.active || navigator.serviceWorker.controller)) {
            setOfflineReady(true);
          }
        })
        .catch(() => {
          // Ignore SW checks in unsupported contexts
        });
      return () => {
        active = false;
      };
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleInstallClick = async () => {
    setInstalling(true);
    try {
      const accepted = await onInstall();
      if (accepted) {
        setJustInstalled(true);
      }
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-12 h-12 rounded-xl overflow-hidden bg-[#0a1732] shadow-sm shrink-0 inline-flex items-center justify-center">
              <img
                src="/assets/aistudio/Gemini_Generated_Image_d616e6879ed27705__1__64f5b802.jpeg"
                alt="Digi-MBS logo"
                className="w-full h-full object-cover scale-[1.36]"
              />
            </span>
            <div className="min-w-0">
              <h2
                id="install-modal-title"
                className="font-display text-lg font-bold text-slate-900"
              >
                Install Digi-MBS App
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Run Digi-MBS as a native app on Windows, Android, or iPhone/iPad.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install dialog"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {isInstalled || justInstalled ? (
          <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-900">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>
              Digi-MBS is installed on this device and ready for standalone use.
            </span>
          </div>
        ) : isInstallable ? (
          <button
            type="button"
            disabled={installing}
            onClick={() => void handleInstallClick()}
            className="w-full px-4 py-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{installing ? 'Opening Installer…' : 'Install Digi-MBS App Now'}</span>
          </button>
        ) : null}

        <div className="space-y-2.5">
          <div
            className={`rounded-xl border p-3.5 space-y-1.5 ${
              platform === 'windows' || platform === 'desktop'
                ? 'border-blue-300 bg-blue-50/60'
                : 'border-slate-200 bg-slate-50/60'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Monitor className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span>Windows (Edge or Chrome)</span>
              </div>
              {(platform === 'windows' || platform === 'desktop') && (
                <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                  This Device
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Click the <strong>Install app</strong> icon on the right side of your browser address bar, or open the browser menu (<strong>⋯ / ⋮</strong>) → <strong>Apps</strong> → <strong>Install Digi-MBS</strong>. It pins directly to your Start Menu and Taskbar.
            </p>
          </div>

          <div
            className={`rounded-xl border p-3.5 space-y-1.5 ${
              platform === 'android'
                ? 'border-blue-300 bg-blue-50/60'
                : 'border-slate-200 bg-slate-50/60'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Smartphone className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span>Android (Google Chrome)</span>
              </div>
              {platform === 'android' && (
                <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                  This Device
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Tap the Chrome menu (<strong>⋮</strong>) at the top right, then choose <strong>Install app</strong> or <strong>Add to Home screen</strong> to launch full-screen like a mobile app.
            </p>
          </div>

          <div
            className={`rounded-xl border p-3.5 space-y-1.5 ${
              platform === 'ios'
                ? 'border-blue-300 bg-blue-50/60'
                : 'border-slate-200 bg-slate-50/60'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Laptop className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                <span>iPhone &amp; iPad (Safari)</span>
              </div>
              {platform === 'ios' && (
                <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                  This Device
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Tap the Safari <Share className="w-3.5 h-3.5 inline-block mx-0.5 text-blue-700" aria-hidden="true" /> <strong>Share</strong> button, scroll down, and tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl bg-slate-100 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700">
          <WifiOff className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            {offlineReady && (
              <p className="font-semibold text-emerald-800 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Offline copy saved on this device</span>
              </p>
            )}
            <p>
              <strong>100% Free &amp; Offline Ready:</strong> All {MATH_TOPICS.length} math topics, unlimited practice sets, geometry figures, <code>.pdf</code>, MS Word (<code>.docx</code>/<code>.doc</code>), <code>.txt</code>, images/photos, the equation &amp; word-problem solver, previously solved problems, and your saved whiteboard work offline with no internet. Online mode adds enhanced handwriting OCR and live Google Classroom sync.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
