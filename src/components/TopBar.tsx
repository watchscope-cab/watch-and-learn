import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { MathSolution, WorkspaceTab } from '../types/math';
import type { ExtractedReaderBook } from '../types/bookReader';
import { ChapterExerciseDropdown } from './ChapterExerciseDropdown';
import {
  Bell,
  Calculator,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  FileText,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  Loader2,
  LogOut,
  MailCheck,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  RotateCw,
  Share2,
  Smartphone,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  NAME_MAX_LENGTH,
  getFriendlyAccountError,
  getUserInitials,
  validateNameInput,
} from '../utils/accountValidation';
import type { SubscriptionStatus, UserProfileDoc } from '../utils/userAccountService';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenExport: () => void;
  onPickFiles?: (files: File[]) => void;
  documentTitle?: string;
  showInstallButton?: boolean;
  onOpenInstall?: () => void;
  panelOpen?: boolean;
  onTogglePanel?: () => void;
  accountName?: string | null;
  accountEmail?: string | null;
  emailVerified?: boolean;
  isSignedIn?: boolean;
  authReady?: boolean;
  userProfile?: UserProfileDoc | null;
  onOpenAuth?: (mode: 'signup' | 'signin') => void;
  onUpdateAccountName?: (name: string) => Promise<void>;
  onSendVerificationEmail?: () => Promise<void>;
  onDeleteAllInputData?: () => Promise<void>;
  onSignOut?: () => Promise<void>;
  showOwnerUsersButton?: boolean;
  onOpenOwnerUsers?: () => void;
  onOpenOwnerWhatsApp?: () => void;
  ownerWhatsAppHref?: string;
  onOpenOwnerShareDocs?: () => void;
  subscriptionStatus?: SubscriptionStatus;
  onSubscribe?: () => Promise<void>;
  selectedClass?: number;
  onOpenClassPicker?: () => void;
  landscapeMode?: boolean;
  onToggleLandscape?: () => void;
  readerBooks?: ExtractedReaderBook[];
  onOpenMyDocuments?: () => void;
  onOpenReaderExerciseOnBoard?: (
    solutions: MathSolution[],
    sourceLabel: string,
    showList?: boolean,
    initialIndex?: number,
  ) => void;
  onOpenQuickGuide?: () => void;
}

