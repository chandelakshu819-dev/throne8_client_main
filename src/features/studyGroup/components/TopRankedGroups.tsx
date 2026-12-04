//src/features/studyGroup/components/TopRankedGroups.tsx

"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { TrendingUp, Users, Award, Crown, ChevronDown, X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectJoinLoading, selectTopRankedGroups, selectTopRankedGroupsLoading } from "@/hooks/studyGroup/features/groups/groupsSlice";
import { useGroupData } from "@/features/study-group/hooks/useGroupData";
import SkeletonLoader from "@/app/loading";
import { joinGroupThunk, sendJoinRequestThunk } from "@/hooks/studyGroup/features/groups/group.thunks";
import JoinGroupModal from "@/features/study-group/modals/joinGroupModal";
import StudyGroupService from "@/lib/api/studyGroup.service"; // <-- adjust path if yours differs
import {
  SectionHeader,
  ShowMoreButton,
} from "./GroupSectionUI";


/* ===================== CARD ===================== */
const TopRankedCard = ({
  group,
  onJoinClick,
  onCancelRequest,
  getUserInfo,
  isRequested,
}: {
  group: any;
  isRequested: boolean; // join request already sent (pending approval)
  onJoinClick: (group: any) => void;
  onCancelRequest: (group: any) => Promise<void>; // NEW: withdraw a pending join request
  getUserInfo: (userId: string) => any;
}) => {
  const router = useRouter();
  const [imgFailed, setImgFailed] = useState(false);
  const [showOpenConfirm, setShowOpenConfirm] = useState(false);
  const [showJoinConfirm, setShowJoinConfirm] = useState(false); // "Join this group?" popup
  const [showCancelConfirm, setShowCancelConfirm] = useState(false); // NEW: "Cancel join request?" popup
  const [cancelling, setCancelling] = useState(false); // NEW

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
      if (e.key !== "Escape") return;
      if (showOpenConfirm) setShowOpenConfirm(false);
      else if (showJoinConfirm) setShowJoinConfirm(false);
      else if (showCancelConfirm) setShowCancelConfirm(false);
      else setShowDetails(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showOpenConfirm, showJoinConfirm, showCancelConfirm, showDetails]);

  // Goes straight to the group room (no confirmation)
  const openRoom = () => {
    router.push(`/study/my-groups/${group.groupId || group.id}`);
  };

  // Used by the confirmation popup (card button flow)
  const handleConfirmOpen = () => {
    setShowOpenConfirm(false);
    openRoom();
  };

  // Used by the "Join this group?" popup
  const handleConfirmJoin = () => {
    setShowJoinConfirm(false);
    onJoinClick(group);
  };

  // NEW: used by the "Cancel join request?" popup
  const handleConfirmCancel = async () => {
    setCancelling(true);
    try {
      await onCancelRequest(group);
      setShowCancelConfirm(false);
    } finally {
      setCancelling(false);
    }
  };

  const memberCount = group.currentMemberCount ?? group.members ?? 0;
  const spotsLeft = group.capacity - memberCount;
  const isFull = spotsLeft <= 0;
  const spotsColor = isFull
    ? "text-red-700"
    : spotsLeft <= 5
      ? "text-orange-700"
      : "text-emerald-800";
  const pct = group.capacity
    ? Math.min(100, Math.round((memberCount / group.capacity) * 100))
    : 0;
  const attendance = group.minAttendancePercent ?? group.attendanceAvg ?? 75;
  const hasRealLeader = group.leader && !/^Leader \d+$/.test(group.leader);
  const subtitle = hasRealLeader
    ? `Led by ${group.leader}`
    : group.category || "Study group";
  const isCreator = group.isCreator === true || group.memberRole === "leader";
  const adminName: string = hasRealLeader ? group.leader : "Group admin";

  // The primary action is the same everywhere (card button + popup button)
  const handlePrimaryAction = () => {
    if (group.isMember) {
      // already member — ask for confirmation before opening the room
      setShowOpenConfirm(true);
      return;
    }
    if (isRequested) {
      // CHANGED: "Requested" button: ask to cancel the request first
      setShowCancelConfirm(true);
      return;
    }
    if (group.visibility === "private") {
      onJoinClick(group); // opens the join-code / request popup
    } else {
      setShowJoinConfirm(true); // public: confirm first
    }
  };

  // CHANGED: the "Requested" button is now clickable (opens the cancel-request popup)
  const actionLabel = group.isMember
    ? "Open Group"
    : isRequested
      ? "Requested"
      : isFull
        ? "Full"
        : "Join Group";
  const actionDisabled = (isFull && !group.isMember && !isRequested) || cancelling;

  const openDetails = () => {
    setShowMembersList(false);
    setDetailMembers(null);
    setDetailMembersError(null);
    setShowDetails(true);
  };

  // Members can see the full list; names/photos come from the same lookup as the leader
  const toggleMembersList = async () => {
    const next = !showMembersList;
    setShowMembersList(next);
    if (!next || detailMembers !== null || !group.isMember) return;
    setDetailMembersLoading(true);
    setDetailMembersError(null);
    try {
      const res = await StudyGroupService.getGroupMembers(group.groupId);
      const sorted: any[] = [...(res?.members ?? [])].sort((a: any, b: any) => {
        if (a.role === "leader" && b.role !== "leader") return -1;
        if (b.role === "leader" && a.role !== "leader") return 1;
        return new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime();
      });
      const withProfiles = await Promise.all(
        sorted.map(async (m: any) => {
          try {
            const info: any = await getUserInfo(m.userId);
            return { ...m, name: info?.name, avatar: info?.avatar };
          } catch {
            return m;
          }
        })
      );
      setDetailMembers(withProfiles);
    } catch (err: any) {
      setDetailMembersError(err?.message || "Could not load members.");
    } finally {
      setDetailMembersLoading(false);
    }
  };

  const detailRows: [string, string][] = [
    ["Category", group.category || "—"],
    ["Visibility", group.visibility || "—"],
    ["Members", `${memberCount}/${group.capacity ?? "—"}`],
    ["Daily Goal", group.goalHours ? `${group.goalHours}h` : "—"],
    ["Camera", group.cameraRequired ? "Required" : "Optional"],
    [
      "Attendance",
      group.attendanceRequired
        ? `Required${group.minAttendancePercent ? ` (≥${group.minAttendancePercent}%)` : ""}`
        : "Not required",
    ],
  ];

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        aria-label={`View details of ${group.title}`}
        onClick={openDetails}
        onKeyDown={(e) => {
          if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            openDetails();
          }
        }}
        className="group flex h-full min-h-[285px] cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#e6ddd3] bg-white shadow-[0_2px_10px_-4px_rgba(74,55,40,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cbb8a4] hover:shadow-[0_10px_24px_-8px_rgba(74,55,40,0.14)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8b6f47]"
      >
        {/* Compact Header */}
        <div className="border-b border-[#efe7dc] bg-[#faf6f0]/80 px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            {group.imgUrl && !imgFailed ? (
              <img
                src={group.imgUrl}
                alt={group.leader}
                onError={() => setImgFailed(true)}
                className="h-9 w-9 flex-shrink-0 rounded-full border border-[#d8cbbd] object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#4a3728] text-xs font-bold text-white">
                {(group.title || "G").charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="truncate text-[15px] font-bold tracking-tight text-[#3a2a1e]">
                  {group.title}
                </h3>
                {group.rank && (
                  <span className="shrink-0 rounded-full border border-[#8b7355]/20 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#6b5847] tabular-nums">
                    #{group.rank}
                  </span>
                )}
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
          <p className="line-clamp-2 min-h-[2rem] text-xs leading-snug text-[#6b5847]">
            {group.description || ""}
          </p>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-[#efe7dc] bg-[#faf6f0]/90 px-2.5 py-2.5">
              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-[#8b7355]/10 text-[#6b5847]">
                <TrendingUp className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold leading-none text-[#3a2a1e] tabular-nums">
                  {attendance}%
                </p>
                <p className="mt-0.5 truncate text-[11px] font-medium text-[#745f4e]">
                  Attendance
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-[#efe7dc] bg-[#faf6f0]/90 px-2.5 py-2.5">
              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-[#8b7355]/10 text-[#6b5847]">
                <Users className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold leading-none text-[#3a2a1e] tabular-nums">
                  {memberCount}/{group.capacity}
                </p>
                <p className="mt-0.5 truncate text-[11px] font-medium text-[#745f4e]">
                  Members
                </p>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="font-medium text-[#6b5847] tabular-nums">
                {memberCount}/{group.capacity} joined
              </span>
              <span className={`font-semibold tabular-nums ${spotsColor}`}>
                {isFull ? "Full" : `${spotsLeft} spots left`}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ede4d9]">
              <div
                className="h-full rounded-full bg-[#6b5847] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <button
            disabled={actionDisabled}
            onClick={(e) => {
              e.stopPropagation(); // Join / Open / Cancel must not also open the details popup
              handlePrimaryAction();
            }}
            className={`mt-auto w-full rounded-xl py-2 text-[13px] font-semibold transition-all duration-150 disabled:cursor-not-allowed ${
              group.isMember
                ? "border border-[#4a3728]/30 bg-[#faf6f0] text-[#4a3728] hover:border-[#4a3728] hover:bg-[#4a3728] hover:text-white"
                : isRequested
                  ? "border border-amber-200 bg-amber-50 text-amber-700 hover:border-amber-300 hover:bg-amber-100 disabled:opacity-60"
                : isFull
                  ? "bg-gray-100 text-gray-400"
                  : "bg-[#4a3728] text-white shadow-xs hover:bg-[#3a2a1e] hover:shadow-sm active:scale-[0.99]"
            }`}
          >
            {actionLabel}
          </button>
        </div>
      </div>

      {/* Popups render outside the clickable card, so clicks inside them never
          bubble up and re-open the details popup. */}
      {showDetails &&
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
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {group.rank && (
                      <span className="rounded-full border border-[#8b7355]/30 bg-[#faf6f0] px-2 py-0.5 text-[10px] font-bold text-[#6b5847]">
                        Rank #{group.rank}
                      </span>
                    )}
                    {isCreator && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#8b7355] px-2 py-0.5 text-[10px] font-bold text-white">
                        <Crown size={10} /> Creator
                      </span>
                    )}
                  </div>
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
                {group.imgUrl && !imgFailed ? (
                  <img
                    src={group.imgUrl}
                    alt={adminName}
                    onError={() => setImgFailed(true)}
                    className="h-10 w-10 flex-shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-full bg-[#8b7355] text-xs font-bold text-white">
                    {hasRealLeader ? adminName.slice(0, 2).toUpperCase() : "A"}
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
                {group.isMember ? (
                  <>
                    <button
                      type="button"
                      onClick={toggleMembersList}
                      aria-expanded={showMembersList}
                      className="flex w-full items-center justify-between rounded-xl border border-[#e0d8cf] bg-white px-3 py-2.5 text-sm font-semibold text-[#4a3728] transition hover:border-[#8b7355] hover:bg-[#f6ede8]"
                    >
                      <span className="flex items-center gap-2">
                        <Users size={14} className="text-[#8b7355]" />
                        {showMembersList ? "Hide members" : "View members"} ({detailMembers?.length ?? memberCount})
                      </span>
                      <ChevronDown
                        size={14}
                        className={`text-[#8b7355] transition-transform ${showMembersList ? "rotate-180" : ""}`}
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
                            const name: string = member.name || "Member";
                            return (
                              <div
                                key={member.userId}
                                className="flex items-center gap-3 rounded-lg border border-[#e0d8cf] bg-[#fdf9f6] p-2.5"
                              >
                                {member.avatar ? (
                                  <img
                                    src={member.avatar}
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
                                    {member.role === "leader" ? "👑 Admin" : "Member"}
                                    {member.joinedAt ? ` • Joined ${new Date(member.joinedAt).toLocaleDateString()}` : ""}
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
                    {memberCount} {memberCount === 1 ? "member" : "members"} — join this group to see who is in it.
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
                    if (group.isMember) {
                      openRoom(); // from the details popup: no confirmation
                    } else {
                      handlePrimaryAction(); // public: join confirmation; requested: cancel confirmation
                    }
                  }}
                  className={`rounded-lg px-5 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50 ${
                    isRequested && !group.isMember
                      ? "border border-amber-200 bg-amber-50 text-amber-700 hover:border-amber-300 hover:bg-amber-100"
                      : "bg-[#4a3728] text-white hover:bg-[#3a2a1e]"
                  }`}
                >
                  {actionLabel}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Open confirmation popup (same look as My Groups) */}
      {showOpenConfirm &&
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
        )}

      {/* Join confirmation popup (same look as the Open popup) */}
      {showJoinConfirm &&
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
        )}

      {/* NEW: Cancel request confirmation popup (same look as the Join popup) */}
      {showCancelConfirm &&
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
                  {cancelling ? "Cancelling..." : "Yes, cancel"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

/* ===================== MAIN ===================== */
interface TopRankedGroupsProps {
  /** Becomes true once the page's Top Ranked request has finished. */
  fetched?: boolean;
  /** Called once this section is fully ready (cards shown, or nothing to show). */
  onReady?: () => void;
}

export default function TopRankedGroups({ fetched = true, onReady }: TopRankedGroupsProps) {
  const apiGroups = useAppSelector(selectTopRankedGroups) ?? [];
  const isLoading = useAppSelector(selectTopRankedGroupsLoading);
  const [error, setError] = useState<string | null>(null);

  // NEW: removeJoinRequestFromCache (add this to useGroupData, next to addJoinRequestToCache)
  const { getJoinRequestForGroup, addJoinRequestToCache, removeJoinRequestFromCache, getUserInfo } =
    useGroupData() as any;

  // Store enriched groups in local state
  const [topThreeGroups, setTopThreeGroups] = useState<any[]>([]);
  // True once the groups from the API have been enriched with leader info.
  // Until then we keep showing the skeleton so this section holds its place
  // above "University Groups" instead of popping in late.
  const [isEnriched, setIsEnriched] = useState(false);
  const isEnriching = apiGroups.length > 0 && !isEnriched;

  const INITIAL_CARDS = 3; // one full row of 3 before "Show More"
  const [showAll, setShowAll] = useState(false);
  const dispatch = useAppDispatch();
  const joinLoading = useAppSelector(selectJoinLoading);
  const [joinModalGroup, setJoinModalGroup] = useState<any>(null);
  const [joinSuccess, setJoinSuccess] = useState<string | null>(null);
  const [requestedIds, setRequestedIds] = useState<Set<string>>(new Set()); // requests sent this session
  const closeJoinTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Clear the auto-close timer if the section unmounts
  useEffect(() => () => clearTimeout(closeJoinTimer.current), []);

  // True when a join request for this group is already pending
  const isRequested = (group: any): boolean =>
    requestedIds.has(group.groupId) ||
    getJoinRequestForGroup?.(group.groupId)?.status === 'pending';

  const displayedGroups = showAll ? topThreeGroups : topThreeGroups.slice(0, INITIAL_CARDS);
  const hasMoreGroups = topThreeGroups.length > INITIAL_CARDS;

  const handleJoinClick = (group: any) => {
    if (group.isMember || isRequested(group)) {
      return;
    }
    if (group.visibility === 'private') {
      setJoinModalGroup(group);
    } else {
      handlePublicJoin(group.groupId || '');
    }
  };

  // NEW: withdraw a pending join request
  const handleCancelRequest = async (group: any) => {
    const groupId = group.groupId || '';
    try {
      await StudyGroupService.cancelJoinRequest(groupId);
      removeJoinRequestFromCache?.(groupId);
      setRequestedIds(prev => {
        const next = new Set(prev);
        next.delete(groupId);
        return next;
      });
      setJoinSuccess('Join request cancelled');
      setTimeout(() => setJoinSuccess(null), 3000);
    } catch (err: any) {
      setError(err?.message || 'Failed to cancel request');
      setTimeout(() => setError(null), 3000);
    }
  };

  const handlePublicJoin = async (groupId: string) => {
    const result = await dispatch(joinGroupThunk({ groupId }));
    if (joinGroupThunk.fulfilled.match(result)) {
      setJoinSuccess('Successfully joined the group!');
      setTimeout(() => setJoinSuccess(null), 3000);
      setTopThreeGroups(prev =>
        prev.map(g => g.groupId === groupId ? { ...g, isMember: true } : g)
      );
    } else {
      setJoinSuccess(null);
      const errMsg = result.payload as string;
      setError(errMsg || 'Failed to join group');
      setTimeout(() => setError(null), 3000);
    }
  };

  const handleRequestAccess = async (message: string) => {
    if (!joinModalGroup) return;
    const result = await dispatch(
      sendJoinRequestThunk({ groupId: joinModalGroup.groupId || '', message })
    );
    if (sendJoinRequestThunk.rejected.match(result)) {
      const msg = (result.payload as string) || 'Failed to send request';
      if (/pending request/i.test(msg)) {
        // Backend already has a pending request: sync the UI instead of showing an error
        const existingId = joinModalGroup.groupId || '';
        setRequestedIds(prev => new Set(prev).add(existingId));
        setJoinModalGroup(null);
        return;
      }
      throw new Error(msg);
    }

    const groupId = joinModalGroup.groupId || '';
    const payload: any = result.payload;

    // Remember the request so the button shows "Requested"
    setRequestedIds(prev => new Set(prev).add(groupId));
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

  // Tell the page when this section is ready so it can show the sections below
  useEffect(() => {
    if (!fetched) return;
    if (apiGroups.length === 0 || isEnriched) onReady?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetched, apiGroups.length, isEnriched]);

  useEffect(() => {
    if (apiGroups.length === 0) return;

    const enrichGroups = async () => {
      const enriched = await Promise.all(
        apiGroups.slice(0, 10).map(async (g: any, index: number) => {
          const leaderInfo = await getUserInfo(g.leaderId);

          const leaderName = leaderInfo.name !== 'Unknown User'
            ? leaderInfo.name
            : `Leader ${index + 1}`;

          const leaderAvatar = leaderInfo.avatar
            ?? g.avatar
            ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(leaderName)}&background=8b7355&color=fff&size=400`;

          return {
            ...g,
            id: index + 1,
            rank: index + 1,
            attendanceAvg: g.minAttendancePercent ?? 75,
            members: g.currentMemberCount,
            leader: leaderName,
            imgUrl: leaderAvatar,
          };
        })
      );
      setTopThreeGroups(enriched);
      setIsEnriched(true);
    };

    enrichGroups();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiGroups]);

  if (!fetched || isLoading || isEnriching) {
    return <SkeletonLoader count={3} className="px-4" />
  }

  if (topThreeGroups.length === 0) return null;

  return (
    <section className="w-full">
      <SectionHeader
        title="Top Ranked Groups"
        subtitle="Join the most active and successful study communities"
      />

      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 justify-items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {displayedGroups.map(group => (
          <div key={group.id} className="h-full">
            <TopRankedCard
              group={group}
              onJoinClick={handleJoinClick}
              onCancelRequest={handleCancelRequest}
              getUserInfo={getUserInfo}
              isRequested={isRequested(group)}
            />
          </div>
        ))}
      </div>

      {hasMoreGroups && (
        <ShowMoreButton expanded={showAll} onClick={() => setShowAll(prev => !prev)} />
      )}

      {joinSuccess && (
        <div className="fixed bottom-6 right-6 z-50 bg-green-500 text-white px-5 py-3 rounded-xl shadow-xl text-sm font-semibold animate-pulse">
          ✓ {joinSuccess}
        </div>
      )}

      {error && (
        <div className="fixed bottom-6 right-6 z-50 bg-red-500 text-white px-5 py-3 rounded-xl shadow-xl text-sm font-semibold">
          ✕ {error}
        </div>
      )}

      {joinModalGroup && (
        <JoinGroupModal
          group={joinModalGroup}
          onClose={() => setJoinModalGroup(null)}
          onRequest={handleRequestAccess}
          isLoading={joinLoading}
          existingRequest={joinModalGroup ? getJoinRequestForGroup(joinModalGroup.groupId || '') : null}
        />
      )}
    </section>
  )
}