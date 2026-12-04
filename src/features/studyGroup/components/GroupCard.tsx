//studygroup/study/groups/components/groupcard.tsx

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Clock, Eye, EyeOff, Camera, CameraOff, TrendingUp, Crown, Users, ChevronDown, X, Award } from 'lucide-react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';

import { useAppDispatch, useAppSelector } from '@/core/store/store.hooks';
import {
  selectJoiningGroupId,
  selectJoinLoading,
  selectSendRequestLoading,
} from '@/hooks/studyGroup/features/groups/groupsSlice';
import { joinGroupThunk, sendJoinRequestThunk } from '@/hooks/studyGroup/features/groups/group.thunks';
import { useGroupData } from '@/features/study-group/hooks/useGroupData';
import JoinGroupModal from '@/features/study-group/modals/joinGroupModal';

// ── NEW ──────────────────────────────────────────────────────────────────────
// 1) copy GroupMembers.tsx and useMemberProfiles.ts into this same folder
// 2) fix the StudyGroupService import path (use the same one other files use)
import { MembersButton } from './GroupMembers';
import { useMemberProfiles, resolveProfile } from './useMemberProfiles';
import StudyGroupService from '@/lib/api/studyGroup.service'; // <-- adjust path
// (getMemberAvatarInitials import removed: no longer used)


// ─── Component ────────────────────────────────────────────────────────────────

// Several cards can show the same group; only the first one to claim the URL param opens the popup
let claimedGroupParam: string | null = null;

interface GroupCardProps {
  // group: Group;
  group: any;
}

