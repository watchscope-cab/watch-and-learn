import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Smartphone,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  NAME_MAX_LENGTH,
  EMAIL_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  getFriendlyAccountError,
  validateEmailInput,
  validateSignInInput,
  validateSignUpInput,
  type AccountFieldErrors,
} from '../utils/accountValidation';
import {
  sendAccountPasswordReset,
  signInWithEmail,
  signInWithGoogleBasic,
  signUpWithNameAndEmail,
  type UserProfileDoc,
} from '../utils/userAccountService';

export type AuthModalMode = 'signup' | 'signin';

interface AuthModalProps {
  open: boolean;
  initialMode?: AuthModalMode;
  onClose?: () => void;
  onAuthenticated: (profile: UserProfileDoc | null) => void;
  required?: boolean;
  showInstallButton?: boolean;
  onOpenInstall?: () => void;
}

export function AuthModal({
  open,
  initialMode = 'signup',
  onClose,
  onAuthenticated,
  required = false,
  showInstallButton = false,
  onOpenInstall,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<AccountFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setFieldErrors({});
    setFormError(null);
    setFormNotice(null);
    setPassword('');
    setShowPassword(false);
    const t = window.setTimeout(() => {
      if (initialMode === 'signup') {
        nameInputRef.current?.focus();
      } else {
        emailInputRef.current?.focus();
      }
    }, 30);
    return () => window.clearTimeout(t);
  }, [open, initialMode]);

  useEffect(() => {
    if (!open || required || !onClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy && !googleBusy) {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, required, busy, googleBusy, onClose]);

  if (!open) return null;

  const switchMode = (nextMode: AuthModalMode) => {
    setMode(nextMode);
    setFieldErrors({});
    setFormError(null);
    setFormNotice(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormNotice(null);

    if (mode === 'signup') {
      const check = validateSignUpInput(name, email, password);
      setFieldErrors(check.errors);
      if (!check.valid) return;

      setBusy(true);
      try {
        const result = await signUpWithNameAndEmail(
          check.data.name,
          check.data.email,
          check.data.password,
        );
        onAuthenticated(result.profile);
        setName('');
        setEmail('');
        setPassword('');
        onClose?.();
      } catch (err) {
        setFormError(getFriendlyAccountError(err));
      } finally {
        setBusy(false);
      }
    } else {
      const check = validateSignInInput(email, password);
      setFieldErrors(check.errors);
      if (!check.valid) return;

      setBusy(true);
      try {
        const result = await signInWithEmail(check.data.email, check.data.password);
        onAuthenticated(result.profile);
        setPassword('');
        onClose?.();
      } catch (err) {
        setFormError(getFriendlyAccountError(err));
      } finally {
        setBusy(false);
      }
    }
  };

  const handleForgotPassword = async () => {
    setFormError(null);
    setFormNotice(null);
    const err = validateEmailInput(email);
    if (err) {
      setFieldErrors((prev) => ({ ...prev, email: err }));
      emailInputRef.current?.focus();
      return;
    }
    setBusy(true);
    try {
      await sendAccountPasswordReset(email);
      setFormNotice('Password reset link sent. Check your email inbox.');
    } catch (resetErr) {
      setFormError(getFriendlyAccountError(resetErr));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleContinue = async () => {
    setFormError(null);
    setFormNotice(null);
    setGoogleBusy(true);
    try {
      const result = await signInWithGoogleBasic();
      onAuthenticated(result.profile);
      onClose?.();
    } catch (err) {
      setFormError(getFriendlyAccountError(err));
    } finally {
      setGoogleBusy(false);
    }
  };

  const isDisabled = busy || googleBusy;

  const card = (
    <div className="w-full max-w-[420px] rounded-md border border-[#c8c6c4] bg-white shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 bg-[#185abd] text-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-[5px] overflow-hidden bg-[#0a1732] ring-1 ring-white/25 shrink-0">
            <img
              src="/assets/aistudio/Gemini_Generated_Image_d616e6879ed27705__1__64f5b802.jpeg"
              alt="Digi-MBS logo"
              className="w-full h-full object-cover scale-[1.85] origin-[50%_40%]"
            />
          </span>
          <h2 id="auth-modal-title" className="text-sm font-bold tracking-normal truncate">
            {mode === 'signup' ? 'Create Account' : 'Sign in to Digi-MBS'}
          </h2>
        </div>
        {!required && onClose && (
          <button
            type="button"
            onClick={onClose}
            disabled={isDisabled}
            aria-label="Close sign-up dialog"
            className="w-7 h-7 rounded-sm inline-flex items-center justify-center text-white/90 hover:bg-white/15 hover:text-white transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 border-b border-[#e1dfdd] bg-[#f3f2f1]" role="tablist">
          <button
            type="button"
            role="tab"
            data-testid="auth-tab-signup"
            aria-selected={mode === 'signup'}
            onClick={() => switchMode('signup')}
            disabled={isDisabled}
            className={`py-2.5 text-xs font-semibold transition-colors ${
              mode === 'signup'
                ? 'bg-white text-[#185abd] border-b-2 border-[#185abd]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            role="tab"
            data-testid="auth-tab-signin"
            aria-selected={mode === 'signin'}
            onClick={() => switchMode('signin')}
            disabled={isDisabled}
            className={`py-2.5 text-xs font-semibold transition-colors ${
              mode === 'signin'
                ? 'bg-white text-[#185abd] border-b-2 border-[#185abd]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sign In
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5">
          {formError && (
            <div
              role="alert"
              data-testid="auth-form-error"
              className="mb-4 flex items-start gap-2 rounded-sm border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="leading-relaxed">{formError}</span>
            </div>
          )}

          {formNotice && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2 rounded-sm border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800"
            >
              <CheckCircle2
                className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span className="leading-relaxed">{formNotice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-name-input"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={nameInputRef}
                    id="auth-name-input"
                    data-testid="auth-name-input"
                    type="text"
                    name="name"
                    autoComplete="name"
                    maxLength={NAME_MAX_LENGTH}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (fieldErrors.name) {
                        setFieldErrors((prev) => ({ ...prev, name: undefined }));
                      }
                    }}
                    placeholder="Enter your full name"
                    disabled={isDisabled}
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? 'auth-name-error' : undefined}
                    className={`w-full h-10 pl-9 pr-3 rounded-sm border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#185abd]/25 focus:border-[#185abd] disabled:bg-slate-50 ${
                      fieldErrors.name ? 'border-red-400' : 'border-[#c8c6c4]'
                    }`}
                  />
                </div>
                {fieldErrors.name && (
                  <p id="auth-name-error" className="mt-1 text-[11px] text-red-600">
                    {fieldErrors.name}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email-input"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                E-Mail
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={emailInputRef}
                  id="auth-email-input"
                  data-testid="auth-email-input"
                  type="email"
                  name="email"
                  autoComplete="email"
                  maxLength={EMAIL_MAX_LENGTH}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  placeholder="name@example.com"
                  disabled={isDisabled}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
                  className={`w-full h-10 pl-9 pr-3 rounded-sm border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#185abd]/25 focus:border-[#185abd] disabled:bg-slate-50 ${
                    fieldErrors.email ? 'border-red-400' : 'border-[#c8c6c4]'
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p id="auth-email-error" className="mt-1 text-[11px] text-red-600">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="auth-password-input"
                  className="block text-xs font-semibold text-slate-700"
                >
                  {mode === 'signup' ? 'Create Password' : 'Password'}
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={isDisabled}
                    className="text-[11px] font-medium text-[#185abd] hover:underline disabled:opacity-50"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-password-input"
                  data-testid="auth-password-input"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  placeholder={
                    mode === 'signup'
                      ? `At least ${PASSWORD_MIN_LENGTH} characters`
                      : 'Enter your password'
                  }
                  disabled={isDisabled}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
                  className={`w-full h-10 pl-9 pr-10 rounded-sm border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#185abd]/25 focus:border-[#185abd] disabled:bg-slate-50 ${
                    fieldErrors.password ? 'border-red-400' : 'border-[#c8c6c4]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="w-8 h-8 absolute right-1 top-1/2 -translate-y-1/2 inline-flex items-center justify-center text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="auth-password-error" className="mt-1 text-[11px] text-red-600">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              data-testid="auth-submit-btn"
              disabled={isDisabled}
              className="w-full h-10 rounded-sm bg-[#185abd] hover:bg-[#134a9e] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{mode === 'signup' ? 'Create Account' : 'Sign In'}</span>
            </button>
          </form>

          {/* Divider */}
          <div className="my-4 flex items-center gap-3">
            <div className="flex-1 h-px bg-[#e1dfdd]" />
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              or
            </span>
            <div className="flex-1 h-px bg-[#e1dfdd]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleContinue}
            disabled={isDisabled}
            data-testid="auth-google-btn"
            className="w-full h-10 rounded-sm bg-white hover:bg-slate-50 border border-[#c8c6c4] text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
          >
            {googleBusy ? (
              <Loader2 className="w-4 h-4 animate-spin text-slate-500" aria-hidden="true" />
            ) : (
              <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
            )}
            <span>Sign in with Gmail</span>
          </button>

          <p className="mt-4 text-center text-[11px] text-slate-500">
            {mode === 'signup' ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="font-semibold text-[#185abd] hover:underline"
                >
                  Sign In
                </button>
              </>
            ) : (
              <>
                New to Digi-MBS?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="font-semibold text-[#185abd] hover:underline"
                >
                  Create an account
                </button>
              </>
            )}
          </p>
        </div>
      </div>
  );

  if (required) {
    return (
      <div
        className="min-h-dvh flex flex-col bg-[#f3f2f1] text-[#201f1e]"
        data-testid="auth-gate"
      >
        <header className="bg-[#185abd] text-white px-4 h-12 flex items-center justify-between shrink-0 pt-[env(safe-area-inset-top)] shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-[5px] overflow-hidden bg-[#0a1732] ring-1 ring-white/25 shadow-sm shrink-0">
              <img
                src="/assets/aistudio/Gemini_Generated_Image_d616e6879ed27705__1__64f5b802.jpeg"
                alt="Digi-MBS logo"
                className="w-full h-full object-cover scale-[1.85] origin-[50%_40%]"
              />
            </span>
            <span className="font-display text-sm font-bold tracking-tight truncate">
              Digi-MBS
            </span>
          </div>
          {showInstallButton && onOpenInstall && (
            <button
              type="button"
              onClick={onOpenInstall}
              className="py-1 px-2.5 text-xs font-medium whitespace-nowrap shrink-0 rounded-sm bg-white/15 hover:bg-white/25 text-white border border-white/25 inline-flex items-center gap-1.5 transition-colors"
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Install App</span>
            </button>
          )}
        </header>

        <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
          <div className="text-center mb-5 max-w-md">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              Welcome to Digi-MBS
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-600">
              Create your free account or sign in to access your math whiteboard and solver.
            </p>
          </div>
          <div className="w-full max-w-[420px]" data-testid="auth-modal">
            {card}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      data-testid="auth-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDisabled) onClose?.();
      }}
    >
      {card}
    </div>
  );
}
