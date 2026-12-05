//src/features/study-group/modals/FilterModal.tsx

"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  X, Globe, Users, Search,
  TrendingUp, Lock, Loader2, SlidersHorizontal,
  CheckCircle2, Crown, ChevronDown,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/core/store/store.hooks';
import {
  searchGroupsThunk,
  joinGroupThunk,
  sendJoinRequestThunk,
} from '@/hooks/studyGroup/features/groups/group.thunks';
import {
  selectSearchResults,
  selectSearchResultsLoading,
  selectJoiningGroupId,
} from '@/hooks/studyGroup/features/groups/groupsSlice';
import StudyGroupService, { GroupCategory } from '@/lib/api/studyGroup.service';
import { useRouter } from 'next/navigation';
import JoinGroupModal from '@/features/study-group/modals/joinGroupModal';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useGroupData } from '@/features/study-group/hooks/useGroupData';

// ─── Types ────────────────────────────────────────────────────────────────────

interface FilterState {
  categories:          string[];
  visibility:          'all' | 'public' | 'private';
  cameraRequired:      'all' | 'yes' | 'no';
  attendanceRequired:  'all' | 'yes' | 'no';
  availability:        'all' | 'available';
}

interface FilterModalProps {
  isOpen:     boolean;
  onClose:    () => void;
  onApply?:   (filters: FilterState) => void;
}

const EMPTY_FILTERS: FilterState = {
  categories:         [],
  visibility:         'all',
  cameraRequired:     'all',
  attendanceRequired: 'all',
  availability:       'all',
};

const CATEGORIES = [
  { label: 'JEE',          value: GroupCategory.JEE },
  { label: 'NEET',         value: GroupCategory.NEET },
  { label: 'College',      value: GroupCategory.COLLEGE },
  { label: 'Placement',    value: GroupCategory.PLACEMENT },
  { label: 'Competitive',  value: GroupCategory.COMPETITIVE },
  { label: 'Language',     value: GroupCategory.LANGUAGE },
  { label: 'Professional', value: GroupCategory.WORKING_PROFESSIONAL },
  { label: 'Other',        value: GroupCategory.OTHER },
];

// Overlay area: starts below the 65px navbar, and (on lg+) to the right of the 18rem sidebar,
// so the navbar and sidebar stay clear and clickable while a modal is open.
const OVERLAY_AREA = 'fixed inset-x-0 bottom-0 top-[65px] lg:left-72';

// ─── Small building blocks ────────────────────────────────────────────────────

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#8b7355]">{children}</p>
);

