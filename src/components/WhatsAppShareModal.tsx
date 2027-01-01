import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Loader2,
  MessageCircle,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildDefaultWhatsAppMessage,
  buildWhatsAppShareUrl,
  DEFAULT_SHARED_APP_URL,
  formatWhatsAppDisplayNumber,
  normalizeWhatsAppDigits,
  validateWhatsAppNumberInput,
  WHATSAPP_MESSAGE_MAX_LENGTH,
  WHATSAPP_NUMBER_MAX_LENGTH,
  WHATSAPP_URL_MAX_LENGTH,
  type WhatsAppOwnerSettings,
} from '../utils/whatsappShare';
import {
  loadOwnerWhatsAppSettingsCloud,
  readCachedOwnerWhatsAppSettings,
  saveOwnerWhatsAppSettingsCloud,
} from '../utils/whatsappSettingsService';

interface WhatsAppShareModalProps {
  open: boolean;
  ownerUid: string;
  ownerEmail?: string | null;
  onClose: () => void;
  onSettingsSaved?: (settings: WhatsAppOwnerSettings) => void;
}

export function WhatsAppShareModal({
  open,
  ownerUid,
  ownerEmail,
  onClose,
  onSettingsSaved,
}: WhatsAppShareModalProps) {
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [savedNumber, setSavedNumber] = useState('');
  const [editingNumber, setEditingNumber] = useState(false);
  const [shareUrl, setShareUrl] = useState(DEFAULT_SHARED_APP_URL);
  const [shareMessage, setShareMessage] = useState(() =>
    buildDefaultWhatsAppMessage(DEFAULT_SHARED_APP_URL),
  );
  const [existsInCloud, setExistsInCloud] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success'; text: string } | null>(
    null,
  );

  useEffect(() => {
    if (!open || !ownerUid) return;
    let active = true;
    const cached = readCachedOwnerWhatsAppSettings(ownerUid);
    setWhatsappNumber(cached.whatsappNumber);
    setSavedNumber(cached.whatsappNumber);
    setEditingNumber(!cached.whatsappNumber);
    setShareUrl(cached.shareUrl);
    setShareMessage(cached.shareMessage);
    setFeedback(null);
    setLoading(true);

    void loadOwnerWhatsAppSettingsCloud(ownerUid)
      .then(({ settings, existsInCloud: exists }) => {
        if (!active) return;
        setExistsInCloud(exists);
        setWhatsappNumber(settings.whatsappNumber);
        setSavedNumber(settings.whatsappNumber);
        setEditingNumber(!settings.whatsappNumber);
        setShareUrl(settings.shareUrl);
        setShareMessage(settings.shareMessage);
      })
      .catch(() => {
        if (!active) return;
        setFeedback({
          kind: 'error',
          text: 'Could not reach cloud settings right now. Using your local saved settings.',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, ownerUid]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const trimmedUrl = shareUrl.trim();
  const urlValid = /^https?:\/\/.+/i.test(trimmedUrl);
  const numberError = validateWhatsAppNumberInput(whatsappNumber);
  const effectiveDigits = normalizeWhatsAppDigits(
    editingNumber ? whatsappNumber : savedNumber || whatsappNumber,
  );
  const hasValidTargetNumber = !numberError && effectiveDigits.length >= 7;

  const directWaUrl = buildWhatsAppShareUrl(
    shareMessage,
    editingNumber ? whatsappNumber : savedNumber || whatsappNumber,
  );
  const pickerWaUrl = buildWhatsAppShareUrl(shareMessage);

  const handleSave = async (overrideNumber?: string) => {
    const nextNumber = overrideNumber !== undefined ? overrideNumber : whatsappNumber;
    const validationErr = validateWhatsAppNumberInput(nextNumber);
    if (validationErr) {
      setFeedback({ kind: 'error', text: validationErr });
      return;
    }
    if (!urlValid) {
      setFeedback({ kind: 'error', text: 'App link must start with https:// or http://' });
      return;
    }
    if (!shareMessage.trim()) {
      setFeedback({ kind: 'error', text: 'Share message cannot be empty.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const saved = await saveOwnerWhatsAppSettingsCloud(
        ownerUid,
        {
          whatsappNumber: nextNumber,
          shareUrl: trimmedUrl,
          shareMessage,
        },
        existsInCloud,
      );
      setExistsInCloud(true);
      setWhatsappNumber(saved.whatsappNumber);
      setSavedNumber(saved.whatsappNumber);
      setShareUrl(saved.shareUrl);
      setShareMessage(saved.shareMessage);
      setEditingNumber(!saved.whatsappNumber);
      onSettingsSaved?.(saved);
      setFeedback({
        kind: 'success',
        text: saved.whatsappNumber
          ? `WhatsApp number saved: ${formatWhatsAppDisplayNumber(saved.whatsappNumber)}`
          : 'Settings saved. WhatsApp number cleared.',
      });
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Could not save WhatsApp settings. Please check your connection and try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(shareMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback({ kind: 'error', text: 'Could not copy automatically. Select and copy the text.' });
    }
  };

  const handleApplyUrl = (nextUrl: string) => {
    setShareUrl(nextUrl);
    setShareMessage((prev) => {
      if (!prev.trim() || prev.includes(shareUrl.trim())) {
        return prev.includes(shareUrl.trim())
          ? prev.replaceAll(shareUrl.trim(), nextUrl)
          : buildDefaultWhatsAppMessage(nextUrl);
      }
      return buildDefaultWhatsAppMessage(nextUrl);
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="whatsapp-owner-modal-title"
      data-testid="whatsapp-share-modal"
      className="no-print fixed inset-0 z-[150] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#128c7e] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-lg bg-white/15 inline-flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="whatsapp-owner-modal-title"
                className="font-display text-base sm:text-lg font-bold leading-tight"
              >
                Share App on WhatsApp
              </h2>
              <p className="text-[11.5px] text-white/85 truncate flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Owner only{ownerEmail ? ` · ${ownerEmail}` : ''}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close WhatsApp share dialog"
            className="w-8 h-8 rounded-lg hover:bg-white/15 text-white inline-flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-slate-800">
          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>Loading saved WhatsApp number…</span>
            </div>
          )}

          {/* WhatsApp Number Section with Change Option */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/55 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="owner-whatsapp-number"
                className="text-xs font-bold text-emerald-950"
              >
                WhatsApp Number (with country code)
              </label>
              {savedNumber && !editingNumber && (
                <button
                  type="button"
                  data-testid="whatsapp-change-number-btn"
                  onClick={() => {
                    setWhatsappNumber(savedNumber);
                    setEditingNumber(true);
                    setFeedback(null);
                  }}
                  className="text-[11px] font-semibold text-[#128c7e] hover:underline inline-flex items-center gap-1"
                >
                  <Edit3 className="w-3 h-3" aria-hidden="true" />
                  <span>Change Number</span>
                </button>
              )}
            </div>

            {savedNumber && !editingNumber ? (
              <div className="flex items-center justify-between gap-2 bg-white border border-emerald-200 rounded-lg px-3 py-2">
                <span
                  data-testid="whatsapp-saved-number"
                  className="text-sm font-bold text-slate-900 tabular-nums"
                >
                  {formatWhatsAppDisplayNumber(savedNumber)}
                </span>
                <button
                  type="button"
                  data-testid="whatsapp-clear-number-btn"
                  disabled={saving}
                  onClick={() => void handleSave('')}
                  title="Remove saved WhatsApp number"
                  className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    id="owner-whatsapp-number"
                    data-testid="whatsapp-number-input"
                    type="tel"
                    value={whatsappNumber}
                    maxLength={WHATSAPP_NUMBER_MAX_LENGTH}
                    onChange={(e) => {
                      setWhatsappNumber(e.target.value);
                      if (feedback) setFeedback(null);
                    }}
                    placeholder="e.g. +971 50 123 4567"
                    className="flex-1 min-w-0 h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#128c7e]/30 focus:border-[#128c7e]"
                  />
                  <button
                    type="button"
                    data-testid="whatsapp-save-number-btn"
                    disabled={saving || Boolean(numberError)}
                    onClick={() => void handleSave()}
                    className="h-9 px-3 rounded-lg bg-[#128c7e] hover:bg-[#0f766a] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                  >
                    {saving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>Save</span>
                  </button>
                </div>
                {numberError ? (
                  <p className="text-[11px] font-medium text-red-600">{numberError}</p>
                ) : (
                  <p className="text-[11px] text-slate-600">
                    Include country code (e.g. <code>+971...</code> or <code>+92...</code>). Saved privately to your owner account.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* App Share URL */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="owner-whatsapp-url" className="text-xs font-bold text-slate-800">
                App Link to Share
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleApplyUrl(DEFAULT_SHARED_APP_URL)}
                  className="text-[11px] font-semibold text-[#185abd] hover:underline"
                >
                  Shared App URL
                </button>
                {typeof window !== 'undefined' &&
                  window.location.origin.startsWith('http') &&
                  window.location.origin !== DEFAULT_SHARED_APP_URL && (
                    <>
                      <span className="text-slate-300">·</span>
                      <button
                        type="button"
                        onClick={() => handleApplyUrl(window.location.origin)}
                        className="text-[11px] font-semibold text-[#185abd] hover:underline"
                      >
                        Current URL
                      </button>
                    </>
                  )}
              </div>
            </div>
            <input
              id="owner-whatsapp-url"
              type="url"
              value={shareUrl}
              maxLength={WHATSAPP_URL_MAX_LENGTH}
              onChange={(e) => setShareUrl(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#128c7e]/25 focus:border-[#128c7e]"
            />
          </div>

          {/* Editable Invitation Message */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="owner-whatsapp-message" className="text-xs font-bold text-slate-800">
                WhatsApp Message
              </label>
              <button
                type="button"
                onClick={() => setShareMessage(buildDefaultWhatsAppMessage(shareUrl))}
                className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset Default</span>
              </button>
            </div>
            <textarea
              id="owner-whatsapp-message"
              data-testid="whatsapp-message-input"
              rows={5}
              value={shareMessage}
              maxLength={WHATSAPP_MESSAGE_MAX_LENGTH}
              onChange={(e) => setShareMessage(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs leading-relaxed text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#128c7e]/25 focus:border-[#128c7e]"
            />
            <p className="text-[10.5px] text-slate-500 text-right tabular-nums">
              {shareMessage.length}/{WHATSAPP_MESSAGE_MAX_LENGTH}
            </p>
          </div>

          {feedback && (
            <div
              role="status"
              data-testid="whatsapp-feedback"
              className={`rounded-lg px-3 py-2 text-xs font-medium border ${
                feedback.kind === 'error'
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Share Actions (using <a> links, never window.open) */}
          <div className="space-y-2 pt-1">
            {hasValidTargetNumber && (
              <a
                href={directWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="whatsapp-send-saved-link"
                className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-[#25d366] hover:bg-[#1ebe5a] text-slate-950 text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Send to {formatWhatsAppDisplayNumber(savedNumber || whatsappNumber)}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" aria-hidden="true" />
              </a>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a
                href={pickerWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="whatsapp-share-any-link"
                className="min-h-[40px] px-3 py-2 rounded-xl bg-[#128c7e] hover:bg-[#0f766a] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Share to Any User / Group</span>
                <ExternalLink className="w-3 h-3 opacity-80 shrink-0" aria-hidden="true" />
              </a>

              <button
                type="button"
                data-testid="whatsapp-copy-btn"
                onClick={() => void handleCopyMessage()}
                className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <span className="text-emerald-700">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-slate-600" aria-hidden="true" />
                    <span>Copy Message &amp; Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 text-center">
            Private owner tool: only <strong>{ownerEmail || 'the verified owner'}</strong> can see this WhatsApp button or change the saved number.
          </p>
        </div>
      </div>
    </div>
  );
}
