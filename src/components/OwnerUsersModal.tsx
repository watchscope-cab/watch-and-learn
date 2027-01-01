import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  formatShortDate,
  loadAllUsersForOwner,
  OWNER_ADMIN_EMAIL,
  setUserSubscriptionStatusForOwner,
  type AdminUserRecord,
} from '../utils/adminUsersService';
import { getUserInitials } from '../utils/accountValidation';

interface OwnerUsersModalProps {
  open: boolean;
  onClose: () => void;
}

export function OwnerUsersModal({ open, onClose }: OwnerUsersModalProps) {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'allowed'>('all');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const list = await loadAllUsersForOwner();
      setUsers(list);
      setSelectedUid((prev) => {
        if (prev && list.some((u) => u.uid === prev)) return prev;
        return list[0]?.uid ?? null;
      });
    } catch {
      setListError('Could not load users right now. Please check your connection and permissions.');
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setActionFeedback(null);
    void fetchUsers();
  }, [open, fetchUsers]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleToggleAllow = useCallback(async (user: AdminUserRecord) => {
    const nextStatus: 'allowed' | 'none' =
      user.subscriptionStatus === 'allowed' ? 'none' : 'allowed';
    setUpdatingUid(user.uid);
    setActionFeedback(null);
    setUsers((prev) =>
      prev.map((item) =>
        item.uid === user.uid ? { ...item, subscriptionStatus: nextStatus } : item,
      ),
    );
    try {
      await setUserSubscriptionStatusForOwner(user.uid, nextStatus);
      setActionFeedback({
        kind: 'success',
        text:
          nextStatus === 'allowed'
            ? `Allowed ${user.email}`
            : `Removed Allow for ${user.email}`,
      });
    } catch {
      setUsers((prev) =>
        prev.map((item) =>
          item.uid === user.uid
            ? { ...item, subscriptionStatus: user.subscriptionStatus }
            : item,
        ),
      );
      setActionFeedback({
        kind: 'error',
        text: `Could not update access for ${user.email}. Please try again.`,
      });
    } finally {
      setUpdatingUid(null);
    }
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = users.filter((u) => {
      if (statusFilter === 'pending' && u.subscriptionStatus !== 'pending') return false;
      if (statusFilter === 'allowed' && u.subscriptionStatus !== 'allowed') return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.authProvider.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      const rank = (s: AdminUserRecord['subscriptionStatus']) =>
        s === 'pending' ? 0 : s === 'allowed' ? 1 : 2;
      const diff = rank(a.subscriptionStatus) - rank(b.subscriptionStatus);
      if (diff !== 0) return diff;
      return (b.updatedAtMs || b.createdAtMs) - (a.updatedAtMs || a.createdAtMs);
    });
  }, [users, search, statusFilter]);

  const googleCount = useMemo(
    () => users.filter((u) => u.authProvider === 'google').length,
    [users],
  );
  const passwordCount = users.length - googleCount;
  const pendingCount = useMemo(
    () => users.filter((u) => u.subscriptionStatus === 'pending').length,
    [users],
  );
  const allowedCount = useMemo(
    () => users.filter((u) => u.subscriptionStatus === 'allowed').length,
    [users],
  );

  const selectedUser = useMemo(
    () => users.find((u) => u.uid === selectedUid) || null,
    [users, selectedUid],
  );



  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[140] bg-slate-900/55 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-users-title"
      data-testid="owner-users-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-5xl max-h-[88vh] rounded-md border border-[#c8c6c4] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 bg-[#185abd] text-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-sm bg-white/15 inline-flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="owner-users-title" className="text-sm font-bold flex items-center gap-2 truncate">
                <span>USERs</span>
                <span className="text-[10px] font-semibold uppercase tracking-wide bg-white/20 px-1.5 py-0.5 rounded-sm inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                  Owner Only
                </span>
              </h2>
              <p className="text-[11px] text-white/80 truncate">
                Registered accounts directory (private input/output data is hidden)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void fetchUsers()}
              disabled={loadingList}
              aria-label="Refresh users list"
              className="px-2.5 py-1 rounded-sm bg-white/15 hover:bg-white/25 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close USERs panel"
              className="w-8 h-8 rounded-sm hover:bg-white/15 inline-flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Summary & Search Bar */}
        <div className="px-4 sm:px-5 py-3 bg-[#f3f2f1] border-b border-[#d2d0ce] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
            <span className="font-semibold text-slate-900">
              Total: <span className="text-[#185abd]">{users.length}</span>
            </span>
            <span className="text-slate-300">|</span>
            <span>Gmail: <strong>{googleCount}</strong></span>
            <span>Email: <strong>{passwordCount}</strong></span>
            <span className="text-slate-300">|</span>
            <div className="inline-flex items-center gap-1">
              {(['all', 'pending', 'allowed'] as const).map((tab) => {
                const active = statusFilter === tab;
                const label =
                  tab === 'all'
                    ? 'All'
                    : tab === 'pending'
                      ? `Pending (${pendingCount})`
                      : `Allowed (${allowedCount})`;
                return (
                  <button
                    key={tab}
                    type="button"
                    data-testid={`owner-users-filter-${tab}`}
                    onClick={() => setStatusFilter(tab)}
                    className={`px-2 py-0.5 rounded-sm text-[11px] font-semibold border transition-colors ${
                      active
                        ? 'bg-[#185abd] text-white border-[#185abd]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email…"
              aria-label="Search users"
              className="w-full h-8 pl-8 pr-3 rounded-sm border border-[#c8c6c4] bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#185abd]/25 focus:border-[#185abd]"
            />
          </div>
        </div>

        {actionFeedback && (
          <div
            role="status"
            data-testid="owner-users-action-feedback"
            className={`px-4 py-1.5 text-xs font-medium border-b shrink-0 ${
              actionFeedback.kind === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-[#14532d]'
            }`}
          >
            {actionFeedback.text}
          </div>
        )}

        {/* Main Content Split */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[360px_1fr]">
          {/* Users List */}
          <div className="border-b md:border-b-0 md:border-r border-[#d2d0ce] overflow-y-auto max-h-[38vh] md:max-h-none bg-[#faf9f8]">
            {loadingList ? (
              <div className="p-6 flex flex-col items-center justify-center text-xs text-slate-500 gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-[#185abd]" aria-hidden="true" />
                <span>Loading users…</span>
              </div>
            ) : listError ? (
              <div className="p-4 m-3 rounded-sm bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                <span>{listError}</span>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                {users.length === 0 ? 'No users have signed up yet.' : 'No matching users found.'}
              </div>
            ) : (
              <ul className="divide-y divide-slate-200">
                {filteredUsers.map((u) => {
                  const active = u.uid === selectedUid;
                  const isSelfOwner = u.email.trim().toLowerCase() === OWNER_ADMIN_EMAIL;
                  const isAllowed = u.subscriptionStatus === 'allowed';
                  const isPending = u.subscriptionStatus === 'pending';
                  const isBusy = updatingUid === u.uid;
                  return (
                    <li
                      key={u.uid}
                      className={`px-3.5 py-2.5 transition-colors border-l-4 ${
                        active
                          ? 'bg-[#eff6ff] border-[#185abd]'
                          : 'hover:bg-white border-transparent'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedUid(u.uid)}
                        className="w-full text-left flex items-center gap-2.5"
                      >
                        <span className="w-8 h-8 rounded-full bg-[#185abd] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                          {getUserInitials(u.name, u.email)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <p className="text-xs font-bold text-slate-900 truncate">{u.name}</p>
                            <div className="flex items-center gap-1 shrink-0">
                              {isPending && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-sm bg-amber-100 text-amber-900 border border-amber-300">
                                  Requested
                                </span>
                              )}
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-sm ${
                                  u.authProvider === 'google'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-blue-50 text-blue-700 border border-blue-200'
                                }`}
                              >
                                {u.authProvider === 'google' ? 'Gmail' : 'Email'}
                              </span>
                            </div>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Joined: {formatShortDate(u.createdAtMs)}
                          </p>
                        </div>
                      </button>

                      {/* Allow button placed directly in front of user email ID */}
                      <div className="mt-2 pl-10 flex items-center gap-2 min-w-0">
                        {isSelfOwner ? (
                          <span className="h-6 px-2 rounded-sm bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold inline-flex items-center gap-1 shrink-0">
                            <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                            <span>Owner</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            data-testid={`owner-allow-btn-${u.uid}`}
                            disabled={isBusy}
                            onClick={() => void handleToggleAllow(u)}
                            title={
                              isAllowed
                                ? 'Click to remove Allow access'
                                : 'Click to Allow this user'
                            }
                            className={`h-6 px-2 rounded-sm text-[10px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors disabled:opacity-50 ${
                              isAllowed
                                ? 'bg-emerald-50 hover:bg-red-50 text-[#14532d] hover:text-red-700 border border-[#14532d]/40 hover:border-red-300'
                                : 'bg-[#14532d] hover:bg-[#166534] text-white border border-[#14532d]'
                            }`}
                          >
                            {isBusy ? (
                              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                            ) : isAllowed ? (
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <UserCheck className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>{isAllowed ? 'Allowed' : 'Allow'}</span>
                          </button>
                        )}
                        <span
                          className="text-[11px] font-medium text-slate-700 truncate min-w-0"
                          title={u.email}
                        >
                          {u.email}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Selected User Data Detail */}
          <div className="overflow-y-auto p-4 sm:p-5 bg-white">
            {!selectedUser ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                Select a user to view their details.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-200">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-11 h-11 rounded-full bg-[#185abd] text-white text-sm font-bold inline-flex items-center justify-center shrink-0">
                      {getUserInitials(selectedUser.name, selectedUser.email)}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <h3 className="text-base font-bold text-slate-900 truncate">
                        {selectedUser.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        {selectedUser.email.trim().toLowerCase() === OWNER_ADMIN_EMAIL ? (
                          <span className="h-7 px-2.5 rounded-sm bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold inline-flex items-center gap-1 shrink-0">
                            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Owner</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            data-testid="owner-detail-allow-btn"
                            disabled={updatingUid === selectedUser.uid}
                            onClick={() => void handleToggleAllow(selectedUser)}
                            className={`h-7 px-2.5 rounded-sm text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-50 ${
                              selectedUser.subscriptionStatus === 'allowed'
                                ? 'bg-emerald-50 hover:bg-red-50 text-[#14532d] hover:text-red-700 border border-[#14532d]/40 hover:border-red-300'
                                : 'bg-[#14532d] hover:bg-[#166534] text-white border border-[#14532d]'
                            }`}
                          >
                            {updatingUid === selectedUser.uid ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            ) : selectedUser.subscriptionStatus === 'allowed' ? (
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>
                              {selectedUser.subscriptionStatus === 'allowed'
                                ? 'Allowed (Click to Revoke)'
                                : 'Allow User'}
                            </span>
                          </button>
                        )}
                        <p className="text-xs text-slate-600 flex items-center gap-1.5 truncate">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                          <span className="truncate">{selectedUser.email}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-[11px] text-slate-500 space-y-0.5">
                    <p className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      <span>Last updated: {formatShortDate(selectedUser.updatedAtMs)}</span>
                    </p>
                    <p className="font-mono text-[10px] text-slate-400">
                      ID: {selectedUser.uid}
                    </p>
                  </div>
                </div>

                <section className="rounded-sm border border-emerald-200 bg-emerald-50/70 p-4 flex items-start gap-3">
                  <span className="w-9 h-9 rounded-sm bg-emerald-100 text-emerald-700 inline-flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="space-y-1 text-xs">
                    <h4 className="font-bold text-emerald-900">
                      Private User Input &amp; Output Protected
                    </h4>
                    <p className="text-emerald-800 leading-relaxed">
                      Every user&apos;s uploaded files, extracted book documents (<strong>My Documents</strong>),
                      whiteboard problems, solved outputs, solver history, and custom practice items are
                      strictly isolated to that user&apos;s account ID and cannot be viewed by any other user.
                    </p>
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
