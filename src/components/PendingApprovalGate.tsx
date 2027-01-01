import { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Smartphone,
} from 'lucide-react';
import type { SubscriptionStatus } from '../utils/userAccountService';

interface PendingApprovalGateProps {
  userName: string;
  userEmail: string;
  subscriptionStatus: SubscriptionStatus;
  showInstallButton: boolean;
  isInstalled: boolean;
  vpnWarning: boolean;
  onOpenInstall: () => void;
  onRequestAccess: () => Promise<void>;
  onCheckStatus: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function PendingApprovalGate({
  userName,
  userEmail,
  subscriptionStatus,
  showInstallButton,
  isInstalled,
  vpnWarning,
  onOpenInstall,
  onRequestAccess,
  onCheckStatus,
  onSignOut,
}: PendingApprovalGateProps) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const isPending = subscriptionStatus === 'pending';

  const handleRequest = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await onRequestAccess();
      setFeedback({
        kind: 'success',
        text: 'Request sent! Once the owner clicks Allow next to your email, this app opens automatically.',
      });
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Could not send request right now. Please check your connection and try again.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCheck = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await onCheckStatus();
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Could not check status right now. Please try again.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="min-h-dvh flex flex-col bg-[#f3f2f1] text-[#201f1e]"
      data-testid="owner-approval-gate"
    >
      <header className="bg-[#185abd] text-white px-4 h-12 flex items-center justify-between gap-2 shrink-0 pt-[env(safe-area-inset-top)] shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-[5px] overflow-hidden bg-[#0a1732] ring-1 ring-white/25 shadow-sm shrink-0">
            <img
              src="/assets/aistudio/Gemini_Generated_Image_d616e6879ed27705__1__64f5b802.jpeg"
              alt="Digi-MBS logo"
              className="w-full h-full object-cover scale-[1.85] origin-[50%_40%]"
            />
          </span>
          <span className="font-display text-sm font-bold tracking-tight truncate">Digi-MBS</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {showInstallButton && !isInstalled && (
            <button
              type="button"
              data-testid="approval-gate-install-btn"
              onClick={onOpenInstall}
              className="py-1 px-2.5 text-xs font-medium whitespace-nowrap rounded-sm bg-white/15 hover:bg-white/25 text-white border border-white/25 inline-flex items-center gap-1.5 transition-colors"
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Install App</span>
            </button>
          )}
          <button
            type="button"
            data-testid="approval-gate-signout-btn"
            onClick={() => void onSignOut()}
            className="py-1 px-2.5 text-xs font-medium whitespace-nowrap rounded-sm bg-white/10 hover:bg-white/20 text-white border border-white/20 inline-flex items-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-[440px] rounded-md border border-[#c8c6c4] bg-white shadow-2xl overflow-hidden">
          <div className="px-5 py-4 bg-[#185abd] text-white flex items-center gap-2.5">
            {isPending ? (
              <Clock className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
            ) : (
              <Bell className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <h1 className="text-sm font-bold leading-tight">
                {isPending ? 'Waiting for Owner Approval' : 'Owner Approval Required'}
              </h1>
              <p className="text-[11px] text-blue-100 mt-0.5 truncate">
                Free download, free install &amp; free account complete
              </p>
            </div>
          </div>

          <div className="p-5 space-y-4">
            {/* Signed-in user info */}
            <div className="rounded-sm bg-[#faf9f8] border border-slate-200 px-3.5 py-2.5">
              <p className="text-xs font-bold text-slate-900 truncate">{userName || 'Digi-MBS User'}</p>
              <p className="text-[11px] text-slate-600 truncate">{userEmail}</p>
            </div>

            {/* Clear 3-step access status */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2.5 rounded-sm border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[#14532d]">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="font-semibold">
                  1. Free Download &amp; Install {isInstalled ? '(Installed)' : '(Available free)'}
                </span>
              </div>
              <div className="flex items-center gap-2.5 rounded-sm border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[#14532d]">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="font-semibold">2. Free Account Created</span>
              </div>
              <div
                className={`flex items-center gap-2.5 rounded-sm border px-3 py-2 ${
                  isPending
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-blue-200 bg-blue-50/70 text-[#0f4799]'
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="font-semibold">
                  {isPending
                    ? '3. Owner Approval — Pending'
                    : '3. Owner Approval — Tap Subscribe below'}
                </span>
              </div>
            </div>

            {/* VPN Policy Notice */}
            <div
              role={vpnWarning ? 'alert' : 'note'}
              data-testid="approval-vpn-policy-notice"
              className={`rounded-sm border px-3 py-2.5 flex items-start gap-2 text-xs ${
                vpnWarning
                  ? 'border-red-300 bg-red-50 text-red-800'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="leading-snug">
                <p className="font-bold">
                  {vpnWarning ? 'VPN / Proxy Extension Detected' : 'VPN Not Allowed'}
                </p>
                <p className="text-[11px] mt-0.5">
                  {vpnWarning
                    ? 'Please turn off your VPN or proxy extension in browser settings and reload the page.'
                    : 'Please make sure any VPN or proxy is turned off before using Digi-MBS.'}
                </p>
              </div>
            </div>

            {feedback && (
              <p
                role={feedback.kind === 'error' ? 'alert' : 'status'}
                className={`text-xs font-medium rounded-sm px-3 py-2 border ${
                  feedback.kind === 'error'
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-emerald-200 bg-emerald-50 text-[#14532d]'
                }`}
              >
                {feedback.text}
              </p>
            )}

            {/* Primary Action */}
            {isPending ? (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-600 leading-relaxed text-center">
                  Your request is visible to the app owner. As soon as the owner clicks{' '}
                  <strong className="text-[#14532d]">Allow</strong> next to your email, Digi-MBS
                  will open automatically.
                </p>
                <button
                  type="button"
                  data-testid="approval-check-status-btn"
                  disabled={busy}
                  onClick={() => void handleCheck()}
                  className="w-full h-10 rounded-sm bg-[#185abd] hover:bg-[#134a9e] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>Check Approval Status</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-testid="approval-request-access-btn"
                disabled={busy}
                onClick={() => void handleRequest()}
                className="w-full h-10 rounded-sm bg-[#185abd] hover:bg-[#134a9e] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Bell className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Subscribe / Request Owner Approval</span>
              </button>
            )}

            {showInstallButton && !isInstalled && (
              <button
                type="button"
                onClick={onOpenInstall}
                className="w-full h-9 rounded-sm border border-[#c8c6c4] bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#185abd]" aria-hidden="true" />
                <span>Free Download &amp; Install App</span>
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
