//src/app/studyGroup/study/my-groups/page.tsx
'use client';

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users, Crown, Calendar, Clock, Camera, CameraOff, Globe, Lock,
  UserPlus, Settings, LogOut, MoreVertical, Target, TrendingUp,
  Award, MessageCircle, Bell, Search, Filter, ChevronRight, X,
  Trash2, Edit, CheckCircle, ChevronDown,
  Check, ArrowRight, Layers, Compass, Send, Eye, EyeOff
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/core/store/store.hooks";
import { updateGroup, deleteGroup, leaveGroup, selectMyGroups, selectMyGroupsLoading, selectGroupMembers, selectGroupMembersLoading, selectPendingRequests, selectPendingRequestsLoading, selectRespondToRequestLoading, selectAttendanceStatus, selectAttendancePercentage, selectUserStreak } from "@/hooks/studyGroup/features/groups/groupsSlice";
import { deleteGroupThunk, fetchUserStreakThunk, fetchAttendancePercentageThunk, fetchAttendanceStatusThunk, fetchMyGroupsThunk, generateInviteLinkThunk, getGroupPendingRequestsThunk, leaveGroupThunk, removeMemberThunk, respondToJoinRequestThunk, updateGroupThunk } from "@/hooks/studyGroup/features/groups/group.thunks";
import {useAuth} from "@/features/auth/hooks/useAuth";
import { selectTimerStats } from "@/hooks/studyGroup/features/timer/timerSlice";
import { getTimerStatsThunk } from "@/hooks/studyGroup/features/timer/timer.thunks";
import StudyGroupService, { GroupCategory, GroupVisibility, MyRequestsResponse } from "@/lib/api/studyGroup.service";
import { useGroupData } from "@/features/study-group/hooks/useGroupData";
import { Group, SettingsModalProps } from "@/features/study-group/interface";
import { STUDY_PAGE_WRAP } from "@/features/study-group/constants/pageLayout";
// Same member-avatar pieces the Groups page card uses (adjust the path if your folder differs)
import { MembersButton } from "@/features/studyGroup/components/GroupMembers";
import { useMemberProfiles, resolveProfile } from "@/features/studyGroup/components/useMemberProfiles";



// The API sends isCreator for the logged-in user; fall back to comparing leaderId
const isGroupLeader = (g: any, uid?: string): boolean =>
  !!g && (g.isCreator === true || (!!uid && g.leaderId === uid));

// ─── Settings form helpers ────────────────────────────────────
// Every value is kept as a string/boolean while typing, so number fields can be
// cleared and retyped freely. They are validated and converted only on save.
interface SettingsForm {
  title: string;
  description: string;
  category: string;
  visibility: string;
  goalHours: string;
  capacity: string;
  cameraRequired: boolean;
  attendanceRequired: boolean;
  minAttendancePercent: string;
}

const formFromGroup = (g: any): SettingsForm => ({
  title: g?.title ?? '',
  description: g?.description ?? '',
  category: g?.category ?? '',
  visibility: g?.visibility ?? 'public',
  goalHours: String(g?.goalHours ?? ''),
  capacity: String(g?.capacity ?? ''),
  cameraRequired: !!g?.cameraRequired,
  attendanceRequired: !!g?.attendanceRequired,
  minAttendancePercent: String(g?.minAttendancePercent ?? ''),
});

const fieldCls =
  'w-full px-3 py-2 border-2 border-[#e0d8cf] focus:border-[#8b7355] rounded-lg outline-none text-xs sm:text-sm text-[#4a3728] bg-white';