const GroupCard: React.FC<GroupCardProps> = ({ group }) => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const targetGroupId = searchParams.get('group');
  const cardRef = useRef<HTMLDivElement>(null);
  const prevShowDetails = useRef(false);
  const navigatingAway = useRef(false);
  const [headerImgFailed, setHeaderImgFailed] = useState(false);
  const joinLoading = useAppSelector(selectJoinLoading);
  const joiningGroupId = useAppSelector(selectJoiningGroupId);
  const sendRequestLoading = useAppSelector(selectSendRequestLoading);

  const isThisGroupJoining = joiningGroupId === group.groupId;
  const [joinModalGroup, setJoinModalGroup] = useState<any | null>(null);
  const [joinSuccess, setJoinSuccess] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [showOpenConfirm, setShowOpenConfirm] = useState(false);
  const [showJoinConfirm, setShowJoinConfirm] = useState(false); // "Join this group?" popup
  const [showCancelConfirm, setShowCancelConfirm] = useState(false); // NEW: "Cancel join request?" popup
  const [cancelling, setCancelling] = useState(false); // NEW: cancel request in flight
  const [requestSent, setRequestSent] = useState(false); // join request sent from this card
  const closeJoinTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Clear the auto-close timer if the card unmounts
  useEffect(() => () => clearTimeout(closeJoinTimer.current), []);

  // Group details popup (opens when the card is clicked)
  const [showDetails, setShowDetails] = useState(false);
  const [showMembersList, setShowMembersList] = useState(false);
  const [detailMembers, setDetailMembers] = useState<any[] | null>(null);
  const [detailMembersLoading, setDetailMembersLoading] = useState(false);
  const [detailMembersError, setDetailMembersError] = useState<string | null>(null);

  // Close popups with the Escape key (confirmations first, then details)
  useEffect(() => {
    if (!showOpenConfirm && !showJoinConfirm && !showCancelConfirm && !showDetails) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showOpenConfirm) setShowOpenConfirm(false);
      else if (showJoinConfirm) setShowJoinConfirm(false);
      else if (showCancelConfirm) setShowCancelConfirm(false);
      else setShowDetails(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showOpenConfirm, showJoinConfirm, showCancelConfirm, showDetails]);

  // CHANGED: also take getUserInfo (same lookup the Top Ranked section uses)
  // NEW: removeJoinRequestFromCache (add this to useGroupData, next to addJoinRequestToCache)
  const {
    getJoinRequestForGroup,
    addJoinRequestToCache,
    removeJoinRequestFromCache,
    getUserInfo,
    fetchGroupMembers,
  } = useGroupData() as any;

  // NEW: add name + profile photo to the preview members (cached, no backend change)
  const previewMembers = useMemberProfiles(group.memberPreview ?? [], getUserInfo);

  const existingRequest = getJoinRequestForGroup(group.groupId);
  // Join request already sent and waiting for the group leader
  const isRequested = requestSent || existingRequest?.status === 'pending';
  const isApiGroup = !!group.groupId;
  const isMember = isApiGroup ? (group.isMember ?? false) : false;
  const memberCount = isApiGroup ? group.currentMemberCount : group.members;
  const spotsLeft = group.capacity - memberCount;
  const isFilling = memberCount / group.capacity > 0.7;
  const isFull = spotsLeft <= 0;
  const isCreator = group.isCreator === true || group.memberRole === 'leader';

  const handleJoinClick = async () => {
    if (isMember) {
      // already member — button says "Open Group": ask for confirmation first
      setShowOpenConfirm(true);
      return;
    }
    if (!isApiGroup) return;
    if (isRequested) {
      // CHANGED: "Requested" button: ask to cancel the request first
      setShowCancelConfirm(true);
      return;
    }
    if (group.visibility === 'private') {
      setJoinModalGroup(group);
    } else {
      setShowJoinConfirm(true); // public: ask first, join after confirmation
    }
  };

  // Goes straight to the group room (no confirmation)
  const openGroupRoom = () => {
    navigatingAway.current = true;
    console.log("Navigating to group room for groupId:", group.groupId || group.id);
    router.push(`/study/my-groups/${group.groupId || group.id}`); // Navigate to group room
  };

  // Used by the confirmation popup (card button flow)
  const handleConfirmOpen = () => {
    setShowOpenConfirm(false);
    openGroupRoom();
  };

  // Used by the "Join this group?" popup
  const handleConfirmJoin = async () => {
    setShowJoinConfirm(false);
    await handlePublicJoin(group.groupId);
  };

  // NEW: used by the "Cancel join request?" popup
  const handleConfirmCancel = async () => {
    setCancelling(true);
    try {
      await StudyGroupService.cancelJoinRequest(group.groupId);
      removeJoinRequestFromCache?.(group.groupId);
      setRequestSent(false);
      setShowCancelConfirm(false);
      setJoinSuccess('Join request cancelled');
      setTimeout(() => setJoinSuccess(null), 3000);
    } catch (err: any) {
      setShowCancelConfirm(false);
      setJoinError(err?.message || 'Failed to cancel request');
      setTimeout(() => setJoinError(null), 3000);
    } finally {
      setCancelling(false);
    }
  };

  const handlePublicJoin = async (groupId: string) => {
    const result = await dispatch(joinGroupThunk({ groupId }));
    if (joinGroupThunk.fulfilled.match(result)) {
      setJoinSuccess('Successfully joined!');
      setTimeout(() => setJoinSuccess(null), 3000);
    } else {
      setJoinError((result.payload as string) || 'Failed to join group');
      setTimeout(() => setJoinError(null), 3000);
    }
  };

  const handleRequestAccess = async (message: string) => {
    const result = await dispatch(
      sendJoinRequestThunk({ groupId: joinModalGroup!.groupId, message })
    );
    if (sendJoinRequestThunk.fulfilled.match(result)) {
      // Cache mein add karo
      addJoinRequestToCache({
        _id: '',
        joinRequestId: result.payload.joinRequestId,
        groupId: joinModalGroup!.groupId,
        userId: '',
        message,
        status: 'pending',
        respondedAt: null,
        respondedBy: null,
        rejectionReason: null,
        expiresAt: result.payload.expiresAt,
        createdAt: result.payload.createdAt,
        updatedAt: result.payload.createdAt,
      });
      // Button changes to "Requested"; let "Request Sent!" show briefly, then close the popup
      setRequestSent(true);
      clearTimeout(closeJoinTimer.current);
      closeJoinTimer.current = setTimeout(() => setJoinModalGroup(null), 2000);
    } else {
      const msg = (result.payload as string) || 'Failed to send request';
      if (/pending request/i.test(msg)) {
        // Backend already has a pending request: sync the UI instead of showing an error
        setRequestSent(true);
        setJoinModalGroup(null);
        return;
      }
      throw new Error(msg);
    }
  };

  // ── Details popup helpers ──────────────────────────────────────────────────
  const openDetails = () => {
    setShowMembersList(false);
    setDetailMembers(null);
    setDetailMembersError(null);
    setShowDetails(true);
    // Warm the user-info cache so the admin's name/photo can resolve (members only:
    // non-members may not be allowed to list a group's members)
    if (isMember && group.groupId && typeof fetchGroupMembers === 'function') {
      Promise.resolve(fetchGroupMembers(group.groupId)).catch(() => undefined);
    }
  };

  // Reset the claim once the param is gone
  useEffect(() => {
    if (!targetGroupId) claimedGroupParam = null;
  }, [targetGroupId]);

  // Opened from the search dropdown: scroll to this card and show its details
  useEffect(() => {
    if (!targetGroupId || !group.groupId || targetGroupId !== group.groupId) return;
    if (claimedGroupParam === targetGroupId) return;
    claimedGroupParam = targetGroupId;
    cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    openDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetGroupId, group.groupId]);

  // When the popup closes, clear ?group= so the same group can be opened again
  useEffect(() => {
    if (
      prevShowDetails.current &&
      !showDetails &&
      !navigatingAway.current &&
      targetGroupId &&
      targetGroupId === group.groupId
    ) {
      router.replace(pathname, { scroll: false });
    }
    prevShowDetails.current = showDetails;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showDetails]);

  // Members can see the full list. Names/photos are looked up with the awaited
  // getUserInfo (same as the Top Ranked cards), so they are filled in before the
  // list is shown. The synchronous cache lookup alone comes back empty at first.
  const toggleMembersList = async () => {
    const next = !showMembersList;
    setShowMembersList(next);
    if (next && detailMembers === null && isMember) {
      setDetailMembersLoading(true);
      setDetailMembersError(null);
      try {
        const res = await StudyGroupService.getGroupMembers(group.groupId);
        const list: any[] = [...(res?.members ?? [])].sort((a: any, b: any) => {
          if (a.role === 'leader' && b.role !== 'leader') return -1;
          if (b.role === 'leader' && a.role !== 'leader') return 1;
          return new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime();
        });
        const withProfiles = await Promise.all(
          list.map(async (m: any) => {
            try {
              const info: any = await getUserInfo(m.userId);
              return {
                ...m,
                name: info?.name && info.name !== 'Unknown User' ? info.name : undefined,
                avatar: info?.avatar || info?.profilePicture || info?.image || undefined,
              };
            } catch {
              return m;
            }
          })
        );
        setDetailMembers(withProfiles);
      } catch (err: any) {
        setDetailMembersError(err?.message || 'Could not load members.');
      } finally {
        setDetailMembersLoading(false);
      }
    }
  };

  const profileOf = (id: string) => {
    let p: any = null;
    try {
      p = resolveProfile(id, getUserInfo);
    } catch {
      p = null;
    }
    const name: string = p?.name || '';
    const avatar: string | undefined = p?.avatar || p?.profilePicture || p?.image || undefined;
    return { name, avatar };
  };

  // Leader name + photo: same async lookup the Top Ranked cards use (getUserInfo),
  // because the synchronous profileOf() above comes back empty until the cache is warm
  const [leaderInfo, setLeaderInfo] = useState<{ name: string; avatar?: string } | null>(null);
  useEffect(() => {
    if (!group.leaderId || typeof getUserInfo !== 'function') return;
    let cancelled = false;
    Promise.resolve(getUserInfo(group.leaderId))
      .then((info: any) => {
        if (cancelled || !info) return;
        setLeaderInfo({
          name: info.name && info.name !== 'Unknown User' ? info.name : '',
          avatar: info.avatar || info.profilePicture || info.image || undefined,
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group.leaderId]);

  const fallbackAdmin = group.leaderId ? profileOf(group.leaderId) : { name: '', avatar: undefined };
  const adminProfile = {
    name: leaderInfo?.name || fallbackAdmin.name,
    avatar: leaderInfo?.avatar || fallbackAdmin.avatar,
  };

  // If the photo URL changes, give it another chance to load
  useEffect(() => {
    setHeaderImgFailed(false);
  }, [adminProfile.avatar]);
  const adminName: string = adminProfile.name || 'Group admin';
  // Header subtitle (same idea as the Top Ranked cards): leader name, else the category
  const leaderLabel = adminProfile.name || (!isApiGroup ? group.leader : '');
  const subtitle = leaderLabel ? `Led by ${leaderLabel}` : group.category || 'Study group';

  const spotsColor = isFull ? 'text-red-700' : spotsLeft <= 5 ? 'text-orange-700' : 'text-emerald-800';
  const cameraOn = group.cameraRequired ?? group.cameraOn;

  const detailRows: [string, string][] = [
    ['Category', group.category || '—'],
    ['Visibility', group.visibility || '—'],
    ['Members', `${memberCount ?? 0}/${group.capacity ?? '—'}`],
    ['Daily Goal', group.goalHours ? `${group.goalHours}h` : '—'],
    ['Camera', cameraOn ? 'Required' : 'Optional'],
    [
      'Attendance',
      group.attendanceRequired
        ? `Required${group.minAttendancePercent ? ` (≥${group.minAttendancePercent}%)` : ''}`
        : 'Not required',
    ],
  ];

  const hasDescription = !!group.description?.trim();

  // CHANGED: the "Requested" button is now clickable (opens the cancel-request popup)
  const actionLabel = isMember
    ? 'Open Group'
    : isRequested
      ? 'Requested'
      : isFull
        ? 'Full'
        : isThisGroupJoining
          ? 'Joining...'
          : 'Join Group';
  const actionDisabled = (isFull && !isMember && !isRequested) || isThisGroupJoining || cancelling;

  return (
    <>
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        aria-label={`View details of ${group.title}`}
        onClick={openDetails}
        onKeyDown={(e) => {
          if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            openDetails();
          }
        }}
        className="group flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#e6ddd3] bg-white shadow-[0_2px_10px_-4px_rgba(74,55,40,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cbb8a4] hover:shadow-[0_10px_24px_-8px_rgba(74,55,40,0.14)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8b6f47]"
      >
        {/* Compact Header (same layout as the Top Ranked cards) */}
        <div className="border-b border-[#efe7dc] bg-[#faf6f0]/80 px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            {adminProfile.avatar && !headerImgFailed ? (
              <img
                src={adminProfile.avatar}
                alt={adminName}
                onError={() => setHeaderImgFailed(true)}
                className="h-9 w-9 flex-shrink-0 rounded-full border border-[#d8cbbd] object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#4a3728] text-xs font-bold text-white">
                {(group.title || 'G').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="truncate text-[15px] font-bold tracking-tight text-[#3a2a1e]">
                  {group.title}
                </h3>
                <div className="flex shrink-0 gap-1">
                  <div
                    title={group.visibility === 'public' ? 'Public group' : 'Private group'}
                    className="rounded-lg border border-[#e6ddd3] bg-white p-1 text-[#6b5847]"
                  >
                    {group.visibility === 'public' ? (
                      <Eye className="h-3 w-3" />
                    ) : (
                      <EyeOff className="h-3 w-3" />
                    )}
                  </div>
                  <div
                    title={cameraOn ? 'Camera required' : 'Camera optional'}
                    className="rounded-lg border border-[#e6ddd3] bg-white p-1 text-[#6b5847]"
                  >
                    {cameraOn ? (
                      <Camera className="h-3 w-3" />
                    ) : (
                      <CameraOff className="h-3 w-3" />
                    )}
                  </div>
                </div>
              </div>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-[#6b5847]">
                <Award className="h-3 w-3 flex-shrink-0 text-[#8b7355]" />
                <span className="truncate">{subtitle}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col gap-2.5 px-3 pb-3 pt-2.5">
          {/* Description: reserves only ONE line (min-h-[1rem]) so the gap stays small.
              Empty descriptions show a muted fallback instead of a blank hole. */}
          <p
            className={`line-clamp-2 min-h-[1rem] text-xs leading-snug ${
              hasDescription ? 'text-[#6b5847]' : 'italic text-[#a8998a]'
            }`}
          >
            {hasDescription ? group.description : 'No description yet'}
          </p>

          {/* Avatars + members popup (its own clicks must not open the details popup) */}
          <div className="flex flex-wrap items-center gap-x-2.5">
            <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
              <MembersButton
                groupName={group.title}
                members={previewMembers}
                memberCount={memberCount ?? 0}
                avatarSize={24}
                canViewAll={isMember}
                cacheKey={group.groupId}
                fetchMembers={() => StudyGroupService.getGroupMembers(group.groupId)}
                resolveProfile={(id) => resolveProfile(id, getUserInfo)}
              />
            </div>
            {!isApiGroup && <p className="text-[11px] text-[#745f4e]">by {group.leader}</p>}
          </div>

          {/* Compact Stats */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-[#efe7dc] bg-[#faf6f0]/90 px-2.5 py-2.5">
              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-[#8b7355]/10 text-[#6b5847]">
                <Clock className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold leading-none text-[#3a2a1e] tabular-nums">
                  {group.goalHours}h
                </p>
                <p className="mt-0.5 truncate text-[11px] font-medium text-[#745f4e]">Goal</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-[#efe7dc] bg-[#faf6f0]/90 px-2.5 py-2.5">
              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-[#8b7355]/10 text-[#6b5847]">
                <TrendingUp className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                {group.attendanceRequired ? (
                  <p className="text-sm font-bold leading-none text-[#3a2a1e] tabular-nums">
                    {group.minAttendancePercent ?? group.attendanceAvg ?? 0}%
                  </p>
                ) : (
                  <p className="truncate text-xs font-semibold leading-none text-[#745f4e]">
                    Optional
                  </p>
                )}
                <p className="mt-0.5 truncate text-[11px] font-medium text-[#745f4e]">Attendance</p>
              </div>
            </div>
          </div>

          {/* Capacity Bar */}
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="font-medium text-[#6b5847] tabular-nums">
                {memberCount}/{group.capacity} joined
              </span>
              <span className={`font-semibold tabular-nums ${spotsColor}`}>
                {isFull ? 'Full' : `${spotsLeft} spots left`}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ede4d9]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isFilling ? 'bg-[#8b6f47]' : 'bg-[#6b5847]'
                }`}
                style={{ width: `${Math.min((memberCount / group.capacity) * 100, 100)}%` }}
              />
            </div>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation(); // Join / Open / Cancel must not also open the details popup
              handleJoinClick();
            }}
            disabled={actionDisabled}
            className={`mt-auto w-full rounded-xl py-2 text-[13px] font-semibold transition-all duration-150 disabled:cursor-not-allowed ${
              isRequested && !isMember
                ? 'border border-amber-200 bg-amber-50 text-amber-700 hover:border-amber-300 hover:bg-amber-100 disabled:opacity-60'
                : isFull && !isMember
                ? 'bg-gray-100 text-gray-400'
                : isMember
                  ? 'border border-[#4a3728]/30 bg-[#faf6f0] text-[#4a3728] hover:border-[#4a3728] hover:bg-[#4a3728] hover:text-white'
                  : 'bg-[#4a3728] text-white shadow-xs hover:bg-[#3a2a1e] hover:shadow-sm active:scale-[0.99] disabled:opacity-60'
            }`}
          >
            {actionLabel}
          </button>
        </div>
      </div>

      {/* Everything below renders outside the clickable card, so clicks inside
          these popups never bubble up and re-open the details popup. */}
      {
        joinSuccess && (
          <div className="fixed bottom-6 right-6 z-50 bg-green-500 text-white px-5 py-3 rounded-xl shadow-xl text-sm font-semibold">
            ✓ {joinSuccess}
          </div>
        )
      }
      {
        joinError && (
          <div className="fixed bottom-6 right-6 z-50 bg-red-500 text-white px-5 py-3 rounded-xl shadow-xl text-sm font-semibold">
            ✕ {joinError}
          </div>
        )
      }
      {
        joinModalGroup && (
          <JoinGroupModal
            group={joinModalGroup}
            onClose={() => setJoinModalGroup(null)}
            onRequest={handleRequestAccess}
            isLoading={joinLoading || sendRequestLoading}
            existingRequest={existingRequest}  // ADD
          />
        )}

      {/* Group details popup */}
      {
        showDetails &&
        createPortal(
          <div
            className="fixed inset-0 z-[150] flex items-center justify-center bg-black/40 p-4"
            onClick={() => setShowDetails(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Group details"
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#e0d8cf] bg-white p-5 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-words text-lg font-bold text-[#4a3728]">{group.title}</h3>
                  {isCreator && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#8b7355] px-2 py-0.5 text-[10px] font-bold text-white">
                      <Crown size={10} /> Creator
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowDetails(false)}
                  aria-label="Close details"
                  className="p-1 text-gray-400 hover:text-gray-600"
                >
                  <X size={20} />
                </button>
              </div>

              {group.description && (
                <p className="mt-3 text-sm text-[#6b5847]">{group.description}</p>
              )}

              {/* Admin profile */}
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#e0d8cf] bg-white p-3">
                {adminProfile.avatar ? (
                  <img
                    src={adminProfile.avatar}
                    alt={adminName}
                    className="h-10 w-10 flex-shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-full bg-[#8b7355] text-xs font-bold text-white">
                    {adminProfile.name ? adminProfile.name.slice(0, 2).toUpperCase() : 'A'}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8b7355]">Admin</p>
                  <p className="truncate text-sm font-bold text-[#4a3728]">{adminName}</p>
                </div>
                <Crown size={14} className="ml-auto flex-shrink-0 text-[#8b7355]" />
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#f6ede8] p-3 text-xs text-[#4a3728]">
                {detailRows.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-[#6b5847]">{label}</dt>
                    <dd className="font-semibold capitalize">{value}</dd>
                  </div>
                ))}
              </dl>

              {/* View members: only members can list a group's members */}
              <div className="mt-4">
                {isMember ? (
                  <>
                    <button
                      type="button"
                      onClick={toggleMembersList}
                      aria-expanded={showMembersList}
                      className="flex w-full items-center justify-between rounded-xl border border-[#e0d8cf] bg-white px-3 py-2.5 text-sm font-semibold text-[#4a3728] transition hover:border-[#8b7355] hover:bg-[#f6ede8]"
                    >
                      <span className="flex items-center gap-2">
                        <Users size={14} className="text-[#8b7355]" />
                        {showMembersList ? 'Hide members' : 'View members'} ({detailMembers?.length ?? memberCount ?? 0})
                      </span>
                      <ChevronDown
                        size={14}
                        className={`text-[#8b7355] transition-transform ${showMembersList ? 'rotate-180' : ''}`}
                      />
                    </button>

                    {showMembersList && (
                      <div className="mt-2 max-h-56 space-y-2 overflow-y-auto pr-1">
                        {detailMembersLoading ? (
                          <div className="py-4 text-center text-xs text-[#6b5847]">Loading members...</div>
                        ) : detailMembersError ? (
                          <div className="py-4 text-center text-xs text-red-600">{detailMembersError}</div>
                        ) : !detailMembers || detailMembers.length === 0 ? (
                          <div className="py-4 text-center text-xs text-[#6b5847]">No members found</div>
                        ) : (
                          detailMembers.map((member: any) => {
                            // Prefer the awaited lookup done in toggleMembersList; fall back to the cache
                            const fallback = profileOf(member.userId);
                            const name: string = member.name || fallback.name || 'Member';
                            const avatar: string | undefined = member.avatar || fallback.avatar;
                            return (
                              <div
                                key={member.userId}
                                className="flex items-center gap-3 rounded-lg border border-[#e0d8cf] bg-[#fdf9f6] p-2.5"
                              >
                                {avatar ? (
                                  <img
                                    src={avatar}
                                    alt={name}
                                    className="h-9 w-9 flex-shrink-0 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-[#e0d8cf] text-xs font-bold text-[#4a3728]">
                                    {name.slice(0, 2).toUpperCase()}
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-[#4a3728]">{name}</p>
                                  <p className="text-[10px] text-[#6b5847]">
                                    {member.role === 'leader' ? '👑 Admin' : 'Member'}
                                    {member.joinedAt ? ` • Joined ${new Date(member.joinedAt).toLocaleDateString()}` : ''}
                                  </p>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-dashed border-[#e0d8cf] px-3 py-2.5 text-xs text-[#6b5847]">
                    <Users size={14} className="text-[#8b7355]" />
                    {memberCount ?? 0} {memberCount === 1 ? 'member' : 'members'} — join this group to see who is in it.
                  </div>
                )}
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDetails(false)}
                  className="rounded-lg px-4 py-2 text-sm font-semibold text-[#4a3728] hover:bg-[#f6ede8]"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={actionDisabled}
                  onClick={() => {
                    setShowDetails(false);
                    if (isMember) {
                      openGroupRoom(); // from the details popup: no confirmation
                    } else {
                      handleJoinClick(); // public: join confirmation; requested: cancel confirmation
                    }
                  }}
                  className={`rounded-lg px-5 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50 ${
                    isRequested && !isMember
                      ? 'border border-amber-200 bg-amber-50 text-amber-700 hover:border-amber-300 hover:bg-amber-100'
                      : 'bg-[#4a3728] text-white hover:bg-[#3a2a1e]'
                  }`}
                >
                  {actionLabel}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      }

      {/* Open confirmation popup (same look as My Groups) */}
      {
        showOpenConfirm &&
        createPortal(
          <div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4"
            onClick={() => setShowOpenConfirm(false)}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label="Confirm open group"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-[#e0d8cf] bg-white p-5 shadow-2xl"
            >
              <h3 className="text-base font-bold text-[#4a3728]">Open this group?</h3>
              <p className="mt-1 text-sm text-[#6b5847]">
                You&apos;re about to enter the meet for <b>{group.title}</b>.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowOpenConfirm(false)}
                  className="rounded-lg px-4 py-2 text-sm font-semibold text-[#4a3728] hover:bg-[#f6ede8]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  autoFocus
                  onClick={handleConfirmOpen}
                  className="rounded-lg bg-[#4a3728] px-4 py-2 text-sm font-bold text-white hover:bg-[#3a2a1e]"
                >
                  Yes, open
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      }

      {/* Join confirmation popup (same look as the Open popup) */}
      {
        showJoinConfirm &&
        createPortal(
          <div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4"
            onClick={() => setShowJoinConfirm(false)}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label="Confirm join group"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-[#e0d8cf] bg-white p-5 shadow-2xl"
            >
              <h3 className="text-base font-bold text-[#4a3728]">Join this group?</h3>
              <p className="mt-1 text-sm text-[#6b5847]">
                You&apos;re about to join <b>{group.title}</b>.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowJoinConfirm(false)}
                  className="rounded-lg px-4 py-2 text-sm font-semibold text-[#4a3728] hover:bg-[#f6ede8]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  autoFocus
                  onClick={handleConfirmJoin}
                  className="rounded-lg bg-[#4a3728] px-4 py-2 text-sm font-bold text-white hover:bg-[#3a2a1e]"
                >
                  Yes, join
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      }

      {/* NEW: Cancel request confirmation popup (same look as the Join popup) */}
      {
        showCancelConfirm &&
        createPortal(
          <div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4"
            onClick={() => !cancelling && setShowCancelConfirm(false)}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label="Confirm cancel join request"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-[#e0d8cf] bg-white p-5 shadow-2xl"
            >
              <h3 className="text-base font-bold text-[#4a3728]">Cancel join request?</h3>
              <p className="mt-1 text-sm text-[#6b5847]">
                Your request to join <b>{group.title}</b> will be withdrawn.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCancelConfirm(false)}
                  disabled={cancelling}
                  className="rounded-lg px-4 py-2 text-sm font-semibold text-[#4a3728] hover:bg-[#f6ede8] disabled:opacity-60"
                >
                  Keep request
                </button>
                <button
                  type="button"
                  autoFocus
                  disabled={cancelling}
                  onClick={handleConfirmCancel}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {cancelling ? 'Cancelling...' : 'Yes, cancel'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      }
    </>
  );
};

export default React.memo(GroupCard);