export function TopBar({
  activeTab,
  onSelectTab,
  onOpenExport,
  onPickFiles,
  documentTitle,
  showInstallButton = false,
  onOpenInstall,
  panelOpen = true,
  onTogglePanel,
  accountName,
  accountEmail,
  emailVerified = false,
  isSignedIn = false,
  authReady = true,
  userProfile,
  onOpenAuth,
  onUpdateAccountName,
  onSendVerificationEmail,
  onDeleteAllInputData,
  onSignOut,
  showOwnerUsersButton = false,
  onOpenOwnerUsers,
  onOpenOwnerWhatsApp,
  ownerWhatsAppHref,
  onOpenOwnerShareDocs,
  subscriptionStatus = 'none',
  onSubscribe,
  selectedClass = 0,
  onOpenClassPicker,
  landscapeMode = false,
  onToggleLandscape,
  readerBooks = [],
  onOpenMyDocuments,
  onOpenReaderExerciseOnBoard,
  onOpenQuickGuide,
}: TopBarProps) {
  const navItems: { id: WorkspaceTab; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'reader', label: 'Book Reader' },
    { id: 'topics', label: 'Topics' },
    { id: 'practice', label: 'Practice' },
    { id: 'figures', label: 'Figures' },
    { id: 'classroom', label: 'Classroom' },
  ];

  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number }>({ top: 68, left: 6 });
  const fileBtnRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [accountMenuPos, setAccountMenuPos] = useState<{ top: number; right: number }>({
    top: 44,
    right: 8,
  });
  const accountBtnRef = useRef<HTMLButtonElement | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [accountBusy, setAccountBusy] = useState(false);
  const [subscribeBusy, setSubscribeBusy] = useState(false);
  const [confirmingDeleteAll, setConfirmingDeleteAll] = useState(false);
  const [accountFeedback, setAccountFeedback] = useState<{
    kind: 'error' | 'success';
    text: string;
  } | null>(null);

  const resolvedName = (userProfile?.name || accountName || '').trim();
  const resolvedEmail = (userProfile?.email || accountEmail || '').trim();
  const initials = getUserInitials(resolvedName, resolvedEmail);

  const cleanDocTitle = (documentTitle || 'Document1').trim();

  const updateMenuPosition = () => {
    const rect = fileBtnRef.current?.getBoundingClientRect();
    if (!rect) return;
    const menuWidth = 248;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - menuWidth - 8));
    setMenuPos({
      top: Math.round(rect.bottom + 2),
      left: Math.round(left),
    });
  };

  useEffect(() => {
    if (!fileMenuOpen) return;
    updateMenuPosition();

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (fileBtnRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setFileMenuOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFileMenuOpen(false);
        fileBtnRef.current?.focus();
      }
    };

    const handleReposition = () => updateMenuPosition();

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [fileMenuOpen]);

  const updateAccountMenuPosition = () => {
    const rect = accountBtnRef.current?.getBoundingClientRect();
    if (!rect) return;
    setAccountMenuPos({
      top: Math.round(rect.bottom + 6),
      right: Math.max(8, Math.round(window.innerWidth - rect.right)),
    });
  };

  useEffect(() => {
    if (!accountMenuOpen) {
      setEditingName(false);
      setConfirmingDeleteAll(false);
      setAccountFeedback(null);
      return;
    }
    updateAccountMenuPosition();

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (accountBtnRef.current?.contains(target) || accountMenuRef.current?.contains(target)) {
        return;
      }
      setAccountMenuOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAccountMenuOpen(false);
        accountBtnRef.current?.focus();
      }
    };

    const handleReposition = () => updateAccountMenuPosition();

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [accountMenuOpen]);

  const handleSaveName = async () => {
    const validationErr = validateNameInput(nameDraft);
    if (validationErr) {
      setAccountFeedback({ kind: 'error', text: validationErr });
      return;
    }
    if (!onUpdateAccountName) return;
    setAccountBusy(true);
    setAccountFeedback(null);
    try {
      await onUpdateAccountName(nameDraft);
      setEditingName(false);
      setAccountFeedback({ kind: 'success', text: 'Name updated.' });
    } catch (err) {
      setAccountFeedback({ kind: 'error', text: getFriendlyAccountError(err) });
    } finally {
      setAccountBusy(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!onSendVerificationEmail) return;
    setAccountBusy(true);
    setAccountFeedback(null);
    try {
      await onSendVerificationEmail();
      setAccountFeedback({ kind: 'success', text: 'Verification email sent.' });
    } catch (err) {
      setAccountFeedback({ kind: 'error', text: getFriendlyAccountError(err) });
    } finally {
      setAccountBusy(false);
    }
  };

  const handleSelectedFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const picked = Array.from(fileList);
    onPickFiles?.(picked);
  };

  return (
    <header className="no-print bg-[#185abd] text-white sticky top-0 z-30 select-none pt-[env(safe-area-inset-top)]">
      {/* Hidden native inputs mounted in TopBar so File menu triggers dialogs synchronously */}
      <input
        ref={uploadInputRef}
        data-testid="file-menu-upload-input"
        type="file"
        multiple
        accept=".docx,.doc,application/msword,.pdf,.txt,.md,.csv,.tsv,image/png,image/jpeg,image/jpg,image/webp,image/*"
        className="hidden"
        onChange={(e) => {
          handleSelectedFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraInputRef}
        data-testid="file-menu-camera-input"
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          handleSelectedFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Row 1: Classic MS Word Blue Title Bar with Quick Access + Document Title */}
      <div className="mobile-landscape-header-row w-full px-2 min-h-10 py-1 flex items-center justify-between gap-2 border-b border-white/10">
        <div className="flex items-center gap-1.5 min-w-0">
          {onTogglePanel && activeTab !== 'home' && activeTab !== 'reader' && (
            <button
              type="button"
              onClick={onTogglePanel}
              aria-pressed={!panelOpen}
              aria-label={panelOpen ? 'Hide side panel' : 'Show side panel'}
              title={panelOpen ? 'Hide Navigation Pane' : 'Show Navigation Pane'}
              className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-sm hover:bg-white/15 text-white/95 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white shrink-0"
            >
              {panelOpen ? (
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}

          <div
            data-testid="topbar-brand-share-stack"
            className="flex flex-col items-stretch justify-center gap-0.5 shrink-0"
          >
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onSelectTab('home');
              }}
              className="font-display text-[13px] sm:text-sm font-bold tracking-tight text-white whitespace-nowrap shrink-0 inline-flex items-center gap-2 px-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-[5px] overflow-hidden bg-[#0a1732] ring-1 ring-white/25 shadow-sm shrink-0">
                <img
                  src="/assets/aistudio/Gemini_Generated_Image_d616e6879ed27705__1__64f5b802.jpeg"
                  alt="Digi-MBS logo"
                  className="w-full h-full object-cover scale-[1.85] origin-[50%_40%]"
                />
              </span>
              <span>Digi-MBS</span>
            </a>

            {showOwnerUsersButton && onOpenOwnerShareDocs && (
              <button
                type="button"
                data-testid="topbar-owner-share-docs-btn"
                onClick={onOpenOwnerShareDocs}
                title="Owner only: Share Digi-MBS Documents with people"
                aria-label="Share Digi-MBS Documents"
                className="h-5 px-1.5 sm:px-2 text-[10px] font-bold whitespace-nowrap rounded-sm bg-white/95 hover:bg-white text-[#185abd] border border-white inline-flex items-center justify-center gap-1 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Share2 className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                <span>Share</span>
              </button>
            )}
          </div>

          <span className="hidden md:inline-block h-4 w-px bg-white/25 mx-1" aria-hidden="true" />

          <span
            className="hidden md:inline-flex items-center gap-1.5 text-xs text-white/85 truncate max-w-[320px]"
            title={cleanDocTitle}
          >
            <FileText className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />
            <span className="truncate font-medium">{cleanDocTitle}</span>
            <span className="text-white/55 shrink-0">— Document</span>
          </span>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Stacked Pair 1: USERs (owner) or Subscribe (user) with Class button directly under it */}
          {((showOwnerUsersButton && onOpenOwnerUsers) ||
            (isSignedIn && !showOwnerUsersButton && onSubscribe) ||
            (onOpenClassPicker && isSignedIn)) && (
            <div
              data-testid="topbar-users-class-stack"
              className="flex flex-col items-stretch justify-center gap-0.5 shrink-0"
            >
              {showOwnerUsersButton && onOpenOwnerUsers && (
                <button
                  type="button"
                  data-testid="topbar-owner-users-btn"
                  onClick={onOpenOwnerUsers}
                  className="h-6 px-1.5 sm:px-2 text-[11px] font-bold whitespace-nowrap rounded-sm bg-amber-300 hover:bg-amber-200 text-slate-900 border border-amber-400/70 inline-flex items-center justify-center gap-1 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  title="Owner only: View registered accounts & Allow subscribed users"
                >
                  <Users className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>USERs</span>
                </button>
              )}

              {!showOwnerUsersButton && isSignedIn && onSubscribe && (
                <button
                  type="button"
                  data-testid="topbar-subscribe-btn"
                  disabled={subscribeBusy || subscriptionStatus === 'allowed' || subscriptionStatus === 'pending'}
                  onClick={() => {
                    if (subscriptionStatus !== 'none' || subscribeBusy) return;
                    setSubscribeBusy(true);
                    void onSubscribe().finally(() => setSubscribeBusy(false));
                  }}
                  title={
                    subscriptionStatus === 'allowed'
                      ? 'Subscribed and allowed by the app owner'
                      : subscriptionStatus === 'pending'
                        ? 'Subscription request sent — waiting for owner approval'
                        : 'Click to subscribe to Digi-MBS'
                  }
                  className={`h-6 px-1.5 sm:px-2 text-[11px] font-bold whitespace-nowrap rounded-sm border inline-flex items-center justify-center gap-1 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    subscriptionStatus === 'allowed'
                      ? 'bg-emerald-50 text-[#14532d] border-emerald-300 cursor-default'
                      : subscriptionStatus === 'pending'
                        ? 'bg-amber-50 text-amber-900 border-amber-300 cursor-default'
                        : 'bg-amber-300 hover:bg-amber-200 text-slate-900 border-amber-400/70'
                  }`}
                >
                  {subscribeBusy ? (
                    <Loader2 className="w-3 h-3 animate-spin shrink-0" aria-hidden="true" />
                  ) : subscriptionStatus === 'allowed' ? (
                    <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                  ) : subscriptionStatus === 'pending' ? (
                    <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                  ) : (
                    <Bell className="w-3 h-3 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {subscriptionStatus === 'allowed'
                      ? 'Allowed'
                      : subscriptionStatus === 'pending'
                        ? 'Pending'
                        : 'Subscribe'}
                  </span>
                </button>
              )}

              {onOpenClassPicker && isSignedIn && (
                <button
                  type="button"
                  data-testid="topbar-class-btn"
                  onClick={onOpenClassPicker}
                  className="h-5 px-1.5 sm:px-2 text-[10px] font-semibold whitespace-nowrap rounded-sm bg-white/10 hover:bg-white/20 text-white/95 border border-white/25 inline-flex items-center justify-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  title="Select your class (Class 1 to Class 12)"
                >
                  <GraduationCap className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                  <span>{selectedClass >= 1 ? `Class ${selectedClass}` : 'Class'}</span>
                </button>
              )}
            </div>
          )}

          {/* Stacked Pair 2: My Documents with Landscape button directly under it */}
          {((isSignedIn && onOpenMyDocuments) || onToggleLandscape) && (
            <div
              data-testid="topbar-docs-landscape-stack"
              className="flex flex-col items-stretch justify-center gap-0.5 shrink-0"
            >
              {isSignedIn && onOpenMyDocuments && (
                <button
                  type="button"
                  data-testid="topbar-my-documents-btn"
                  onClick={onOpenMyDocuments}
                  title="My Documents — Saved privately to your account"
                  className="h-6 px-2 sm:px-2.5 text-[11px] font-bold whitespace-nowrap rounded-sm bg-white/15 hover:bg-white/25 text-white border border-white/30 inline-flex items-center justify-center gap-1 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <FolderOpen className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">My Documents</span>
                  <span className="sm:hidden">Docs</span>
                  {readerBooks.length > 0 && (
                    <span className="min-w-[15px] h-3.5 px-1 rounded-full bg-white text-[#185abd] text-[9px] font-bold inline-flex items-center justify-center">
                      {readerBooks.length}
                    </span>
                  )}
                </button>
              )}

              {onToggleLandscape && (
                <button
                  type="button"
                  data-testid="topbar-landscape-btn"
                  onClick={onToggleLandscape}
                  aria-pressed={landscapeMode}
                  title={landscapeMode ? 'Exit landscape view' : 'Switch to landscape view'}
                  className={`h-5 px-2 sm:px-2.5 text-[10px] font-semibold whitespace-nowrap rounded-sm border inline-flex items-center justify-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    landscapeMode
                      ? 'bg-white text-[#185abd] border-white shadow-sm'
                      : 'bg-white/10 hover:bg-white/20 text-white/95 border-white/25'
                  }`}
                >
                  <RotateCw className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                  <span>{landscapeMode ? 'Portrait' : 'Landscape'}</span>
                </button>
              )}
            </div>
          )}

          {onOpenAuth && authReady && !isSignedIn && (
            <button
              type="button"
              data-testid="topbar-signup-btn"
              onClick={() => onOpenAuth('signup')}
              className="py-1 px-2 text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 rounded-sm bg-white/15 hover:bg-white/25 text-white border border-white/25 inline-flex items-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <UserPlus className="w-3.5 h-3.5 hidden sm:inline shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Create Account</span>
              <span className="sm:hidden">Sign Up</span>
            </button>
          )}

          {/* Stacked Pair 3: Account ID with owner-only WhatsApp button directly under it */}
          {isSignedIn && (
            <div
              data-testid="topbar-account-whatsapp-stack"
              className="flex flex-col items-stretch justify-center gap-0.5 shrink-0"
            >
              <button
                ref={accountBtnRef}
                type="button"
                data-testid="topbar-account-btn"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                onClick={() => {
                  if (!accountMenuOpen) updateAccountMenuPosition();
                  setAccountMenuOpen((v) => !v);
                }}
                className="h-6 pl-0.5 pr-1.5 sm:pr-2 rounded-sm bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 max-w-[140px] sm:max-w-[180px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white shrink-0"
                title={resolvedEmail || resolvedName || 'Account'}
              >
                <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-white text-[#185abd] text-[9px] font-bold inline-flex items-center justify-center shrink-0">
                  {initials}
                </span>
                <span className="hidden sm:inline truncate">
                  {resolvedName || resolvedEmail || 'Account'}
                </span>
                <ChevronDown className="w-3 h-3 shrink-0 opacity-85" aria-hidden="true" />
              </button>

              {showOwnerUsersButton &&
                (ownerWhatsAppHref ? (
                  <a
                    href={ownerWhatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="topbar-owner-whatsapp-btn"
                    title="Share Digi-MBS app link directly on WhatsApp"
                    aria-label="Share Digi-MBS app link on WhatsApp"
                    className="h-5 px-1.5 sm:px-2 text-[10px] font-bold whitespace-nowrap rounded-sm bg-[#25d366] hover:bg-[#1ebe5a] text-slate-950 border border-emerald-300/80 inline-flex items-center justify-center gap-1 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <MessageCircle className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                ) : (
                  onOpenOwnerWhatsApp && (
                    <button
                      type="button"
                      data-testid="topbar-owner-whatsapp-btn"
                      onClick={onOpenOwnerWhatsApp}
                      title="Owner only: Share app on WhatsApp & change WhatsApp number"
                      aria-label="Share app on WhatsApp"
                      className="h-5 px-1.5 sm:px-2 text-[10px] font-bold whitespace-nowrap rounded-sm bg-[#25d366] hover:bg-[#1ebe5a] text-slate-950 border border-emerald-300/80 inline-flex items-center justify-center gap-1 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <MessageCircle className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </button>
                  )
                ))}
            </div>
          )}

          {/* Stacked Pair 4: Export Sheet with Install button directly under it */}
          <div
            data-testid="topbar-export-install-stack"
            className="flex flex-col items-stretch justify-center gap-0.5 shrink-0"
          >
            <button
              type="button"
              data-testid="topbar-export-btn"
              onClick={onOpenExport}
              aria-label="Export Sheet"
              className="h-6 px-2 sm:px-2.5 rounded-sm bg-white hover:bg-blue-50 text-[#185abd] text-[11px] font-bold inline-flex items-center justify-center gap-1 shadow-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-1 focus-visible:ring-offset-[#185abd]"
            >
              <Download className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Export Sheet</span>
              <span className="sm:hidden">Export</span>
            </button>

            {showInstallButton && onOpenInstall && (
              <button
                type="button"
                data-testid="topbar-install-btn"
                onClick={onOpenInstall}
                className="h-5 px-2 sm:px-2.5 text-[10px] font-semibold whitespace-nowrap rounded-sm bg-white/15 hover:bg-white/25 text-white border border-white/25 inline-flex items-center justify-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Smartphone className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Install App</span>
                <span className="sm:hidden">Install</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Connected MS Word Ribbon Tab Strip with File Menu */}
      <nav
        aria-label="Workspace views"
        className="mobile-landscape-tab-strip w-full px-1 sm:px-2 pt-1 flex items-end justify-start gap-0 sm:gap-0.5 overflow-x-auto no-scrollbar"
      >
        <button
          ref={fileBtnRef}
          type="button"
          data-testid="file-menu-btn"
          aria-haspopup="menu"
          aria-expanded={fileMenuOpen}
          onClick={() => {
            if (!fileMenuOpen) updateMenuPosition();
            setFileMenuOpen((v) => !v);
          }}
          className={`mobile-landscape-tab relative px-2 sm:px-4 h-8 sm:h-7 text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 rounded-t-[3px] inline-flex items-center gap-0.5 sm:gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset ${
            fileMenuOpen
              ? 'bg-white text-[#185abd]'
              : activeTab === 'solver'
                ? 'bg-[#0a3573] text-white hover:bg-[#082c61] border-b-2 border-white/90'
                : 'bg-[#0f4799] text-white hover:bg-[#0c3c82]'
          }`}
        >
          <span>File</span>
          <ChevronDown
            className={`w-3 h-3 transition-transform ${fileMenuOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`mobile-landscape-tab relative px-2 sm:px-4 h-8 sm:h-7 text-[11px] sm:text-xs whitespace-nowrap shrink-0 rounded-t-[3px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset ${
                isActive
                  ? 'bg-[#f3f2f1] text-[#185abd] font-semibold'
                  : 'text-white/95 hover:bg-white/15 font-medium'
              }`}
            >
              {item.label}
            </button>
          );
        })}

        {readerBooks.length > 0 && onOpenReaderExerciseOnBoard && (
          <div className="shrink-0 pl-1">
            <ChapterExerciseDropdown
              books={readerBooks}
              onOpenOnBoard={onOpenReaderExerciseOnBoard}
              variant="topbar"
              label="Chapters"
              testId="topbar-chapter-exercise-dropdown-btn"
            />
          </div>
        )}
      </nav>

      {/* Portal-rendered File Dropdown Menu (never clipped on desktop or mobile) */}
      {fileMenuOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            data-testid="file-menu-dropdown"
            aria-label="File menu"
            style={{
              position: 'fixed',
              top: menuPos.top,
              left: menuPos.left,
              width: 248,
              zIndex: 130,
            }}
            className="rounded-sm border border-[#c8c6c4] bg-white shadow-xl py-1 text-slate-900"
          >
            <button
              type="button"
              role="menuitem"
              data-testid="file-menu-solver-btn"
              onClick={() => {
                setFileMenuOpen(false);
                onSelectTab('solver');
              }}
              className={`w-full px-3 py-2.5 min-h-[44px] text-left flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:bg-[#eff6ff] ${
                activeTab === 'solver'
                  ? 'bg-[#eff6ff] hover:bg-[#dbeafe]'
                  : 'hover:bg-[#f3f2f1]'
              }`}
            >
              <span className="w-8 h-8 rounded-sm bg-blue-50 text-[#185abd] inline-flex items-center justify-center shrink-0">
                <Calculator className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <span>Solver</span>
                  {activeTab === 'solver' && (
                    <span className="text-[10px] font-semibold text-[#185abd]">Active</span>
                  )}
                </span>
                <span className="block text-[11px] text-slate-500">
                  Type & solve math step by step
                </span>
              </span>
            </button>

            <div className="my-1 border-t border-slate-100" />

            <button
              type="button"
              role="menuitem"
              data-testid="file-menu-reader-btn"
              onClick={() => {
                setFileMenuOpen(false);
                onSelectTab('reader');
              }}
              className={`w-full px-3 py-2.5 min-h-[44px] text-left flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:bg-[#eff6ff] ${
                activeTab === 'reader'
                  ? 'bg-[#eff6ff] hover:bg-[#dbeafe]'
                  : 'hover:bg-[#f3f2f1]'
              }`}
            >
              <span className="w-8 h-8 rounded-sm bg-indigo-50 text-indigo-700 inline-flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <span>Book Reader</span>
                  {activeTab === 'reader' && (
                    <span className="text-[10px] font-semibold text-[#185abd]">Active</span>
                  )}
                </span>
                <span className="block text-[11px] text-slate-500">
                  Extract chapters, examples & exercises
                </span>
              </span>
            </button>

            {isSignedIn && onOpenMyDocuments && (
              <>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  role="menuitem"
                  data-testid="file-menu-my-documents-btn"
                  onClick={() => {
                    setFileMenuOpen(false);
                    onOpenMyDocuments();
                  }}
                  className="w-full px-3 py-2.5 min-h-[44px] text-left hover:bg-[#f3f2f1] flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:bg-[#eff6ff]"
                >
                  <span className="w-8 h-8 rounded-sm bg-amber-50 text-amber-700 inline-flex items-center justify-center shrink-0">
                    <FolderOpen className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                      <span>My Documents</span>
                      {readerBooks.length > 0 && (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-blue-50 text-[#185abd]">
                          {readerBooks.length}
                        </span>
                      )}
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      Your private saved books &amp; files
                    </span>
                  </span>
                </button>
              </>
            )}

            <div className="my-1 border-t border-slate-100" />

            <button
              type="button"
              role="menuitem"
              data-testid="file-menu-upload-btn"
              onClick={() => {
                setFileMenuOpen(false);
                uploadInputRef.current?.click();
              }}
              className="w-full px-3 py-2.5 text-left hover:bg-[#f3f2f1] flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:bg-[#eff6ff]"
            >
              <span className="w-8 h-8 rounded-sm bg-[#eff6ff] text-[#185abd] inline-flex items-center justify-center shrink-0">
                <Upload className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-slate-900">Upload File</span>
                <span className="block text-[11px] text-slate-500">
                  PDF, Word, Text, or Photos
                </span>
              </span>
            </button>

            <div className="my-1 border-t border-slate-100" />

            <button
              type="button"
              role="menuitem"
              data-testid="file-menu-camera-btn"
              onClick={() => {
                setFileMenuOpen(false);
                cameraInputRef.current?.click();
              }}
              className="w-full px-3 py-2.5 text-left hover:bg-[#f3f2f1] flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:bg-[#eff6ff]"
            >
              <span className="w-8 h-8 rounded-sm bg-emerald-50 text-emerald-700 inline-flex items-center justify-center shrink-0">
                <Camera className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-slate-900">Scan Camera</span>
                <span className="block text-[11px] text-slate-500">
                  Take a photo of a math page
                </span>
              </span>
            </button>

            {onOpenQuickGuide && (
              <>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  role="menuitem"
                  data-testid="file-menu-guide-btn"
                  onClick={() => {
                    setFileMenuOpen(false);
                    onOpenQuickGuide();
                  }}
                  className="w-full px-3 py-2.5 text-left hover:bg-[#f3f2f1] flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:bg-[#eff6ff]"
                >
                  <span className="w-8 h-8 rounded-sm bg-slate-100 text-slate-700 inline-flex items-center justify-center shrink-0">
                    <HelpCircle className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-slate-900">
                      Quick Guide &amp; Shortcuts
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      Windows keys &amp; mobile tips (?)
                    </span>
                  </span>
                </button>
              </>
            )}
          </div>,
          document.body,
        )}
      {/* Portal-rendered Account Dropdown Menu */}
      {accountMenuOpen &&
        isSignedIn &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={accountMenuRef}
            role="menu"
            data-testid="account-menu-dropdown"
            aria-label="Account menu"
            style={{
              position: 'fixed',
              top: accountMenuPos.top,
              right: accountMenuPos.right,
              width: 272,
              zIndex: 135,
            }}
            className="rounded-md border border-[#c8c6c4] bg-white shadow-xl overflow-hidden text-slate-900"
          >
            <div className="p-3.5 bg-[#f8f9fa] border-b border-slate-200">
              <div className="flex items-start gap-2.5">
                <span className="w-9 h-9 rounded-full bg-[#185abd] text-white text-xs font-bold inline-flex items-center justify-center shrink-0">
                  {initials}
                </span>
                <div className="min-w-0 flex-1">
                  {editingName ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={nameDraft}
                        maxLength={NAME_MAX_LENGTH}
                        onChange={(e) => setNameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handleSaveName();
                          if (e.key === 'Escape') setEditingName(false);
                        }}
                        aria-label="Edit your name"
                        autoFocus
                        className="w-full h-7 px-2 text-xs rounded-sm border border-[#185abd] focus:outline-none focus:ring-2 focus:ring-[#185abd]/20"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveName()}
                        disabled={accountBusy}
                        aria-label="Save name"
                        className="w-7 h-7 rounded-sm bg-[#185abd] text-white inline-flex items-center justify-center hover:bg-[#134a9e] disabled:opacity-50 shrink-0"
                      >
                        {accountBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingName(false);
                          setAccountFeedback(null);
                        }}
                        aria-label="Cancel editing name"
                        className="w-7 h-7 rounded-sm border border-slate-300 text-slate-600 inline-flex items-center justify-center hover:bg-slate-100 shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {resolvedName || 'Digi-MBS User'}
                      </p>
                      {onUpdateAccountName && (
                        <button
                          type="button"
                          onClick={() => {
                            setNameDraft(resolvedName);
                            setAccountFeedback(null);
                            setEditingName(true);
                          }}
                          aria-label="Edit name"
                          className="p-1 rounded-sm text-slate-400 hover:text-[#185abd] hover:bg-blue-50 shrink-0"
                        >
                          <Pencil className="w-3 h-3" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{resolvedEmail}</p>
                </div>
              </div>

              {accountFeedback && (
                <p
                  className={`mt-2 text-[11px] font-medium ${
                    accountFeedback.kind === 'error' ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {accountFeedback.text}
                </p>
              )}
            </div>

            <div className="py-1">
              {!showOwnerUsersButton && onSubscribe && (
                <button
                  type="button"
                  role="menuitem"
                  data-testid="account-subscribe-btn"
                  disabled={subscribeBusy || subscriptionStatus === 'allowed' || subscriptionStatus === 'pending'}
                  onClick={() => {
                    if (subscriptionStatus !== 'none' || subscribeBusy) return;
                    setSubscribeBusy(true);
                    setAccountFeedback(null);
                    void onSubscribe()
                      .then(() => {
                        setAccountFeedback({
                          kind: 'success',
                          text: 'Subscribed! Waiting for owner to Allow.',
                        });
                      })
                      .catch(() => {
                        setAccountFeedback({
                          kind: 'error',
                          text: 'Could not send subscribe request. Please try again.',
                        });
                      })
                      .finally(() => setSubscribeBusy(false));
                  }}
                  className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center gap-2.5 disabled:cursor-default ${
                    subscriptionStatus === 'allowed'
                      ? 'text-[#14532d] bg-emerald-50/70'
                      : subscriptionStatus === 'pending'
                        ? 'text-amber-800 bg-amber-50/70'
                        : 'text-[#185abd] hover:bg-blue-50'
                  }`}
                >
                  {subscriptionStatus === 'allowed' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : subscriptionStatus === 'pending' ? (
                    <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {subscriptionStatus === 'allowed'
                      ? 'Subscribed & Allowed'
                      : subscriptionStatus === 'pending'
                        ? 'Subscription Pending'
                        : 'Subscribe to App'}
                  </span>
                </button>
              )}

              {!emailVerified && onSendVerificationEmail && (
                <button
                  type="button"
                  role="menuitem"
                  disabled={accountBusy}
                  onClick={() => void handleVerifyEmail()}
                  className="w-full px-3.5 py-2 text-left text-xs text-amber-800 hover:bg-amber-50 flex items-center gap-2.5 disabled:opacity-50"
                >
                  <MailCheck className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                  <span>Send verification email</span>
                </button>
              )}

              {onDeleteAllInputData &&
                (confirmingDeleteAll ? (
                  <div className="px-3.5 py-2.5 bg-red-50 border-y border-red-100 space-y-2">
                    <p className="text-[11px] font-medium text-red-800 leading-snug">
                      Delete all saved inputs, history, board output &amp; My Documents?
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="account-confirm-delete-all-data-btn"
                        disabled={accountBusy}
                        onClick={() => {
                          setAccountBusy(true);
                          setAccountFeedback(null);
                          void onDeleteAllInputData()
                            .then(() => {
                              setConfirmingDeleteAll(false);
                              setAccountFeedback({
                                kind: 'success',
                                text: 'All input data deleted. Ready for testing.',
                              });
                            })
                            .catch(() => {
                              setAccountFeedback({
                                kind: 'error',
                                text: 'Could not delete all cloud data right now.',
                              });
                            })
                            .finally(() => {
                              setAccountBusy(false);
                            });
                        }}
                        className="px-2.5 py-1 rounded-sm bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        {accountBusy && <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />}
                        <span>Yes, Delete All</span>
                      </button>
                      <button
                        type="button"
                        disabled={accountBusy}
                        onClick={() => setConfirmingDeleteAll(false)}
                        className="px-2 py-1 rounded-sm border border-slate-300 bg-white text-[11px] font-semibold text-slate-600"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="account-delete-all-data-btn"
                    onClick={() => setConfirmingDeleteAll(true)}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-red-700 hover:bg-red-50 flex items-center gap-2.5"
                  >
                    <Trash2 className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                    <span>Delete All Input Data</span>
                  </button>
                ))}

              {onSignOut && (
                <button
                  type="button"
                  role="menuitem"
                  data-testid="account-signout-btn"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    void onSignOut();
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-2.5"
                >
                  <LogOut className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </div>,
          document.body,
        )}
    </header>
  );
}