function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value:     T;
  options:   { label: string; value: T }[];
  onChange:  (v: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-[#f3ece4] p-1"
    >
      {options.map(o => {
        const selected = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={`rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
              selected
                ? 'bg-white text-[#4a3728] shadow-sm'
                : 'text-[#6b5847] hover:text-[#4a3728]'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

const ToggleRow = ({
  icon,
  label,
  active,
  onToggle,
}: {
  icon:     React.ReactNode;
  label:    string;
  active:   boolean;
  onToggle: () => void;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={active}
    onClick={onToggle}
    className="flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-[#f6ede8]/70"
  >
    <span className="flex items-center gap-2 text-sm font-medium text-[#4a3728]">
      {icon}
      {label}
    </span>
    <span
      className={`relative h-5 w-9 flex-shrink-0 rounded-full transition ${
        active ? 'bg-[#6b4e3d]' : 'bg-[#d4c4b8]'
      }`}
    >
      <span
        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
          active ? 'left-[18px]' : 'left-0.5'
        }`}
      />
    </span>
  </button>
);

// Label/value pair used in the details popup grid
const Detail = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div>
    <dt className="text-[#8b7355]">{label}</dt>
    <dd className="font-semibold text-[#2a1810]">{value}</dd>
  </div>
);

// ─── Result Card ──────────────────────────────────────────────────────────────

const ResultCard = ({
  group,
  joiningGroupId,
  isRequested,
  onJoin,
  onOpen,
  onCancel,
  onSelect,
}: {
  group:          any;
  joiningGroupId: string | null;
  isRequested:    boolean;        // join request already sent (pending approval)
  onJoin:         (group: any) => void;
  onOpen:         (group: any) => void;   // Open button → confirmation popup
  onCancel:       (group: any) => void;   // Requested button → cancel confirmation popup
  onSelect:       (group: any) => void;   // Row click → details
}) => {
  const isJoining  = joiningGroupId === group.groupId;
  const isMember   = group.isMember ?? false;
  const spotsLeft  = group.capacity - group.currentMemberCount;
  const isFull     = spotsLeft <= 0;
  const fillPct    = Math.min((group.currentMemberCount / group.capacity) * 100, 100);
  const showCancel = isRequested && !isMember;

  // Admin (group leader) profile picture, same lookup the My Groups cards use
  const { getUserInfo, getUserInfoSync } = useGroupData() as any;
  const readAvatar = (info: any): string | undefined =>
    info?.avatar || info?.profilePicture || info?.image || undefined;
  const [adminAvatar, setAdminAvatar] = useState<string | undefined>(() => {
    try {
      return group.leaderId ? readAvatar(getUserInfoSync?.(group.leaderId)) : undefined;
    } catch {
      return undefined;
    }
  });
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    if (!group.leaderId || typeof getUserInfo !== 'function') return;
    let cancelled = false;
    Promise.resolve(getUserInfo(group.leaderId))
      .then((info: any) => {
        const url = readAvatar(info);
        if (cancelled || !url) return;
        setAdminAvatar(url);
        setAvatarFailed(false);
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group.leaderId]);

  return (
    <div
      // Every row opens its details
      onClick={() => onSelect(group)}
      className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[#ece3da] bg-white p-3 transition hover:border-[#d4c4b5] hover:shadow-sm"
    >
      {/* Admin profile picture (falls back to the group's first letter) */}
      {adminAvatar && !avatarFailed ? (
        <img
          src={adminAvatar}
          alt="Group admin"
          onError={() => setAvatarFailed(true)}
          className="h-11 w-11 flex-shrink-0 rounded-xl border border-[#ece3da] object-cover shadow-sm"
        />
      ) : (
        <div className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#8b7355] to-[#4a3728] shadow-sm">
          <span className="text-sm font-black text-white">
            {group.title?.charAt(0)?.toUpperCase() ?? 'G'}
          </span>
        </div>
      )}

      {/* Info */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-sm font-bold leading-tight text-[#2a1810]">{group.title}</p>
          {group.visibility === 'private'
            ? <Lock className="h-3 w-3 flex-shrink-0 text-[#8b7355]" aria-label="Private" />
            : <Globe className="h-3 w-3 flex-shrink-0 text-[#8b7355]" aria-label="Public" />
          }
        </div>

        <p className="mt-0.5 text-xs text-[#6b5847] sm:truncate">
          <span className="block truncate sm:inline">{group.category}</span>
          <span className="mx-1.5 hidden text-[#c4b5a5] sm:inline">·</span>
          <span>
            {group.currentMemberCount}/{group.capacity}
            <span className="hidden sm:inline"> members</span>
          </span>
          <span className="mx-1.5 text-[#c4b5a5]">·</span>
          {isFull
            ? <span className="font-semibold text-red-500">Full</span>
            : <span className="font-semibold text-green-700">{spotsLeft} left</span>
          }
        </p>

        {/* Capacity bar */}
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#ece3da]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#8b7355] to-[#4a3728] transition-all duration-300"
            style={{ width: `${fillPct}%` }}
          />
        </div>
      </div>

      {/* Action */}
      <button
        onClick={(e) => {
          e.stopPropagation(); // don't also trigger the row's details click
          if (isMember) onOpen(group);
          else if (isRequested) onCancel(group);
          else onJoin(group);
        }}
        // CHANGED: a pending request stays clickable so it can be cancelled
        disabled={(isFull && !isMember && !isRequested) || isJoining}
        className={`inline-flex min-w-[5rem] flex-shrink-0 items-center justify-center whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition ${
          showCancel
            ? 'border border-amber-200 bg-amber-50 text-amber-700 hover:border-amber-300 hover:bg-amber-100'
            : isFull && !isMember
            ? 'cursor-not-allowed bg-gray-100 text-gray-400'
            : isMember
            ? 'border border-[#d4c4b5] bg-white text-[#4a3728] hover:bg-[#f6ede8]'
            : 'bg-gradient-to-r from-[#4a3728] to-[#6b4e3d] text-white shadow-sm hover:from-[#6b4e3d] hover:to-[#8b6f47]'
        }`}
      >
        {isJoining
          ? <Loader2 className="h-3 w-3 animate-spin" />
          : isMember
          ? <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3" />Open</span>
          : isRequested
          ? 'Requested'
          : isFull ? 'Full' : 'Join'
        }
      </button>
    </div>
  );
};

// ─── Main Modal ───────────────────────────────────────────────────────────────

const FilterModal: React.FC<FilterModalProps> = ({ isOpen, onClose, onApply }) => {
  const dispatch      = useAppDispatch();
  const router        = useRouter();
  const debounceRef   = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const { user } = useAuth();
  // Same hook My Groups uses, so names + avatars match the group cards
  const {
    fetchGroupMembers,
    getUserInfoSync,
    groupMembers: detailsMembers,
    isLoadingGroupMembers: detailsMembersLoading,
    getJoinRequestForGroup,
    addJoinRequestToCache,
    removeJoinRequestFromCache,
  } = useGroupData() as any;

  const searchResults  = useAppSelector(selectSearchResults);
  const searchLoading  = useAppSelector(selectSearchResultsLoading);
  const joiningGroupId = useAppSelector(selectJoiningGroupId);

  const [filters, setFilters]               = useState<FilterState>(EMPTY_FILTERS);
  const [joinModalGroup, setJoinModalGroup] = useState<any | null>(null);
  const [showFilters, setShowFilters]       = useState(false); // mobile only
  const [detailsGroup, setDetailsGroup]     = useState<any | null>(null); // details popup
  const [confirmGroup, setConfirmGroup]     = useState<any | null>(null); // "Open this group?" popup
  const [joinConfirmGroup, setJoinConfirmGroup] = useState<any | null>(null); // "Join this group?" popup
  const [cancelConfirmGroup, setCancelConfirmGroup] = useState<any | null>(null); // NEW: "Cancel join request?" popup
  const [cancelling, setCancelling]         = useState(false);                     // NEW
  const [cancelError, setCancelError]       = useState<string | null>(null);       // NEW
  const [showMembers, setShowMembers]       = useState(false); // "View members" accordion
  const [requestedIds, setRequestedIds]     = useState<Set<string>>(new Set()); // join requests sent this session
  const closeJoinTimer                      = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Clear the auto-close timer if the modal unmounts
  useEffect(() => () => clearTimeout(closeJoinTimer.current), []);

  // True when a join request for this group is already pending
  const isRequested = (group: any): boolean =>
    requestedIds.has(group.groupId) ||
    getJoinRequestForGroup?.(group.groupId)?.status === 'pending';

  // Collapse the members list and load member/user info whenever a different group is opened
  useEffect(() => {
    setShowMembers(false);
    if (detailsGroup?.groupId) fetchGroupMembers(detailsGroup.groupId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailsGroup?.groupId]);

  // ── Run search whenever filters change ──
  const runSearch = useCallback((f: FilterState) => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const params: any = { limit: 30 };

      if (f.categories.length === 1) params.category = f.categories[0];
      if (f.visibility !== 'all')    params.visibility = f.visibility;
      if (f.availability === 'available') params.hasSpace = true;
      if (f.cameraRequired === 'yes') params.cameraRequired = true;
      if (f.cameraRequired === 'no')  params.cameraRequired = false;

      dispatch(searchGroupsThunk(params));
    }, 200);
  }, [dispatch]);

  // Fetch all on open
  useEffect(() => {
    if (isOpen) {
      setFilters(EMPTY_FILTERS);
      setDetailsGroup(null);
      setConfirmGroup(null);
      setJoinConfirmGroup(null);
      setCancelConfirmGroup(null);
      dispatch(searchGroupsThunk({ limit: 30 }));
    }
  }, [isOpen, dispatch]);

  // Re-search on filter change
  useEffect(() => {
    if (isOpen) runSearch(filters);
  }, [filters, isOpen, runSearch]);

  // ESC closes the top-most layer first
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (cancelConfirmGroup)    { if (!cancelling) setCancelConfirmGroup(null); }
      else if (joinConfirmGroup) setJoinConfirmGroup(null);
      else if (confirmGroup)     setConfirmGroup(null);
      else if (detailsGroup)     setDetailsGroup(null);
      else                       onClose();
    };
    if (isOpen) window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose, confirmGroup, joinConfirmGroup, cancelConfirmGroup, cancelling, detailsGroup]);

  const toggleCategory = (val: string) => {
    setFilters(prev => ({
      ...prev,
      categories: prev.categories.includes(val)
        ? prev.categories.filter(c => c !== val)
        : [...prev.categories, val],
    }));
  };

  // Join clicked: private groups open the code/request popup, public groups ask for confirmation first
  const handleJoin = (group: any) => {
    if (isRequested(group)) return; // already requested: the "Requested" button opens the cancel popup instead
    if (group.visibility === 'private') {
      setJoinModalGroup(group);
    } else {
      setJoinConfirmGroup(group); // public: confirm first
    }
  };

  // NEW: "Requested" clicked (list row OR details popup) → ask for confirmation first
  const handleCancelClick = (group: any) => {
    setCancelError(null);
    setCancelConfirmGroup(group);
  };

  // NEW: confirmed → withdraw the pending join request
  const handleConfirmCancel = async () => {
    const group = cancelConfirmGroup;
    if (!group) return;
    setCancelling(true);
    setCancelError(null);
    try {
      await StudyGroupService.cancelJoinRequest(group.groupId);
      removeJoinRequestFromCache?.(group.groupId);
      setRequestedIds(prev => {
        const next = new Set(prev);
        next.delete(group.groupId);
        return next;
      });
      setCancelConfirmGroup(null);
    } catch (err: any) {
      setCancelError(err?.message || 'Failed to cancel request');
    } finally {
      setCancelling(false);
    }
  };

  // Confirmed → actually join the public group
  const handleConfirmJoin = async () => {
    const group = joinConfirmGroup;
    if (!group) return;
    setJoinConfirmGroup(null);
    await dispatch(joinGroupThunk({ groupId: group.groupId }));
  };

  // Private groups: send a join request; the group leader approves or rejects it
  const handleRequestAccess = async (message: string) => {
    if (!joinModalGroup) return;
    const result = await dispatch(
      sendJoinRequestThunk({ groupId: joinModalGroup.groupId, message })
    );
    if (!sendJoinRequestThunk.fulfilled.match(result)) {
      const msg = (result.payload as string) || 'Failed to send request';
      if (/pending request/i.test(msg)) {
        // Backend already has a pending request: sync the UI instead of showing an error
        const existingId = joinModalGroup.groupId;
        setRequestedIds(prev => new Set(prev).add(existingId));
        setJoinModalGroup(null);
        return;
      }
      throw new Error(msg);
    }

    const groupId = joinModalGroup.groupId;

    // Remember the request so the button shows "Requested"
    setRequestedIds(prev => new Set(prev).add(groupId));
    const payload: any = result.payload;
    addJoinRequestToCache?.({
      _id: '',
      joinRequestId: payload?.joinRequestId,
      groupId,
      userId: '',
      message,
      status: 'pending',
      respondedAt: null,
      respondedBy: null,
      rejectionReason: null,
      expiresAt: payload?.expiresAt,
      createdAt: payload?.createdAt,
      updatedAt: payload?.createdAt,
    });

    // Let the "Request Sent!" message show briefly, then close the popup on its own
    clearTimeout(closeJoinTimer.current);
    closeJoinTimer.current = setTimeout(() => setJoinModalGroup(null), 2000);
  };

  // Step 1: "Open" clicked (list row OR details popup) → ask for confirmation first
  const handleOpen = (group: any) => {
    setConfirmGroup(group);
  };

  // Step 2: confirmed → open the meet window
  const handleConfirmOpen = () => {
    const group = confirmGroup;
    if (!group) return;
    setConfirmGroup(null);
    setDetailsGroup(null);
    onClose();
    router.push(`/study/my-groups/${group.groupId}`);
  };

  // Open straight away (used by the details popup, no confirmation)
  const handleOpenDirect = (group: any) => {
    setDetailsGroup(null);
    setConfirmGroup(null);
    onClose();
    router.push(`/study/my-groups/${group.groupId}`);
  };

  const handleReset = () => setFilters(EMPTY_FILTERS);

  const handleApply = () => {
    onApply?.(filters);
    onClose();
  };

  const activeFilterCount = [
    filters.categories.length > 0,
    filters.visibility !== 'all',
    filters.cameraRequired !== 'all',
    filters.attendanceRequired !== 'all',
    filters.availability === 'available',
  ].filter(Boolean).length;

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop - starts below the navbar (and right of the sidebar on lg+) so both stay clear */}
      <div
        className={`${OVERLAY_AREA} z-50 bg-black/40 backdrop-blur-sm`}
        onClick={onClose}
      />

      {/* Modal */}
      <div className={`pointer-events-none ${OVERLAY_AREA} z-50 flex items-end justify-center p-0 sm:items-center sm:p-4`}>
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter groups"
          className="pointer-events-auto flex h-full max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl border border-[#ece3da] bg-white shadow-2xl sm:h-auto sm:max-h-[85vh] sm:rounded-2xl"
        >

          {/* ── Header ── */}
          <div className="flex flex-shrink-0 items-center justify-between border-b border-[#ece3da] px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#6b4e3d] to-[#4a3728]">
                <SlidersHorizontal className="h-4 w-4 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold leading-tight text-[#2a1810]">Filter Groups</h2>
                <p className="text-xs text-[#8b7355]">Find a study group that fits you</p>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="grid h-8 w-8 place-items-center rounded-lg text-[#8b7355] transition hover:bg-[#f6ede8]"
            >
              <X size={18} />
            </button>
          </div>

          {/* ── Body ── */}
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-visible">

            {/* Left: filters (always visible on desktop, toggled on mobile) */}
            <div
              className={`${showFilters ? 'flex' : 'hidden'} w-full flex-shrink-0 flex-col gap-4 border-b border-[#ece3da] bg-[#fdf9f6] p-3 md:flex md:gap-5 md:p-4 md:w-64 md:overflow-y-auto md:border-b-0 md:border-r`}
            >
              {/* Category */}
              <div>
                <SectionLabel>Category</SectionLabel>
                <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0">
                  {CATEGORIES.map(cat => {
                    const selected = filters.categories.includes(cat.value);
                    return (
                      <button
                        key={cat.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleCategory(cat.value)}
                        className={`flex-shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition ${
                          selected
                            ? 'bg-[#4a3728] text-white shadow-sm'
                            : 'border border-[#e0d8cf] bg-white text-[#4a3728] hover:border-[#8b7355]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 md:flex md:flex-col md:gap-5">
              {/* Visibility */}
              <div>
                <SectionLabel>Visibility</SectionLabel>
                <Segmented
                  ariaLabel="Visibility"
                  value={filters.visibility}
                  onChange={v => setFilters(p => ({ ...p, visibility: v }))}
                  options={[
                    { label: 'All',     value: 'all' },
                    { label: 'Public',  value: 'public' },
                    { label: 'Private', value: 'private' },
                  ]}
                />
              </div>

              {/* Camera */}
              <div>
                <SectionLabel>Camera</SectionLabel>
                <Segmented
                  ariaLabel="Camera"
                  value={filters.cameraRequired}
                  onChange={v => setFilters(p => ({ ...p, cameraRequired: v }))}
                  options={[
                    { label: 'Any', value: 'all' },
                    { label: 'On',  value: 'yes' },
                    { label: 'Off', value: 'no' },
                  ]}
                />
              </div>
              </div>

              {/* More options */}
              <div>
                <SectionLabel>More options</SectionLabel>
                <div className="-mx-2 space-y-0.5">
                  <ToggleRow
                    icon={<TrendingUp className="h-4 w-4 text-[#8b7355]" />}
                    label="Attendance required"
                    active={filters.attendanceRequired === 'yes'}
                    onToggle={() => setFilters(p => ({
                      ...p,
                      attendanceRequired: p.attendanceRequired === 'yes' ? 'all' : 'yes',
                    }))}
                  />
                  <ToggleRow
                    icon={<Users className="h-4 w-4 text-[#8b7355]" />}
                    label="Has open slots"
                    active={filters.availability === 'available'}
                    onToggle={() => setFilters(p => ({
                      ...p,
                      availability: p.availability === 'available' ? 'all' : 'available',
                    }))}
                  />
                </div>
              </div>
            </div>

            {/* Right: results */}
            <div className="flex min-h-0 min-w-0 flex-col md:flex-1">

              {/* Toolbar */}
              <div className="sticky top-0 z-10 flex flex-shrink-0 items-center justify-between gap-2 border-b border-[#ece3da] bg-white px-4 py-3 md:static md:border-b-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#2a1810]">
                  <Search className="h-4 w-4 text-[#8b7355]" />
                  {searchLoading
                    ? 'Finding groups...'
                    : `${searchResults.length} ${searchResults.length === 1 ? 'group' : 'groups'}`
                  }
                  {searchLoading && <Loader2 className="h-4 w-4 animate-spin text-[#8b7355]" />}
                </div>

                <div className="flex items-center gap-2">
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="text-xs font-semibold text-[#8b7355] underline-offset-2 hover:underline"
                    >
                      Clear filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowFilters(s => !s)}
                    aria-expanded={showFilters}
                    className="flex items-center gap-1.5 rounded-lg border border-[#d4c4b5] px-3 py-1.5 text-xs font-semibold text-[#4a3728] transition hover:bg-[#f6ede8] md:hidden"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                  </button>
                </div>
              </div>

              {/* Results list */}
              <div className="px-3 pb-4 pt-3 md:min-h-[200px] md:flex-1 md:overflow-y-auto md:px-4 md:pt-0">
                {searchLoading && (
                  <div className="flex items-center justify-center py-16">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="h-8 w-8 animate-spin text-[#8b7355]" />
                      <p className="text-sm font-medium text-[#6b5847]">Searching groups...</p>
                    </div>
                  </div>
                )}

                {!searchLoading && searchResults.length === 0 && (
                  <div className="flex flex-col items-center py-16 text-center">
                    <div className="mb-3 grid h-14 w-14 place-items-center rounded-full bg-[#f3ece4]">
                      <Search className="h-6 w-6 text-[#8b7355]" />
                    </div>
                    <p className="text-sm font-bold text-[#2a1810]">No groups found</p>
                    <p className="mt-1 text-xs text-[#8b7355]">Try adjusting your filters</p>
                    <button
                      onClick={handleReset}
                      className="mt-3 text-xs font-semibold text-[#6b4e3d] underline"
                    >
                      Reset all filters
                    </button>
                  </div>
                )}

                {!searchLoading && searchResults.length > 0 && (
                  <div className="space-y-2">
                    {searchResults.map(group => (
                      <ResultCard
                        key={group.groupId}
                        group={group}
                        joiningGroupId={joiningGroupId}
                        isRequested={isRequested(group)}
                        onJoin={handleJoin}
                        onOpen={handleOpen}
                        onCancel={handleCancelClick}
                        onSelect={setDetailsGroup}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ── Footer ── */}
          <div className="flex flex-shrink-0 items-center justify-between gap-3 border-t border-[#ece3da] bg-white px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
            <button
              onClick={handleReset}
              disabled={activeFilterCount === 0}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-[#4a3728] transition hover:bg-[#f6ede8] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
            >
              Reset
            </button>
            <button
              onClick={handleApply}
              className="rounded-xl bg-gradient-to-r from-[#4a3728] to-[#6b4e3d] px-6 py-2 text-sm font-bold text-white shadow-md transition hover:from-[#6b4e3d] hover:to-[#8b6f47]"
            >
              Done
            </button>
          </div>
        </div>
      </div>

      {/* Private join modal */}
      {joinModalGroup && (
        <JoinGroupModal
          group={joinModalGroup}
          onClose={() => setJoinModalGroup(null)}
          onRequest={handleRequestAccess}
          isLoading={joiningGroupId === joinModalGroup?.groupId}
          existingRequest={getJoinRequestForGroup?.(joinModalGroup.groupId)}
        />
      )}

      {/* ── Group details popup (matches My Groups card) ── */}
      {detailsGroup && (() => {
        const g = detailsGroup;
        const isMe = (id?: string) => !!id && id === user?.userId;

        // Admin
        const adminInfo: any = g.leaderId ? getUserInfoSync(g.leaderId) : null;
        const adminName: string = isMe(g.leaderId) ? 'You' : adminInfo?.name || g.leaderName || '—';
        const adminAvatar: string | undefined = adminInfo?.avatar;

        // Members: leader first, then by join date
        const sortedMembers: any[] = [...((detailsMembers as any[]) ?? [])].sort((a: any, b: any) => {
          if (a.role === 'leader' && b.role !== 'leader') return -1;
          if (b.role === 'leader' && a.role !== 'leader') return 1;
          return new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime();
        });
        const memberCount: number = sortedMembers.length || g.currentMemberCount || 0;

        const dailyGoal = g.goalHours ?? g.dailyGoalHours ?? g.dailyGoal;
        const minAtt    = g.minAttendancePercent ?? g.minAttendance;

        return (
          <div
            className={`${OVERLAY_AREA} z-[60] flex items-center justify-center bg-black/40 p-4`}
            onClick={() => setDetailsGroup(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Group details"
              className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              {/* Title */}
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-bold text-[#2a1810]">{g.title}</h3>
                <button
                  onClick={() => setDetailsGroup(null)}
                  aria-label="Close details"
                  className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg text-[#6b5847] transition hover:bg-[#f6ede8]"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Description */}
              {g.description && (
                <p className="mt-3 text-sm leading-relaxed text-[#6b5847]">{g.description}</p>
              )}

              {/* Admin card */}
              <div className="mt-4 flex items-center justify-between rounded-xl border border-[#ece3da] bg-white px-3 py-3">
                <div className="flex items-center gap-3">
                  {adminAvatar ? (
                    <img src={adminAvatar} alt={adminName} className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-[#8b7355] to-[#4a3728] text-sm font-bold text-white">
                      {adminName === '—' ? 'A' : adminName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-[#8b7355]">Admin</p>
                    <p className="text-sm font-bold text-[#2a1810]">{adminName}</p>
                  </div>
                </div>
                <Crown className="h-4 w-4 text-[#6b4e3d]" />
              </div>

              {/* Details grid */}
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 rounded-xl bg-[#f8eeea] p-4 text-xs">
                <Detail label="Category"   value={g.categoryLabel ?? g.category} />
                <Detail label="Visibility" value={<span className="capitalize">{g.visibility}</span>} />
                <Detail label="Members"    value={`${g.currentMemberCount}/${g.capacity}`} />
                <Detail label="Daily Goal" value={dailyGoal ? `${dailyGoal}h` : '—'} />
                <Detail label="Camera"     value={g.cameraRequired ? 'Required' : 'Optional'} />
                <Detail
                  label="Attendance"
                  value={g.attendanceRequired
                    ? `Required${minAtt ? ` (≥${minAtt}%)` : ''}`
                    : 'Optional'}
                />
                <Detail label="Streak" value={g.streak ?? '—'} />
                <Detail label="Rank"   value={g.rank ? `#${g.rank}` : '—'} />
              </dl>

              {/* View members */}
              <div className="mt-4 rounded-xl border border-[#ece3da]">
                <button
                  type="button"
                  onClick={() => setShowMembers(s => !s)}
                  aria-expanded={showMembers}
                  className="flex w-full items-center justify-between px-3 py-3 text-sm font-semibold text-[#2a1810]"
                >
                  <span className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#6b5847]" />
                    {showMembers ? 'Hide members' : 'View members'} ({memberCount})
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#6b5847] transition-transform ${showMembers ? 'rotate-180' : ''}`}
                  />
                </button>

                {showMembers && (
                  <ul className="max-h-56 space-y-2 overflow-y-auto border-t border-[#ece3da] px-3 py-3">
                    {detailsMembersLoading ? (
                      <li className="py-2 text-center text-xs text-[#8b7355]">Loading members...</li>
                    ) : sortedMembers.length === 0 ? (
                      <li className="py-2 text-center text-xs text-[#8b7355]">Member list isn’t available.</li>
                    ) : sortedMembers.map((m: any) => {
                      const info: any = getUserInfoSync(m.userId);
                      const name: string = isMe(m.userId) ? 'You' : info?.name || 'Member';
                      return (
                        <li key={m.userId} className="flex items-center gap-3 text-sm text-[#2a1810]">
                          {info?.avatar ? (
                            <img src={info.avatar} alt={name} className="h-9 w-9 flex-shrink-0 rounded-full object-cover" />
                          ) : (
                            <div className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-[#f3ece4] text-xs font-bold text-[#4a3728]">
                              {name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{name}</p>
                            <p className="text-[10px] text-[#6b5847]">
                              {m.role === 'leader' ? '👑 Admin' : 'Member'}
                              {m.joinedAt ? ` • Joined ${new Date(m.joinedAt).toLocaleDateString()}` : ''}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Actions */}
              <div className="mt-5 flex justify-end gap-2">
                <button
                  onClick={() => setDetailsGroup(null)}
                  className="rounded-lg px-5 py-2 text-sm font-semibold text-[#4a3728] hover:bg-[#f6ede8]"
                >
                  Close
                </button>
                {g.isMember && (
                  <button
                    onClick={() => handleOpenDirect(g)}   // opens directly, no confirmation
                    className="rounded-lg bg-[#4a3728] px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#6b4e3d]"
                  >
                    Open Group
                  </button>
                )}
                {/* NEW: clicking "Requested" in the details popup opens the cancel popup too */}
                {!g.isMember && isRequested(g) && (
                  <button
                    onClick={() => handleCancelClick(g)}
                    className="rounded-lg border border-amber-200 bg-amber-50 px-5 py-2 text-sm font-bold text-amber-700 hover:border-amber-300 hover:bg-amber-100"
                  >
                    Requested
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Open confirmation popup ── */}
      {confirmGroup && (
        <div
          className={`${OVERLAY_AREA} z-[70] flex items-center justify-center bg-black/50 p-4`}
          onClick={() => setConfirmGroup(null)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label="Confirm open group"
            className="w-full max-w-sm rounded-2xl border border-[#ece3da] bg-white p-5 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#2a1810]">Open this group?</h3>
            <p className="mt-1 text-sm text-[#6b5847]">
              You&apos;re about to enter the meet for <b>{confirmGroup.title}</b>.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setConfirmGroup(null)}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-[#4a3728] hover:bg-[#f6ede8]"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmOpen}
                className="rounded-lg bg-gradient-to-r from-[#4a3728] to-[#6b4e3d] px-4 py-2 text-sm font-bold text-white shadow-sm"
              >
                Yes, open
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Join confirmation popup ── */}
      {joinConfirmGroup && (
        <div
          className={`${OVERLAY_AREA} z-[70] flex items-center justify-center bg-black/50 p-4`}
          onClick={() => setJoinConfirmGroup(null)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label="Confirm join group"
            className="w-full max-w-sm rounded-2xl border border-[#ece3da] bg-white p-5 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#2a1810]">Join this group?</h3>
            <p className="mt-1 text-sm text-[#6b5847]">
              You&apos;re about to join <b>{joinConfirmGroup.title}</b>.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setJoinConfirmGroup(null)}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-[#4a3728] hover:bg-[#f6ede8]"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmJoin}
                className="rounded-lg bg-gradient-to-r from-[#4a3728] to-[#6b4e3d] px-4 py-2 text-sm font-bold text-white shadow-sm"
              >
                Yes, join
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── NEW: Cancel request confirmation popup ── */}
      {cancelConfirmGroup && (
        <div
          className={`${OVERLAY_AREA} z-[70] flex items-center justify-center bg-black/50 p-4`}
          onClick={() => { if (!cancelling) setCancelConfirmGroup(null); }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label="Confirm cancel join request"
            className="w-full max-w-sm rounded-2xl border border-[#ece3da] bg-white p-5 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#2a1810]">Cancel join request?</h3>
            <p className="mt-1 text-sm text-[#6b5847]">
              Your request to join <b>{cancelConfirmGroup.title}</b> will be withdrawn.
            </p>
            {cancelError && <p className="mt-2 text-xs font-medium text-red-600">{cancelError}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setCancelConfirmGroup(null)}
                disabled={cancelling}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-[#4a3728] hover:bg-[#f6ede8] disabled:opacity-60"
              >
                Keep request
              </button>
              <button
                onClick={handleConfirmCancel}
                disabled={cancelling}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {cancelling ? 'Cancelling...' : 'Yes, cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FilterModal;
export type { FilterState, FilterModalProps };