// ─── SettingsModal (creator management only) ──────────────────
const SettingsModal: React.FC<SettingsModalProps & { initialTab?: string }> = ({ userId, isOpen, onClose, group, onUpdate, onDelete, onLeave, initialTab }) => {
  const dispatch = useAppDispatch();
  const { fetchGroupMembers: fetchEnrichedMembers, groupMembers: enrichedMembers, isLoadingGroupMembers: enrichedLoading, getUserInfoSync } = useGroupData();
  const groupMembers = enrichedMembers; // hook se
  const membersLoading = enrichedLoading; // hook se
  const [showRequestsDropdown, setShowRequestsDropdown] = useState(false);
  const [activeTab, setActiveTab] = useState<string>(initialTab ?? 'overview');
  const pendingRequestsMap = useAppSelector(selectPendingRequests);
  const pendingRequestsLoading = useAppSelector(selectPendingRequestsLoading);
  const respondLoading = useAppSelector(selectRespondToRequestLoading);
  const timerStats = useAppSelector(selectTimerStats);
  const attendancePercentage = useAppSelector(selectAttendancePercentage);
  const userStreak = useAppSelector(selectUserStreak);

  // Current group ki pending requests
  const pendingRequests = pendingRequestsMap[(group as any)?.groupId] ?? [];

  const [form, setForm] = useState<SettingsForm>(() => formFromGroup(group));
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (group) {
      setForm(formFromGroup(group));
      setFormError(null);
    }
  }, [(group as any)?.groupId]);

  const setField = <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]): void => {
    setForm((f) => ({ ...f, [key]: value }));
    setFormError(null);
  };

  // Which fields differ from the saved group?
  const savedForm = formFromGroup(group);
  const changedKeys = (Object.keys(form) as (keyof SettingsForm)[]).filter((k) => form[k] !== savedForm[k]);
  const isDirty = changedKeys.length > 0;

  // Real attendance % and warning count per member (leader only, from the server)
  const [memberStats, setMemberStats] = useState<{
    members: { userId: string; role: string; attendancePercentage: number | null; totalDays: number; warningCount: number }[];
    averageAttendance: number | null;
    warnedMembers: number;
  } | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const loadMemberStats = async (groupId: string): Promise<void> => {
    setStatsLoading(true);
    try {
      setMemberStats(await StudyGroupService.getGroupMemberStats(groupId));
    } catch {
      setMemberStats(null);
    } finally {
      setStatsLoading(false);
    }
  };

  // Backend validates category against this enum. Keep the group's current value
  // selectable even if it is not in the list.
  const categories: string[] = Object.values(GroupCategory);
  const categoryOptions: string[] =
    form.category && !categories.includes(form.category) ? [form.category, ...categories] : categories;

  const handleRemoveMember = (memberId: string): void => {
    if (window.confirm('Remove this member from group?')) {
      dispatch(removeMemberThunk({ groupId: (group as any).groupId, userId: memberId }))
        .unwrap()
        .then(() => {
          fetchEnrichedMembers((group as any).groupId); 
        })
        .catch((err: any) => alert(err));
    }
  };

  const handleSave = (): void => {
    if (!group) return;
    if (!isDirty) { setFormError('Change at least one field before saving.'); return; }
    if (!form.title.trim()) { setFormError('Group title is required.'); return; }

    const goal = Number(form.goalHours);
    const cap = Number(form.capacity);
    const minAtt = form.minAttendancePercent === '' ? 75 : Number(form.minAttendancePercent);
    const memberCount = (group as any).currentMemberCount ?? 1;

    if (changedKeys.includes('goalHours') && (form.goalHours === '' || isNaN(goal) || goal < 1 || goal > 24)) {
      setFormError('Daily goal must be between 1 and 24 hours.'); return;
    }
    if (changedKeys.includes('capacity') && (form.capacity === '' || isNaN(cap) || cap < 5 || cap > 100)) {
      setFormError('Capacity must be between 5 and 100.'); return;
    }
    if (changedKeys.includes('capacity') && cap < memberCount) {
      setFormError(`Capacity can't be lower than the current member count (${memberCount}).`); return;
    }
    if (form.attendanceRequired && (changedKeys.includes('minAttendancePercent') || changedKeys.includes('attendanceRequired')) &&
        (isNaN(minAtt) || minAtt < 50 || minAtt > 100)) {
      setFormError('Minimum attendance must be between 50 and 100.'); return;
    }

    // Send only what actually changed
    const payload: any = {};
    if (changedKeys.includes('title')) payload.title = form.title.trim();
    if (changedKeys.includes('description')) payload.description = form.description.trim();
    if (changedKeys.includes('category')) payload.category = form.category;
    if (changedKeys.includes('visibility')) payload.visibility = form.visibility;
    if (changedKeys.includes('goalHours')) payload.goalHours = goal;
    if (changedKeys.includes('capacity')) payload.capacity = cap;
    if (changedKeys.includes('cameraRequired')) payload.cameraRequired = form.cameraRequired;
    if (changedKeys.includes('attendanceRequired')) payload.attendanceRequired = form.attendanceRequired;
    if (form.attendanceRequired && (changedKeys.includes('minAttendancePercent') || changedKeys.includes('attendanceRequired')))
      payload.minAttendancePercent = minAtt;

    onUpdate((group as any).groupId, payload);
    onClose();
  };

  const handleDiscard = (): void => {
    setForm(formFromGroup(group));
    setFormError(null);
  };

  const handleDelete = (): void => { if (group && window.confirm('Are you sure you want to delete this group? This action cannot be undone.')) { onDelete((group as any).groupId); onClose(); } };
  const handleLeave = (): void => { if (group && window.confirm('Are you sure you want to leave this group?')) { onLeave((group as any).groupId); onClose(); } };

  const handleRespondRequest = async (
    joinRequestId: string,
    action: 'approve' | 'reject'
  ): Promise<void> => {
    dispatch(respondToJoinRequestThunk({
      joinRequestId,
      groupId: (group as any).groupId,
      action,
    }))
      .unwrap()
      .then(() => {
        if (action === 'approve') {
          fetchEnrichedMembers((group as any).groupId);
        }
      })
      .catch((err: any) => alert(err));
  };

  const handleCopyInviteLink = async (): Promise<void> => {
    try {
      const res: any = await dispatch(
        generateInviteLinkThunk({ groupId: (group as any).groupId, options: { expiresInHours: 168 } })
      ).unwrap();
      await navigator.clipboard.writeText(res.inviteLink);
      alert('Invite link copied! It works for 7 days and lets people join without approval.');
    } catch (err: any) {
      alert(typeof err === 'string' ? err : err?.message || 'Failed to create invite link');
    }
  };

  // Remind: soft nudge (no strike). The server allows one per member per 24h.
  const [remindedIds, setRemindedIds] = useState<Set<string>>(new Set());
  const [remindingId, setRemindingId] = useState<string | null>(null);

  const handleRemindMember = async (targetUserId: string, memberName: string): Promise<void> => {
    setRemindingId(targetUserId);
    try {
      const { liveNow } = await StudyGroupService.remindMember((group as any).groupId, targetUserId);
      setRemindedIds((prev) => new Set(prev).add(targetUserId));
      alert(liveNow ? `${memberName} was told the live class is on.` : `Reminder sent to ${memberName}.`);
    } catch (err: any) {
      // "already reminded" also lands here; keep the button disabled in that case
      if (/already reminded/i.test(err?.message || '')) {
        setRemindedIds((prev) => new Set(prev).add(targetUserId));
      }
      alert(err?.message || 'Failed to send reminder');
    } finally {
      setRemindingId(null);
    }
  };

  const remindButton = (targetUserId: string, name: string) => {
    const done = remindedIds.has(targetUserId);
    return (
      <button
        onClick={() => handleRemindMember(targetUserId, name)}
        disabled={done || remindingId === targetUserId}
        className="px-2 py-1 border border-[#8b7355] text-[#4a3728] hover:bg-[#e0d8cf] disabled:opacity-50 disabled:cursor-not-allowed rounded text-xs font-semibold flex-shrink-0"
      >
        {done ? 'Reminded' : remindingId === targetUserId ? 'Sending…' : 'Remind'}
      </button>
    );
  };

  const handleWarnMember = async (targetUserId: string, memberName: string): Promise<void> => {
    const reason = window.prompt(`Reason for warning ${memberName}?`);
    if (!reason || !reason.trim()) return;
    try {
      await StudyGroupService.warnMember((group as any).groupId, targetUserId, reason.trim());
      await loadMemberStats((group as any).groupId);
    } catch (err: any) {
      alert(err?.message || 'Failed to warn member');
    }
  };


  const getUserInfo = (userId: string) => {
    const dataatGetUserInfo = getUserInfoSync(userId);

    return dataatGetUserInfo;
  };



  useEffect(() => {
    if (isOpen && group) {
      fetchEnrichedMembers((group as any).groupId);
      dispatch(fetchUserStreakThunk());
      if (isGroupLeader(group, userId)) {
        loadMemberStats((group as any).groupId);
        dispatch(getGroupPendingRequestsThunk({ groupId: (group as any).groupId }));
      }
    }
  }, [isOpen, (group as any)?.groupId, dispatch]);

  if (!isOpen || !group) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-2xl w-full max-w-5xl my-4 sm:my-8 max-h-[95vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-[#e0d8cf] p-3 sm:p-4 flex justify-between items-start sm:items-center rounded-t-xl sm:rounded-t-2xl z-10">
          <div className="flex-1 min-w-0 pr-2">
            <h2 className="text-lg sm:text-xl font-bold text-[#4a3728] truncate">{isGroupLeader(group, userId) ? 'Group Management' : 'Group Info'}</h2>
            <p className="text-xs sm:text-sm text-[#6b5847] truncate">{group.title}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 flex-shrink-0 p-1"><X size={20} className="sm:w-6 sm:h-6" /></button>
        </div>

        {isGroupLeader(group, userId) ? (
          <>
            <div className="border-b border-[#e0d8cf] bg-[#f6ede8] px-2 sm:px-4 overflow-x-auto">
              <div
                className="flex gap-1 sm:gap-2 min-w-max sm:min-w-0">
                {['overview', 'members', 'settings'].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 sm:px-4 py-2 sm:py-3 font-semibold text-xs sm:text-sm transition-all whitespace-nowrap ${activeTab === tab ? 'border-b-4 border-[#8b7355] text-[#4a3728]' : 'text-[#6b5847] hover:text-[#4a3728]'}`}>
                    {/* {tab === 'members' ? `Members (${members.length})` :  */}
                    {tab === 'members' ? `Members (${groupMembers.length || (group as any).currentMemberCount})` : tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 sm:p-4 md:p-6">
              {activeTab === 'overview' && (
                <div className="space-y-3 sm:space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
                    {[

                      { label: 'Total Members', value: (group as any).currentMemberCount ?? groupMembers.length },
                      { label: 'Avg Attendance', value: statsLoading ? '…' : memberStats?.averageAttendance != null ? `${memberStats.averageAttendance}%` : '—' },
                      { label: 'Visibility', value: group.visibility },
                      { label: 'Warned Members', value: statsLoading ? '…' : (memberStats?.warnedMembers ?? 0) },
                    ].map(({ label, value }) => (
                      <div key={label} className="bg-[#f6ede8] rounded-lg p-2 sm:p-3 border border-[#e0d8cf]">
                        <div className="text-xl sm:text-2xl font-bold text-[#4a3728]">{value}</div>
                        <div className="text-[10px] sm:text-xs text-[#6b5847] mt-1">{label}</div>
                      </div>
                    ))}
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-[#4a3728] mb-2">Top Performers (by join date)</h3>
                    <div className="space-y-2">
                      {membersLoading ? (
                        <div className="text-xs text-[#6b5847] text-center py-2">Loading...</div>
                      ) :
                        groupMembers.slice(0, 3).map((member: any, index: any) => {
                          const userInfo = getUserInfo(member.userId);
                          return (
                            <div key={member.userId} className="flex items-center gap-2 p-2 bg-[#f6ede8] rounded-lg text-sm">
                              <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center font-bold bg-[#8b7355] text-white text-xs flex-shrink-0">{index + 1}</div>
                              {userInfo.avatar ? (
                                <img src={userInfo.avatar} alt={userInfo.name} className="w-7 h-7 rounded-full object-cover flex-shrink-0" />
                              ) : (
                                <div className="w-7 h-7 rounded-full bg-[#e0d8cf] flex items-center justify-center text-[#4a3728] text-xs font-bold flex-shrink-0">
                                  {userInfo.name.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="font-semibold text-[#4a3728] text-xs sm:text-sm truncate flex items-center gap-1">
                                  {member.userId === userId ? (
                                    <>
                                      <span>You</span>
                                    </>
                                  ) : (
                                    userInfo.name
                                  )}
                                </div>
                                <div className="text-[10px] sm:text-xs text-[#6b5847]">
                                  {member.role === 'leader' ? '👑 Leader' : 'Member'} • Joined {new Date(member.joinedAt).toLocaleDateString()}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      {!membersLoading && groupMembers.length === 0 && (
                        <div className="text-xs text-[#6b5847] text-center py-2">No members found</div>
                      )}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-[#4a3728] mb-2">Needs Attention</h3>
                    {(() => {
                      const needsAttention = (memberStats?.members ?? []).filter(
                        (m) =>
                          m.role !== 'leader' &&
                          ((m.attendancePercentage !== null && m.attendancePercentage < 80) || m.warningCount > 0)
                      );
                      if (statsLoading) {
                        return <div className="text-xs text-[#6b5847] text-center py-2">Loading...</div>;
                      }
                      if (needsAttention.length === 0) {
                        return <div className="text-center py-3 sm:py-4 text-xs sm:text-sm text-[#6b5847] bg-[#f6ede8] rounded-lg">All members performing well</div>;
                      }
                      return (
                        <div className="space-y-2">
                          {needsAttention.map((member) => {
                            const info = getUserInfo(member.userId);
                            return (
                              <div key={member.userId} className="flex items-center gap-2 p-2 bg-[#f6ede8] rounded-lg border border-[#e0d8cf] text-sm">
                                {info.avatar ? (
                                  <img src={info.avatar} alt={info.name} className="w-7 h-7 rounded-full object-cover flex-shrink-0" />
                                ) : (
                                  <div className="w-7 h-7 rounded-full bg-[#e0d8cf] flex items-center justify-center text-[#4a3728] text-xs font-bold flex-shrink-0">
                                    {info.name.slice(0, 2).toUpperCase()}
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <div className="font-semibold text-[#4a3728] text-xs sm:text-sm truncate">{info.name}</div>
                                  <div className="text-[10px] sm:text-xs text-[#6b5847]">
                                    {member.attendancePercentage !== null && member.attendancePercentage < 80 && `${member.attendancePercentage}% attendance`}
                                    {member.attendancePercentage !== null && member.attendancePercentage < 80 && member.warningCount > 0 && ' • '}
                                    {member.warningCount > 0 && `${member.warningCount} warning(s)`}
                                  </div>
                                </div>
                                {remindButton(member.userId, info.name)}
                                <button onClick={() => handleWarnMember(member.userId, info.name)} className="px-2 py-1 bg-[#8b7355] hover:bg-[#6b5847] text-white rounded text-xs font-semibold flex-shrink-0">Warn</button>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {activeTab === 'members' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs sm:text-sm font-bold text-[#4a3728]">All Members</h3>
                    <div className="text-xs text-[#6b5847]">
                      {groupMembers.length || (group as any).currentMemberCount} / {group.capacity} members
                    </div>
                  </div>
                  <div className="space-y-2 max-h-[50vh] overflow-y-auto">
                    {membersLoading ? (
                      <div className="text-xs text-center py-4 text-[#6b5847]">Loading members...</div>
                    ) : groupMembers.length === 0 ? (
                      <div className="text-xs text-center py-4 text-[#6b5847]">No members found</div>
                    ) : groupMembers.map((member: any) => {
                      const userInfo = getUserInfo(member.userId);
                     
                      return (
                        <div key={member.userId} className="p-2 sm:p-3 bg-[#f6ede8] rounded-lg hover:bg-[#e0d8cf] transition-all border border-[#e0d8cf]">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              {userInfo.avatar ? (
                                <img src={userInfo.avatar} alt={userInfo.name} className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-[#e0d8cf] flex items-center justify-center text-xs font-bold text-[#4a3728] flex-shrink-0">
                                  {userInfo.name.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="font-semibold text-[#4a3728] text-xs sm:text-sm truncate flex items-center gap-1">
                                  {member.userId === userId ? (
                                    <>
                                      <span>You</span>
                                    </>
                                  ) : (
                                    userInfo.name
                                  )}
                                </div>
                                <div className="text-[10px] sm:text-xs text-[#6b5847]">
                                  {member.role === 'leader' ? '👑 Leader' : 'Member'} • Joined {new Date(member.joinedAt).toLocaleDateString()}
                                </div>
                              </div>
                            </div>

                            {isGroupLeader(group, userId) && member.userId !== userId && (
                              <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                                {member.role !== 'leader' && remindButton(member.userId, userInfo.name)}
                              <button
                                onClick={() => handleRemoveMember(member.userId)}
                                className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-semibold flex items-center gap-1 flex-shrink-0"
                              >
                                <X size={10} /> Remove
                              </button>
                              </div>
                            )}
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 pt-2 border-t border-[#e0d8cf]">
                            <div>
                              <div className="text-[10px] sm:text-xs text-[#6b5847]">Role</div>
                              <div className="text-xs sm:text-sm font-bold text-[#4a3728] capitalize">{member.role}</div>
                            </div>
                            <div>
                              <div className="text-[10px] sm:text-xs text-[#6b5847]">Study Time</div>
                              <div className="text-xs sm:text-sm font-bold text-[#4a3728]">—</div>
                            </div>
                            <div>
                              <div className="text-[10px] sm:text-xs text-[#6b5847]">Attendance</div>
                              <div className="text-xs sm:text-sm font-bold text-[#4a3728]">—</div>
                            </div>
                            <div>
                              <div className="text-[10px] sm:text-xs text-[#6b5847]">Streak</div>
                              <div className="text-xs sm:text-sm font-bold text-[#4a3728]">—</div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#4a3728] mb-1">Group Title</label>
                      <input
                        type="text"
                        value={form.title}
                        onChange={(e) => setField('title', e.target.value)}
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4a3728] mb-1">Category</label>
                      <select
                        value={form.category}
                        onChange={(e) => setField('category', e.target.value)}
                        className={fieldCls}
                      >
                        {categoryOptions.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4a3728] mb-1">Description</label>
                    <textarea
                      value={form.description}
                      onChange={(e) => setField('description', e.target.value)}
                      rows={2}
                      className={`${fieldCls} resize-none`}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#4a3728] mb-1">Daily Goal (hrs)</label>
                      <input
                        type="number" inputMode="numeric" min="1" max="24"
                        value={form.goalHours}
                        onChange={(e) => setField('goalHours', e.target.value)}
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4a3728] mb-1">Capacity</label>
                      <input
                        type="number" inputMode="numeric" min="5" max="100"
                        value={form.capacity}
                        onChange={(e) => setField('capacity', e.target.value)}
                        className={fieldCls}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4a3728] mb-1">Visibility</label>
                      <select
                        value={form.visibility}
                        onChange={(e) => setField('visibility', e.target.value)}
                        className={fieldCls}
                      >
                        <option value="public">Public</option>
                        <option value="private">Private</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-2 sm:p-3 bg-[#f6ede8] rounded-lg">
                    <div className="flex items-center gap-2">
                      <Camera className="text-[#4a3728]" size={14} />
                      <div className="text-xs sm:text-sm font-semibold text-[#4a3728]">Camera Required</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setField('cameraRequired', !form.cameraRequired)}
                      className={`w-10 h-5 sm:w-11 sm:h-6 rounded-full transition-all ${form.cameraRequired ? 'bg-[#8b7355]' : 'bg-gray-300'}`}
                    >
                      <div className={`w-3.5 h-3.5 sm:w-4 sm:h-4 bg-white rounded-full transition-all ${form.cameraRequired ? 'translate-x-5 sm:translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>

                  {/* Attendance Required toggle */}
                  <div className="flex items-center justify-between p-2 sm:p-3 bg-[#f6ede8] rounded-lg">
                    <div className="flex items-center gap-2">
                      <Award className="text-[#4a3728]" size={14} />
                      <div className="text-xs sm:text-sm font-semibold text-[#4a3728]">Attendance Required</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setField('attendanceRequired', !form.attendanceRequired)}
                      className={`w-10 h-5 sm:w-11 sm:h-6 rounded-full transition-all ${form.attendanceRequired ? 'bg-[#8b7355]' : 'bg-gray-300'}`}
                    >
                      <div className={`w-3.5 h-3.5 sm:w-4 sm:h-4 bg-white rounded-full transition-all ${form.attendanceRequired ? 'translate-x-5 sm:translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>

                  {/* Min Attendance % */}
                  {form.attendanceRequired && (
                    <div>
                      <label className="block text-xs font-semibold text-[#4a3728] mb-1">Min Attendance %</label>
                      <input
                        type="number" inputMode="numeric" min="50" max="100"
                        placeholder="75"
                        value={form.minAttendancePercent}
                        onChange={(e) => setField('minAttendancePercent', e.target.value)}
                        className={fieldCls}
                      />
                    </div>
                  )}

                  {/* Save bar: Save is clickable as soon as any one field changes */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-[#6b5847]">
                      {isDirty ? `${changedKeys.length} unsaved ${changedKeys.length === 1 ? 'change' : 'changes'}` : 'No unsaved changes'}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleDiscard}
                        disabled={!isDirty}
                        className="px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold text-[#6b5847] hover:bg-[#f6ede8] disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Discard
                      </button>
                      <button
                        type="button"
                        onClick={handleSave}
                        className="px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[#4a3728] hover:bg-[#3a2a1e] text-white flex items-center gap-1.5"
                      >
                        <CheckCircle size={14} /> Save changes
                      </button>
                    </div>
                  </div>
                  {formError && <p className="text-xs font-medium text-red-600">{formError}</p>}

                  {/* Private group: approval + invite link */}
                  {form.visibility == GroupVisibility.PRIVATE ?
                    <div className="pt-3 border-t border-[#e0d8cf]">
                      <label className="block text-xs font-semibold text-[#4a3728] mb-1.5 uppercase tracking-wide">
                        Invite Link
                      </label>
                      <p className="text-xs text-[#6b5847] mb-2">
                        People who ask to join need your approval (see Join Requests below).
                        Anyone with an invite link joins instantly, so share it only with people you trust.
                      </p>
                      <button
                        onClick={handleCopyInviteLink}
                        className="px-3 py-2 bg-[#8b7355] text-white rounded-lg text-xs font-semibold hover:bg-[#6b5847] transition-all"
                      >
                        Copy invite link (valid 7 days)
                      </button>
                    </div> : ""}

                  {/* Join Requests */}
                  <div className="pt-3">
                    <label className="block text-xs font-semibold text-[#4a3728] mb-1.5 uppercase tracking-wide">
                      Join Requests
                      {pendingRequests.length > 0 && (
                        <span className="ml-2 px-1.5 py-0.5 bg-[#8b7355] text-white rounded-full text-[10px]">
                          {pendingRequests.length}
                        </span>
                      )}
                    </label>
                    <div className="relative">
                      <button
                        onClick={() => {
                          setShowRequestsDropdown(!showRequestsDropdown);
                          if (!showRequestsDropdown) {
                            dispatch(getGroupPendingRequestsThunk({
                              groupId: (group as any).groupId
                            }));
                          }
                        }}
                        className="w-full px-3 py-2 border-2 border-[#e0d8cf] rounded-lg text-xs text-[#6b5847] bg-white flex items-center justify-between hover:border-[#8b7355] transition-all"
                      >
                        <span>
                          {pendingRequestsLoading
                            ? 'Loading...'
                            : `${pendingRequests.length} pending request${pendingRequests.length !== 1 ? 's' : ''}`
                          }
                        </span>
                        <ChevronDown
                          size={14}
                          className={`transition-transform ${showRequestsDropdown ? 'rotate-180' : ''}`}
                        />
                      </button>

                      {showRequestsDropdown && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-white border-2 border-[#e0d8cf] rounded-lg shadow-lg z-20 max-h-60 overflow-y-auto">
                          {pendingRequestsLoading ? (
                            <div className="p-3 text-xs text-[#6b5847] text-center">
                              Loading requests...
                            </div>
                          ) : pendingRequests.length === 0 ? (
                            <div className="p-3 text-xs text-[#6b5847] text-center italic">
                              No pending join requests
                            </div>
                          ) : (
                            pendingRequests.map((request) => {
                              const userInfo = getUserInfo(request.userId);
                              return (
                                <div
                                  key={request.joinRequestId}
                                  className="px-3 py-2.5 hover:bg-[#f6ede8] border-b border-[#e0d8cf] last:border-0"
                                >
                                  <div className="flex items-center gap-2">
                                    {userInfo.avatar ? (
                                      <img
                                        src={userInfo.avatar}
                                        alt={userInfo.name}
                                        className="w-7 h-7 rounded-full object-cover flex-shrink-0"
                                      />
                                    ) : (
                                      <div className="w-7 h-7 rounded-full bg-[#e0d8cf] flex items-center justify-center text-[10px] font-bold text-[#4a3728] flex-shrink-0">
                                        {userInfo.name?.slice(0, 2).toUpperCase() ?? 'U'}
                                      </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                      <div className="text-xs font-semibold text-[#4a3728] truncate">
                                        {userInfo.name ?? 'Unknown User'}
                                      </div>
                                      {request.message && (
                                        <div className="text-[10px] text-[#6b5847] truncate italic">
                                          "{request.message}"
                                        </div>
                                      )}
                                      <div className="text-[10px] text-[#a89080]">
                                        {new Date(request.createdAt).toLocaleDateString()}
                                      </div>
                                    </div>
                                    <div className="flex gap-1 flex-shrink-0">
                                      <button
                                        onClick={() => handleRespondRequest(request.joinRequestId, 'approve')}
                                        disabled={respondLoading}
                                        className="w-7 h-7 flex items-center justify-center bg-green-100 hover:bg-green-200 rounded-full text-green-700 disabled:opacity-50 transition-all"
                                        title="Approve"
                                      >
                                        <Check size={12} />
                                      </button>
                                      <button
                                        onClick={() => handleRespondRequest(request.joinRequestId, 'reject')}
                                        disabled={respondLoading}
                                        className="w-7 h-7 flex items-center justify-center bg-red-100 hover:bg-red-200 rounded-full text-red-600 disabled:opacity-50 transition-all"
                                        title="Reject"
                                      >
                                        <X size={12} />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#e0d8cf]">
                    <button
                      onClick={handleDelete}
                      className="w-full px-4 py-2 sm:py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-all flex items-center justify-center gap-2 text-xs sm:text-sm"
                    >
                      <Trash2 size={14} className="sm:w-4 sm:h-4" /> Delete Group
                    </button>
                  </div>
                </div>
              )}

            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};


// ─── Shared pieces (same look as the Groups page cards) ───────────────────────
const StatTile: React.FC<{ Icon: React.ElementType; v: React.ReactNode; l: string; small?: boolean }> = ({ Icon, v, l, small }) => (
  <div className="flex items-center gap-2 rounded-xl border border-[#efe7dc] bg-[#faf6f0]/90 px-2.5 py-2.5">
    <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-[#8b7355]/10 text-[#6b5847]">
      <Icon className="h-3.5 w-3.5" />
    </span>
    <div className="min-w-0">
      <p
        className={
          small
            ? 'truncate text-xs font-semibold leading-none text-[#745f4e]'
            : 'text-sm font-bold leading-none text-[#3a2a1e] tabular-nums'
        }
      >
        {v}
      </p>
      <p className="mt-0.5 truncate text-[11px] font-medium text-[#745f4e]">{l}</p>
    </div>
  </div>
);

const IconBadge: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div title={title} className="rounded-lg border border-[#e6ddd3] bg-white p-1 text-[#6b5847]">
    {children}
  </div>
);

const CapacityBar: React.FC<{ joined: number; capacity: number }> = ({ joined, capacity }) => {
  const spotsLeft = capacity - joined;
  const isFull = spotsLeft <= 0;
  const isFilling = capacity > 0 && joined / capacity > 0.7;
  const spotsColor = isFull ? 'text-red-700' : spotsLeft <= 5 ? 'text-orange-700' : 'text-emerald-800';
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="font-medium text-[#6b5847] tabular-nums">
          {joined}/{capacity} joined
        </span>
        <span className={`font-semibold tabular-nums ${spotsColor}`}>
          {isFull ? 'Full' : `${spotsLeft} spots left`}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ede4d9]">
        <div
          className={`h-full rounded-full transition-all duration-300 ${isFilling ? 'bg-[#8b6f47]' : 'bg-[#6b5847]'}`}
          style={{ width: `${capacity > 0 ? Math.min((joined / capacity) * 100, 100) : 0}%` }}
        />
      </div>
    </div>
  );
};

// ─── GroupCard ────────────────────────────────────────────────
interface GroupCardProps {
  userId: string;
  group: Group;
  timerStats: any;
  groupStudyTime?: number;
  attendancePercent?: number;
  onEditClick: (group: Group) => void;   // three-dot menu → Edit
  onDeleteClick: (group: Group) => void; // three-dot menu → Delete
  onSelect: (group: Group) => void;      // card click → details popup
  onOpenClick: (group: Group) => void;   // Open button → confirmation popup
}

const GroupCard: React.FC<GroupCardProps> = memo(function GroupCard({ userId, group: groupProp, onEditClick, onDeleteClick, onSelect, onOpenClick }) {
  const group: any = groupProp;
  const [menuOpen, setMenuOpen] = useState(false);
  const [headerImgFailed, setHeaderImgFailed] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isLeader = isGroupLeader(group, userId);

  // Same lookups the Groups page card uses
  const { getUserInfo } = useGroupData() as any;
  const previewMembers = useMemberProfiles(group.memberPreview ?? [], getUserInfo);

  // close the menu on outside click / Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  // Leader name + photo (awaited lookup, same as the Groups card)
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
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group.leaderId]);

  let fallback: any = null;
  try { fallback = group.leaderId ? resolveProfile(group.leaderId, getUserInfo) : null; } catch { fallback = null; }
  const adminName: string = leaderInfo?.name || fallback?.name || '';
  const adminAvatar: string | undefined =
    leaderInfo?.avatar || fallback?.avatar || fallback?.profilePicture || fallback?.image || undefined;

  useEffect(() => { setHeaderImgFailed(false); }, [adminAvatar]);

  const subtitle = isLeader
    ? 'Led by you'
    : adminName ? `Led by ${adminName}` : group.category || 'Study group';

  const memberCount: number = group.currentMemberCount ?? group.members ?? 0;
  const capacity: number = group.capacity ?? 0;
  const cameraOn = group.cameraRequired ?? group.cameraOn;
  const hasDescription = !!group.description?.trim();

  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`View details of ${group.title}`}
      onClick={() => onSelect(group)}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onSelect(group);
        }
      }}
      className="group flex h-full w-full cursor-pointer flex-col rounded-2xl border border-[#e6ddd3] bg-white shadow-[0_2px_10px_-4px_rgba(74,55,40,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cbb8a4] hover:shadow-[0_10px_24px_-8px_rgba(74,55,40,0.14)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8b6f47]"
    >
      {/* Compact header */}
      <div className="rounded-t-2xl border-b border-[#efe7dc] bg-[#faf6f0]/80 px-3 py-2.5">
        <div className="flex items-center gap-2.5">
          {adminAvatar && !headerImgFailed ? (
            <img
              src={adminAvatar}
              alt={adminName || group.title}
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
              <h3 className="truncate text-[15px] font-bold tracking-tight text-[#3a2a1e]">{group.title}</h3>
              <div className="flex shrink-0 items-center gap-1">
                <IconBadge title={group.visibility === 'public' ? 'Public group' : 'Private group'}>
                  {group.visibility === 'public' ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                </IconBadge>
                <IconBadge title={cameraOn ? 'Camera required' : 'Camera optional'}>
                  {cameraOn ? <Camera className="h-3 w-3" /> : <CameraOff className="h-3 w-3" />}
                </IconBadge>

                {/* Three-dot menu (creator only) */}
                {isLeader && (
                  <div ref={menuRef} className="relative">
                    <button
                      type="button"
                      aria-label="Group options"
                      aria-haspopup="menu"
                      aria-expanded={menuOpen}
                      onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v); }}
                      className="flex h-[26px] w-[26px] items-center justify-center rounded-lg text-[#6b5847] transition-colors hover:bg-[#e4d9cd] hover:text-[#3a2a1e]"
                    >
                      <MoreVertical size={15} />
                    </button>
                    {menuOpen && (
                      <div
                        role="menu"
                        onClick={(e) => e.stopPropagation()}
                        className="absolute right-0 top-8 z-20 w-36 overflow-hidden rounded-xl border border-[#e6ddd3] bg-white py-1 shadow-xl"
                      >
                        <button
                          role="menuitem"
                          type="button"
                          onClick={() => { setMenuOpen(false); onEditClick(group); }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-[#4a3728] transition-colors hover:bg-[#f6ede8]"
                        >
                          <Edit size={14} /> Edit
                        </button>
                        <button
                          role="menuitem"
                          type="button"
                          onClick={() => { setMenuOpen(false); onDeleteClick(group); }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                )}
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
              memberCount={memberCount}
              avatarSize={24}
              canViewAll={true}
              cacheKey={group.groupId}
              fetchMembers={() => StudyGroupService.getGroupMembers(group.groupId)}
              resolveProfile={(id: string) => resolveProfile(id, getUserInfo)}
            />
          </div>
        </div>

        {/* Compact stats */}
        <div className="grid grid-cols-2 gap-2">
          <StatTile Icon={Clock} v={`${group.goalHours}h`} l="Goal" />
          {group.attendanceRequired ? (
            <StatTile
              Icon={TrendingUp}
              v={`${group.minAttendancePercent ?? group.attendanceAvg ?? 0}%`}
              l="Attendance"
            />
          ) : (
            <StatTile Icon={TrendingUp} v="Optional" l="Attendance" small />
          )}
        </div>

        {/* Capacity bar */}
        <CapacityBar joined={memberCount} capacity={capacity} />

        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onOpenClick(group); }}
          className="mt-auto w-full rounded-xl border border-[#4a3728]/30 bg-[#faf6f0] py-2 text-[13px] font-semibold text-[#4a3728] transition-all duration-150 hover:border-[#4a3728] hover:bg-[#4a3728] hover:text-white"
        >
          Open Group
        </button>
      </div>
    </article>
  );
});

// ─── RequestedGroupCard (pending join requests) ───────────────
const RequestedGroupCard: React.FC<{
  request: MyRequestsResponse;
  group: any | undefined;
  cancelling: boolean;
  onCancel: (groupId: string) => void;
}> = ({ request, group, cancelling, onCancel }) => {
  const known = !!group && !group._missing;
  const memberCount: number = group?.currentMemberCount ?? group?.members ?? 0;
  const capacity: number = group?.capacity ?? 0;
  const message = request.message?.trim();
  const title: string = known ? group.title : 'Private group';
  const hasDescription = known && !!group.description?.trim();
  const cameraOn = known ? (group.cameraRequired ?? group.cameraOn) : false;

  return (
    <article className="group flex h-full w-full flex-col rounded-2xl border border-[#e6ddd3] bg-white shadow-[0_2px_10px_-4px_rgba(74,55,40,0.08)]">
      {/* Compact header */}
      <div className="rounded-t-2xl border-b border-[#efe7dc] bg-[#faf6f0]/80 px-3 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#4a3728] text-xs font-bold text-white">
            {title.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="truncate text-[15px] font-bold tracking-tight text-[#3a2a1e]">{title}</h3>
              {known && (
                <div className="flex shrink-0 gap-1">
                  <IconBadge title={group.visibility === 'public' ? 'Public group' : 'Private group'}>
                    {group.visibility === 'public' ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  </IconBadge>
                  <IconBadge title={cameraOn ? 'Camera required' : 'Camera optional'}>
                    {cameraOn ? <Camera className="h-3 w-3" /> : <CameraOff className="h-3 w-3" />}
                  </IconBadge>
                </div>
              )}
            </div>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-[#6b5847]">
              <Award className="h-3 w-3 flex-shrink-0 text-[#8b7355]" />
              <span className="truncate">{known ? group.category || 'Study group' : 'Details not available yet'}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-2.5 px-3 pb-3 pt-2.5">
        <p
          className={`line-clamp-2 min-h-[1rem] text-xs leading-snug ${
            hasDescription ? 'text-[#6b5847]' : 'italic text-[#a8998a]'
          }`}
        >
          {hasDescription ? group.description : known ? 'No description yet' : 'Group details are not available yet.'}
        </p>

        <div>
          <span
            title="Waiting for the group leader"
            className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700"
          >
            <Clock className="h-3 w-3" /> Pending approval
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <StatTile Icon={Clock} v={known && group.goalHours ? `${group.goalHours}h` : '—'} l="Goal" />
          {known && group.attendanceRequired ? (
            <StatTile Icon={TrendingUp} v={`${group.minAttendancePercent ?? group.attendanceAvg ?? 0}%`} l="Attendance" />
          ) : (
            <StatTile Icon={TrendingUp} v={known ? 'Optional' : '—'} l="Attendance" small />
          )}
        </div>

        {known && capacity > 0 && <CapacityBar joined={memberCount} capacity={capacity} />}

        {message && (
          <p className="line-clamp-2 text-xs italic text-[#6b5847]">&ldquo;{message}&rdquo;</p>
        )}

        <div className="mt-auto flex items-center gap-1 pt-1 text-[11px] text-[#745f4e]">
          <Send className="h-3 w-3 flex-shrink-0" />
          <span className="truncate">Requested {new Date(request.createdAt).toLocaleDateString()}</span>
        </div>

        <button
          type="button"
          onClick={() => onCancel(request.groupId)}
          disabled={cancelling}
          className="w-full rounded-xl border border-amber-200 bg-amber-50 py-2 text-[13px] font-semibold text-amber-700 transition-all duration-150 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
        >
          {cancelling ? 'Cancelling…' : 'Cancel request'}
        </button>
      </div>
    </article>
  );
};

// ─── Main Page ─────────────────────────────────────────────────
export default function MyGroups() {
  const router = useRouter();
  const { user } = useAuth();

  const attendancePercentage = useAppSelector(selectAttendancePercentage);
  const attendanceStatus = useAppSelector(selectAttendanceStatus);

  const dispatch = useAppDispatch();
  const myGroups = useAppSelector(selectMyGroups);
  const myGroupsLoading = useAppSelector(selectMyGroupsLoading);
  const timerStats = useAppSelector(selectTimerStats);
  const {
    fetchGroupMembers,
    getUserInfoSync,
    groupMembers: detailsMembers,
    isLoadingGroupMembers: detailsMembersLoading,
    fetchMyJoinRequests,
    myJoinRequests,
    removeJoinRequestFromCache,
  } = useGroupData();
  const groups = myGroups as any[];
  const [activeTab, setActiveTab] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [settingsGroup, setSettingsGroup] = useState<Group | null>(null);
  const [detailsGroup, setDetailsGroup] = useState<any | null>(null); // details popup
  const [confirmGroup, setConfirmGroup] = useState<any | null>(null); // "Open this group?" popup
  const [showMembers, setShowMembers] = useState<boolean>(false);     // members list inside details popup
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null); // "Delete this group?" popup
  const [deleting, setDeleting] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [leaveTarget, setLeaveTarget] = useState<any | null>(null);   // "Leave this group?" popup
  const [leaving, setLeaving] = useState<boolean>(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);

  // ── Requested tab: pending join requests ──
  const [requestGroupDetails, setRequestGroupDetails] = useState<Record<string, any>>({});
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<string | null>(null); // groupId waiting for cancel confirmation
  const [cancelError, setCancelError] = useState<string | null>(null);

  // Pending requests whose group isn't in "my groups" yet (approved ones drop out here)
  const myGroupIds = useMemo(() => new Set(groups.map((g) => g.groupId)), [groups]);
  const pendingRequests = useMemo(
    () => (myJoinRequests ?? []).filter((r) => r.status === 'pending' && !myGroupIds.has(r.groupId)),
    [myJoinRequests, myGroupIds]
  );

  const refreshRequests = useCallback(() => {
    fetchMyJoinRequests(true);
    dispatch(fetchMyGroupsThunk({ force: true }));
  }, [dispatch, fetchMyJoinRequests]);

  // Load on mount
  useEffect(() => { fetchMyJoinRequests(true); }, [fetchMyJoinRequests]);

  // Refresh when the user comes back to the browser tab
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') refreshRequests(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refreshRequests]);

  // While the Requested tab is open, check for approvals every 30s
  useEffect(() => {
    if (activeTab !== 'requested') return;
    refreshRequests();
    const id = setInterval(refreshRequests, 30_000);
    return () => clearInterval(id);
  }, [activeTab, refreshRequests]);

  // Fetch group details for pending requests (private groups: getGroupById is 403, so fall back to search)
  useEffect(() => {
    const missing = pendingRequests.filter((r) => !requestGroupDetails[r.groupId]);
    if (missing.length === 0) return;
    let cancelled = false;
    let pool: Promise<any[]> | null = null;
    const loadPool = () =>
      (pool ??= StudyGroupService.searchGroups({ limit: 50 }).then((r) => r.groups ?? []).catch(() => []));

    (async () => {
      const found: Record<string, any> = {};
      await Promise.all(
        missing.map(async (r) => {
          try {
            found[r.groupId] = await StudyGroupService.getGroupById(r.groupId);
          } catch {
            const hit = (await loadPool()).find((g: any) => g.groupId === r.groupId);
            found[r.groupId] = hit ?? { groupId: r.groupId, _missing: true };
          }
        })
      );
      if (!cancelled) setRequestGroupDetails((prev) => ({ ...prev, ...found }));
    })();
    return () => { cancelled = true; };
  }, [pendingRequests, requestGroupDetails]);

  const requestedCards = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return pendingRequests.filter((r) => {
      const g = requestGroupDetails[r.groupId];
      return !q || (g?.title ?? '').toLowerCase().includes(q) || (g?.description ?? '').toLowerCase().includes(q);
    });
  }, [pendingRequests, requestGroupDetails, searchQuery]);

  // "Cancel request" clicked on a card → open the confirmation popup
  const handleCancelRequest = (groupId: string): void => {
    setCancelError(null);
    setCancelTarget(groupId);
  };

  // Confirmed → withdraw the request
  const handleConfirmCancelRequest = async (): Promise<void> => {
    if (!cancelTarget) return;
    setCancellingId(cancelTarget);
    setCancelError(null);
    try {
      await StudyGroupService.cancelJoinRequest(cancelTarget);
      removeJoinRequestFromCache(cancelTarget);
      setCancelTarget(null);
    } catch (err: any) {
      setCancelError(err?.message || 'Failed to cancel request');
    } finally {
      setCancellingId(null);
    }
  };

  const handleLeaveGroup = (groupId: string): void => {
    dispatch(leaveGroupThunk(groupId))
      .unwrap()
      .then(() => dispatch(fetchMyGroupsThunk({ force: true }))) // list refresh karo
      .catch((err) => alert(err));
  };

  const handleDeleteGroup = (groupId: string): void => {
    dispatch(deleteGroupThunk(groupId))
      .unwrap()
      .then(() => dispatch(fetchMyGroupsThunk({ force: true })))
      .catch((err) => alert(err));
  };

  // Delete from the three-dot menu: confirm popup, then delete + refresh
  const handleConfirmDelete = async (): Promise<void> => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await dispatch(deleteGroupThunk(deleteTarget.groupId)).unwrap();
      setDeleteTarget(null);
      if (detailsGroup?.groupId === deleteTarget.groupId) setDetailsGroup(null);
      dispatch(fetchMyGroupsThunk({ force: true }));
    } catch (err: any) {
      setDeleteError(typeof err === 'string' ? err : err?.message || 'Failed to delete group');
    } finally {
      setDeleting(false);
    }
  };

  // Leave from the details popup: confirm popup, then leave + refresh
  const handleConfirmLeave = async (): Promise<void> => {
    if (!leaveTarget) return;
    setLeaving(true);
    setLeaveError(null);
    try {
      await dispatch(leaveGroupThunk(leaveTarget.groupId)).unwrap();
      setLeaveTarget(null);
      setDetailsGroup(null);
      dispatch(fetchMyGroupsThunk({ force: true })); // refresh the list
    } catch (err: any) {
      setLeaveError(typeof err === 'string' ? err : err?.message || 'Failed to leave group');
    } finally {
      setLeaving(false);
    }
  };

  const handleUpdateGroup = (groupId: string, updatedData: Partial<Group>): void => {
    dispatch(updateGroupThunk({ groupId, updates: updatedData as any }))
      .unwrap()
      .then(() => dispatch(fetchMyGroupsThunk({ force: true })))
      .catch((err) => alert(err));
  };

  const handleOpenGroup = useCallback((groupId: string): void => {
    router.push(`/study/my-groups/${groupId}`);
  }, [router]);

  // Step 1: Open clicked → ask for confirmation first
  const handleRequestOpen = useCallback((group: any): void => {
    setConfirmGroup(group);
  }, []);

  // Step 2: confirmed → actually open the group
  const handleConfirmOpen = (): void => {
    const group = confirmGroup;
    if (!group) return;
    setConfirmGroup(null);
    setDetailsGroup(null);
    handleOpenGroup(group.groupId);
  };

  // Open straight from the details popup (no confirmation)
  const handleOpenFromDetails = (group: any): void => {
    setDetailsGroup(null);
    setConfirmGroup(null);
    handleOpenGroup(group.groupId);
  };

  // Three-dot menu → Edit opens the management modal on the Settings tab
  const handleEditClick = useCallback((group: Group): void => {
    setSettingsGroup(group);
  }, []);

  // Three-dot menu → Delete opens the confirm popup
  const handleDeleteClick = useCallback((group: Group): void => {
    setDeleteError(null);
    setDeleteTarget(group);
  }, []);

  // ESC closes the top-most popup first
  useEffect(() => {
    if (!detailsGroup && !confirmGroup && !deleteTarget && !leaveTarget && !cancelTarget) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (cancelTarget) { if (!cancellingId) setCancelTarget(null); }
      else if (leaveTarget) { if (!leaving) setLeaveTarget(null); }
      else if (deleteTarget) { if (!deleting) setDeleteTarget(null); }
      else if (confirmGroup) setConfirmGroup(null);
      else setDetailsGroup(null);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [detailsGroup, confirmGroup, deleteTarget, deleting, leaveTarget, leaving, cancelTarget, cancellingId]);

  // Load member/user info so the admin and members' names and avatars are available
  useEffect(() => {
    setShowMembers(false); // collapse the members list for each newly opened group
    if (detailsGroup?.groupId) fetchGroupMembers(detailsGroup.groupId);
  }, [detailsGroup?.groupId]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return groups.filter(group => {
      const matchesSearch =
        !q ||
        group.title?.toLowerCase().includes(q) ||
        (group.description ?? '').toLowerCase().includes(q);
      const matchesTab = activeTab === "all" ||
        (activeTab === "created" && isGroupLeader(group, user?.userId)) ||
        (activeTab === "joined" && !isGroupLeader(group, user?.userId));
      return matchesSearch && matchesTab;
    });
  }, [groups, searchQuery, activeTab, user?.userId]);

  const stats = useMemo(() => {
    const createdGroups = groups.filter(g => isGroupLeader(g, user?.userId)).length;
    return {
      totalGroups: groups.length,
      createdGroups,
      joinedGroups: groups.length - createdGroups,
      totalStudyHours: timerStats?.totalDurationInHours ?? 0,
      avgAttendance: attendancePercentage?.overallPercentage ?? 0,
    };
  }, [groups, user?.userId, timerStats?.totalDurationInHours, attendancePercentage?.overallPercentage]);

  useEffect(() => {
    dispatch(fetchMyGroupsThunk());
    dispatch(getTimerStatsThunk());
    dispatch(fetchAttendanceStatusThunk());        
    dispatch(fetchAttendancePercentageThunk());    
  }, [dispatch]);

  // Admin info for the details popup
  const adminInfo: any = detailsGroup?.leaderId ? getUserInfoSync(detailsGroup.leaderId) : null;
  const adminIsYou = !!detailsGroup && isGroupLeader(detailsGroup, user?.userId);
  const adminName: string = adminIsYou ? 'You' : adminInfo?.name || '—';

  // Members for the details popup (leader first, then by join date)
  const sortedMembers: any[] = [...((detailsMembers as any[]) ?? [])].sort((a: any, b: any) => {
    if (a.role === 'leader' && b.role !== 'leader') return -1;
    if (b.role === 'leader' && a.role !== 'leader') return 1;
    return new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime();
  });
  const memberCount: number = sortedMembers.length || detailsGroup?.currentMemberCount || 0;

  const formatCompactMetric = (value: number): string | number =>
    Number.isInteger(value) ? value : Number(value.toFixed(1));

  const statCards = [
    { Icon: Users, v: stats.totalGroups, l: 'Total Groups', extra: '' },
    { Icon: Crown, v: stats.createdGroups, l: 'Created', extra: '' },
    { Icon: UserPlus, v: stats.joinedGroups, l: 'Joined', extra: '' },
    { Icon: Clock, v: `${formatCompactMetric(stats.totalStudyHours)}h`, l: 'Study Hours', extra: '' },
    { Icon: Award, v: `${formatCompactMetric(stats.avgAttendance)}%`, l: 'Avg Attendance', extra: 'col-span-2 sm:col-span-1' },
  ];

  const filterTabs = [
    { id: 'all', label: 'All Groups', count: stats.totalGroups, Icon: null },
    { id: 'created', label: 'Created', count: stats.createdGroups, Icon: Crown },
    { id: 'joined', label: 'Joined', count: stats.joinedGroups, Icon: UserPlus },
    { id: 'requested', label: 'Requested', count: pendingRequests.length, Icon: Send },
  ] as const;

  return (
    <div className="min-h-full w-full bg-gradient-to-b from-[#f7f3ee] via-[#f5efe8] to-[#efe7dd]/60 pt-8 sm:pt-9 lg:pt-10 pb-20 lg:pb-10">
      <div className={STUDY_PAGE_WRAP}>
        {/* Page Header */}
        <header className="mb-4 sm:mb-6 flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="flex min-w-0 flex-col items-start gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#8b7355]/20 bg-white/90 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#6b5847] shadow-sm backdrop-blur-sm">
              <Layers size={12} className="text-[#8b7355]" />
              <span>Study Workspace</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.025em] text-[#3a2a1e] leading-tight">
              My Study Groups
            </h1>
            <p className="max-w-xl text-xs sm:text-sm leading-relaxed text-[#6b5847]">
              Manage your study rooms, track attendance, and monitor daily study progress.
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push('/study/groups')}
            className="hidden sm:inline-flex h-9 sm:h-10 shrink-0 items-center justify-center gap-1.5 self-start sm:self-center rounded-xl border border-[#dfd5ca] bg-white px-3.5 sm:px-4 text-xs sm:text-sm font-semibold text-[#4a3728] shadow-sm transition-all duration-200 hover:border-[#8b7355] hover:bg-[#faf5ef] active:scale-[0.98]"
          >
            <Compass size={15} className="text-[#8b7355]" />
            <span>Explore Groups</span>
          </button>
        </header>

        {/* Statistics Cards */}
        {/* Mobile: Study hours + Avg attendance + Explore in one line */}
        <section aria-label="Study summary" className="mb-4 flex items-stretch gap-2 sm:hidden">
          {[
            { Icon: Clock, v: `${formatCompactMetric(stats.totalStudyHours)}h`, l: 'Study Hours' },
            { Icon: Award, v: `${formatCompactMetric(stats.avgAttendance)}%`, l: 'Avg Attendance' },
          ].map(({ Icon, v, l }) => (
            <div
              key={l}
              className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl border border-[#e6ddd3] bg-gradient-to-br from-white via-[#fdfaf7] to-[#f6ede5] px-2.5 py-2 shadow-[0_2px_10px_-4px_rgba(74,55,40,0.06)]"
            >
              <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#8b7355] to-[#6b5847] text-white shadow-sm">
                <Icon size={14} />
              </div>
              <div className="min-w-0">
                <div className="text-base font-extrabold leading-none tabular-nums text-[#3a2a1e]">{v}</div>
                <div className="mt-1 truncate text-[11px] font-semibold leading-none text-[#6b5847]">{l}</div>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => router.push('/study/groups')}
            aria-label="Explore Groups"
            title="Explore Groups"
            className="flex w-11 flex-shrink-0 items-center justify-center rounded-2xl border border-[#dfd5ca] bg-white text-[#8b7355] shadow-sm transition-all active:scale-[0.97]"
          >
            <Compass size={18} />
          </button>
        </section>

        {/* Desktop / tablet: full stats grid */}
        <section
          aria-label="Study group statistics"
          className="mb-5 sm:mb-6 hidden sm:grid sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5"
        >
          {statCards.map(({ Icon, v, l, extra }) => (
            <div
              key={l}
              className={`flex h-full flex-col justify-between rounded-2xl border border-[#e6ddd3] bg-gradient-to-br from-white via-[#fdfaf7] to-[#f6ede5] p-3.5 sm:p-4 shadow-[0_2px_10px_-4px_rgba(74,55,40,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8b7355]/60 hover:shadow-[0_10px_24px_-10px_rgba(74,55,40,0.16)] ${extra}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[11px] sm:text-xs font-semibold text-[#6b5847]">
                  {l}
                </span>
                <div className="flex h-7 w-7 sm:h-8 sm:w-8 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8b7355] to-[#6b5847] text-white shadow-sm">
                  <Icon size={14} className="sm:h-[15px] sm:w-[15px]" />
                </div>
              </div>
              <div className="mt-2.5 text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums text-[#3a2a1e]">
                {v}
              </div>
            </div>
          ))}
        </section>

        {/* Filters & Search */}
        <section
          aria-label="Filter and search study groups"
          className="mb-5 sm:mb-6 rounded-2xl border border-[#e6ddd3] bg-white p-2 sm:p-2.5 shadow-[0_2px_10px_-4px_rgba(74,55,40,0.06)]"
        >
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            {/* Segmented Tabs */}
            <div
              role="tablist"
              aria-label="Filter groups by membership"
              className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-[#e6ddd3]/80 bg-[#f3ebe2] p-1"
            >
              {filterTabs.map(({ id, label, count, Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(id)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold transition-all duration-150 ${
                      isActive
                        ? 'bg-[#4a3728] text-white shadow-sm'
                        : 'text-[#5c4636] hover:bg-white/65 hover:text-[#3a2a1e]'
                    }`}
                  >
                    {Icon && <Icon size={13} className={isActive ? 'text-[#e8d5c0]' : 'text-[#8b7355]'} />}
                    <span>{label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none ${
                        isActive ? 'bg-white/20 text-white' : 'bg-[#e4d9cd] text-[#5c4636]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="relative flex-1 sm:max-w-xs md:max-w-sm lg:max-w-md">
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8b7355]"
              />
              <input
                type="text"
                aria-label="Search study groups"
                placeholder="Search by group name or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 sm:h-10 w-full rounded-xl border border-[#e6ddd3] bg-[#faf7f4] pl-9 pr-9 text-xs sm:text-sm text-[#3a2a1e] placeholder:text-[#9c8777] outline-none transition-all focus:border-[#8b7355] focus:bg-white focus:ring-2 focus:ring-[#8b7355]/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#8b7355] transition-colors hover:bg-[#efe7de] hover:text-[#3a2a1e]"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Groups Grid */}
        {activeTab === 'requested' ? (
          requestedCards.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
              {requestedCards.map((r) => (
                <RequestedGroupCard
                  key={r.joinRequestId}
                  request={r}
                  group={requestGroupDetails[r.groupId]}
                  cancelling={cancellingId === r.groupId}
                  onCancel={handleCancelRequest}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#e6ddd3] bg-white p-8 sm:p-12 text-center shadow-[0_2px_12px_-4px_rgba(74,55,40,0.06)]">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#e6ddd3] bg-gradient-to-br from-[#faf5ef] to-[#f1e6da]">
                <Send size={28} className="text-[#8b7355]" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#3a2a1e]">No pending requests</h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs sm:text-sm text-[#6b5847]">
                Groups you have asked to join will show up here until the leader approves them.
              </p>
            </div>
          )
        ) : myGroupsLoading && groups.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 animate-pulse" aria-label="Loading your groups">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-[#e6ddd3] bg-white">
                <div className="border-b border-[#efe7de] bg-[#f8f2ec] p-4 sm:p-5 space-y-2.5">
                  <div className="h-5 w-1/2 rounded-md bg-[#e4d9cd]" />
                  <div className="h-3.5 w-3/4 rounded-md bg-[#ece3da]" />
                  <div className="flex gap-1.5 pt-1">
                    <div className="h-5 w-16 rounded-md bg-white/80" />
                    <div className="h-5 w-16 rounded-md bg-white/80" />
                    <div className="h-5 w-20 rounded-md bg-white/80" />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2 border-b border-[#efe7de] p-4 sm:p-5">
                  {[0, 1, 2, 3].map((j) => (
                    <div key={j} className="h-12 rounded-xl bg-[#faf7f4]" />
                  ))}
                </div>
                <div className="space-y-3 p-4 sm:p-5">
                  <div className="h-3 w-full rounded-full bg-[#efe7de]" />
                  <div className="h-3 w-full rounded-full bg-[#efe7de]" />
                </div>
                <div className="flex items-center justify-between border-t border-[#efe7de] bg-[#fdfaf7] px-5 py-3">
                  <div className="h-3 w-24 rounded bg-[#e8dfd5]" />
                  <div className="h-7 w-24 rounded-xl bg-[#e4d9cd]" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredGroups.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
            {filteredGroups.map((group) => (
              <GroupCard
                key={group.groupId}
                group={group}
                timerStats={timerStats}
                attendancePercent={attendancePercentage?.overallPercentage}
                onEditClick={handleEditClick}
                onDeleteClick={handleDeleteClick}
                onSelect={setDetailsGroup}
                onOpenClick={handleRequestOpen}
                userId={user?.userId ?? ''}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#e6ddd3] bg-white p-8 sm:p-12 text-center shadow-[0_2px_12px_-4px_rgba(74,55,40,0.06)]">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#e6ddd3] bg-gradient-to-br from-[#faf5ef] to-[#f1e6da]">
              <Users size={28} className="text-[#8b7355]" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-[#3a2a1e]">No groups found</h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs sm:text-sm text-[#6b5847]">
              {searchQuery
                ? 'No study groups matched your search. Try a different keyword or clear the filter.'
                : activeTab === 'created'
                  ? "You haven't created any study groups yet."
                  : "You haven't joined any study groups yet."}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd5ca] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#4a3728] transition-all hover:border-[#8b7355] hover:bg-[#faf5ef]"
                >
                  Clear Search
                </button>
              )}
              <button
                type="button"
                onClick={() => router.push('/study/groups')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#6b5847] to-[#4a3728] px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition-all hover:from-[#5c4a3b] hover:to-[#3a2a1e] hover:shadow"
              >
                <Compass size={15} />
                Browse Groups
              </button>
            </div>
          </div>
        )}

        {user?.userId && settingsGroup && (
          <SettingsModal
            userId={user.userId}
            isOpen={true}
            initialTab="settings"
            onClose={() => setSettingsGroup(null)}
            group={settingsGroup}
            onUpdate={handleUpdateGroup}
            onDelete={handleDeleteGroup}
            onLeave={handleLeaveGroup}
          />
        )}

        {/* Group details popup */}
        {detailsGroup && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
            onClick={() => setDetailsGroup(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Group details"
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#e0d8cf] bg-white p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-lg font-bold text-[#4a3728] break-words">{detailsGroup.title}</h3>
                  {isGroupLeader(detailsGroup, user?.userId) && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#8b7355] px-2 py-0.5 text-[10px] font-bold text-white">
                      <Crown size={10} /> Creator
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setDetailsGroup(null)}
                  aria-label="Close details"
                  className="p-1 text-gray-400 hover:text-gray-600"
                >
                  <X size={20} />
                </button>
              </div>

              {detailsGroup.description && (
                <p className="mt-3 text-sm text-[#6b5847]">{detailsGroup.description}</p>
              )}

              {/* Admin profile */}
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#e0d8cf] bg-white p-3">
                {adminInfo?.avatar ? (
                  <img
                    src={adminInfo.avatar}
                    alt={adminName}
                    className="h-10 w-10 flex-shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-full bg-[#8b7355] text-xs font-bold text-white">
                    {adminName === '—' ? 'A' : adminName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8b7355]">Admin</p>
                  <p className="truncate text-sm font-bold text-[#4a3728]">{adminName}</p>
                </div>
                <Crown size={14} className="ml-auto flex-shrink-0 text-[#8b7355]" />
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#f6ede8] p-3 text-xs text-[#4a3728]">
                {[
                  ['Category', detailsGroup.category || '—'],
                  ['Visibility', detailsGroup.visibility || '—'],
                  ['Members', `${detailsGroup.currentMemberCount ?? detailsGroup.members ?? 0}/${detailsGroup.capacity ?? '—'}`],
                  ['Daily Goal', detailsGroup.goalHours ? `${detailsGroup.goalHours}h` : '—'],
                  ['Camera', detailsGroup.cameraRequired ? 'Required' : 'Optional'],
                  ['Attendance', detailsGroup.attendanceRequired
                    ? `Required${detailsGroup.minAttendancePercent ? ` (≥${detailsGroup.minAttendancePercent}%)` : ''}`
                    : 'Not required'],
                  ['Streak', detailsGroup.streak ?? '—'],
                  ['Rank', detailsGroup.rank ? `#${detailsGroup.rank}` : '—'],
                ].map(([label, value]) => (
                  <div key={label as string}>
                    <dt className="text-[#6b5847]">{label}</dt>
                    <dd className="font-semibold capitalize">{value}</dd>
                  </div>
                ))}
              </dl>

              {/* View members */}
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setShowMembers((s) => !s)}
                  aria-expanded={showMembers}
                  className="flex w-full items-center justify-between rounded-xl border border-[#e0d8cf] bg-white px-3 py-2.5 text-sm font-semibold text-[#4a3728] transition hover:border-[#8b7355] hover:bg-[#f6ede8]"
                >
                  <span className="flex items-center gap-2">
                    <Users size={14} className="text-[#8b7355]" />
                    {showMembers ? 'Hide members' : 'View members'} ({memberCount})
                  </span>
                  <ChevronDown
                    size={14}
                    className={`text-[#8b7355] transition-transform ${showMembers ? 'rotate-180' : ''}`}
                  />
                </button>

                {showMembers && (
                  <div className="mt-2 max-h-56 space-y-2 overflow-y-auto pr-1">
                    {detailsMembersLoading ? (
                      <div className="py-4 text-center text-xs text-[#6b5847]">Loading members...</div>
                    ) : sortedMembers.length === 0 ? (
                      <div className="py-4 text-center text-xs text-[#6b5847]">No members found</div>
                    ) : (
                      sortedMembers.map((member: any) => {
                        const info: any = getUserInfoSync(member.userId);
                        const isMe = member.userId === user?.userId;
                        const name: string = isMe ? 'You' : info?.name || 'Member';
                        return (
                          <div
                            key={member.userId}
                            className="flex items-center gap-3 rounded-lg border border-[#e0d8cf] bg-[#fdf9f6] p-2.5"
                          >
                            {info?.avatar ? (
                              <img
                                src={info.avatar}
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
              </div>

              {/* Actions: Leave (members only) on the left, Close / Open on the right */}
              <div className="mt-5 flex items-center justify-between gap-2">
                {!isGroupLeader(detailsGroup, user?.userId) ? (
                  <button
                    type="button"
                    onClick={() => { setLeaveError(null); setLeaveTarget(detailsGroup); }}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                  >
                    <LogOut size={15} /> Leave Group
                  </button>
                ) : <span />}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailsGroup(null)}
                    className="rounded-lg px-5 py-2 text-sm font-semibold text-[#4a3728] hover:bg-[#f6ede8]"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenFromDetails(detailsGroup)}
                    className="rounded-lg bg-[#4a3728] px-5 py-2 text-sm font-bold text-white hover:bg-[#3a2a1e]"
                  >
                    Open Group
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Open confirmation popup */}
        {confirmGroup && (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4"
            onClick={() => setConfirmGroup(null)}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label="Confirm open group"
              className="w-full max-w-sm rounded-2xl border border-[#e0d8cf] bg-white p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-base font-bold text-[#4a3728]">Open this group?</h3>
              <p className="mt-1 text-sm text-[#6b5847]">
                You&apos;re about to enter the meet for <b>{confirmGroup.title}</b>.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmGroup(null)}
                  className="rounded-lg px-4 py-2 text-sm font-semibold text-[#4a3728] hover:bg-[#f6ede8]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmOpen}
                  className="rounded-lg bg-[#4a3728] px-4 py-2 text-sm font-bold text-white hover:bg-[#3a2a1e]"
                >
                  Yes, open
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete confirmation popup (from the three-dot menu) */}
        {deleteTarget && (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4"
            onClick={() => { if (!deleting) setDeleteTarget(null); }}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label="Confirm delete group"
              className="w-full max-w-sm rounded-2xl border border-[#e0d8cf] bg-white p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-base font-bold text-red-700">Delete this group?</h3>
              <p className="mt-1 text-sm text-[#6b5847]">
                <b>{deleteTarget.title}</b> will be permanently deleted for every member,
                including its attendance and study history. This can&apos;t be undone.
              </p>
              {deleteError && <p className="mt-2 text-xs font-medium text-red-600">{deleteError}</p>}
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                  className="rounded-lg px-4 py-2 text-sm font-semibold text-[#4a3728] hover:bg-[#f6ede8] disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {deleting ? 'Deleting…' : 'Delete group'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Leave confirmation popup (from the details popup) */}
        {leaveTarget && (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4"
            onClick={() => { if (!leaving) setLeaveTarget(null); }}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label="Confirm leave group"
              className="w-full max-w-sm rounded-2xl border border-[#e0d8cf] bg-white p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-base font-bold text-red-700">Leave this group?</h3>
              <p className="mt-1 text-sm text-[#6b5847]">
                You&apos;ll leave <b>{leaveTarget.title}</b> and lose access to it.
                {leaveTarget.visibility === 'private' && ' You will need approval or an invite link to join again.'}
              </p>
              {leaveError && <p className="mt-2 text-xs font-medium text-red-600">{leaveError}</p>}
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLeaveTarget(null)}
                  disabled={leaving}
                  className="rounded-lg px-4 py-2 text-sm font-semibold text-[#4a3728] hover:bg-[#f6ede8] disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmLeave}
                  disabled={leaving}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {leaving ? 'Leaving…' : 'Leave group'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Cancel request confirmation popup (Requested tab) */}
        {cancelTarget && (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4"
            onClick={() => { if (!cancellingId) setCancelTarget(null); }}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label="Confirm cancel join request"
              className="w-full max-w-sm rounded-2xl border border-[#e0d8cf] bg-white p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-base font-bold text-[#4a3728]">Cancel join request?</h3>
              <p className="mt-1 text-sm text-[#6b5847]">
                Your request to join <b>{requestGroupDetails[cancelTarget]?.title ?? 'this group'}</b> will be withdrawn.
              </p>
              {cancelError && <p className="mt-2 text-xs font-medium text-red-600">{cancelError}</p>}
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  disabled={!!cancellingId}
                  className="rounded-lg px-4 py-2 text-sm font-semibold text-[#4a3728] hover:bg-[#f6ede8] disabled:opacity-60"
                >
                  Keep request
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancelRequest}
                  disabled={!!cancellingId}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {cancellingId ? 'Cancelling…' : 'Yes, cancel'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div >
  );
}