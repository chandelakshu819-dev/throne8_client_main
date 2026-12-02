"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Lock, CheckCircle2, AlertCircle } from "lucide-react";

import { useAppDispatch } from "@/core/store/store.hooks";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  joinGroupThunk,
  validateInviteCodeThunk,
  fetchGroupMembersThunk,
  fetchGroupByIdThunk,
} from "@/hooks/studyGroup/features/groups/group.thunks";

// Change this if your group details route is different
const groupPath = (groupId: string) => `/study/my-groups/${groupId}`;

// Member records can come back with userId as a string or a nested object
const memberUserId = (m: any): string =>
  typeof m?.userId === "string"
    ? m.userId
    : m?.userId?._id || m?.userId?.id || m?.userId?.userId || m?._id || m?.id || "";

const isUserInMembers = (payload: any, userId: string): boolean => {
  if (!payload || !userId) return false;
  const list: any[] = Array.isArray(payload)
    ? payload
    : payload?.members ?? payload?.data?.members ?? payload?.data ?? [];
  if (
    Array.isArray(list) &&
    list.some((m) => String(memberUserId(m)) === String(userId))
  ) {
    return true;
  }
  // Fallback: the response shape differs, so look for the user's id anywhere in it
  try {
    return JSON.stringify(payload).includes(`"${userId}"`);
  } catch {
    return false;
  }
};

/**
 * Invite landing page: /invite/:code
 * A valid invite lets the user join a (private) study group directly,
 * without waiting for the leader's approval.
 * If the user is already a member, they are sent straight to the group.
 */
export default function InvitePage() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const userId: string | undefined =
    (user as any)?.userId ?? (user as any)?.id ?? (user as any)?._id;

  const [status, setStatus] = useState<
    "checking" | "valid" | "joining" | "joined" | "member" | "error"
  >("checking");
  const [groupId, setGroupId] = useState<string | null>(null);
  const [error, setError] = useState<string>("");

  const redirectToGroup = (id: string) => {
    setTimeout(() => router.push(groupPath(id)), 1200);
  };

  // 1) Validate the invite  2) check whether the user is already a member
  useEffect(() => {
    if (!code) return;
    let cancelled = false;

    (async () => {
      try {
        const res: any = await dispatch(validateInviteCodeThunk(code)).unwrap();
        if (cancelled) return;
        const gid: string = res.groupId;
        setGroupId(gid);

        // Backend may already tell us
        let alreadyMember =
          res?.isMember === true ||
          res?.alreadyMember === true ||
          (!!userId && isUserInMembers(res, userId) && res?.members !== undefined);

        // Otherwise look at the group's member list
        if (!alreadyMember && userId) {
          try {
            const membersPayload = await dispatch(fetchGroupMembersThunk(gid)).unwrap();
            alreadyMember = isUserInMembers(membersPayload, userId);
          } catch {
            alreadyMember = false;
          }
        }

        // Last check: the group details (leader / members)
        if (!alreadyMember && userId) {
          try {
            const groupPayload: any = await dispatch(fetchGroupByIdThunk(gid)).unwrap();
            alreadyMember =
              String(groupPayload?.leaderId ?? "") === String(userId) ||
              isUserInMembers(groupPayload?.members, userId);
          } catch {
            alreadyMember = false;
          }
        }
        if (cancelled) return;

        if (alreadyMember) {
          setStatus("member");
        } else {
          setStatus("valid");
        }
      } catch (err: any) {
        if (cancelled) return;
        setError(typeof err === "string" ? err : err?.message || "Invalid invite link");
        setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, userId, dispatch]);

  const handleJoin = async () => {
    if (!groupId || !code) return;
    setStatus("joining");
    setError("");
    try {
      await dispatch(joinGroupThunk({ groupId, inviteCode: code })).unwrap();
      setStatus("joined");
      redirectToGroup(groupId);
    } catch (err: any) {
      const msg = typeof err === "string" ? err : err?.message || "Failed to join group";
      setError(msg);
      if (msg.toLowerCase().includes("already")) {
        // Already a member: still take them to the group
        setStatus("member");
      } else {
        setStatus("valid");
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f3ee] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-[#e0d8cf] w-full max-w-md p-8 text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-xl bg-gradient-to-br from-[#8b7355] to-[#6b5847] flex items-center justify-center">
          <Lock className="w-7 h-7 text-white" />
        </div>
        <h1 className="text-xl font-bold text-[#4a3728]">Study Group Invitation</h1>

        {status === "checking" && (
          <div className="flex items-center justify-center gap-2 text-[#8b7355]">
            <Loader2 className="w-5 h-5 animate-spin" /> Checking invite…
          </div>
        )}

        {(status === "valid" || status === "joining") && (
          <>
            <p className="text-sm text-[#6b5847]">
              You&apos;ve been invited to join a study group. Accepting this invite lets you in
              right away — no approval needed.
            </p>
            {error && <p className="text-red-500 text-xs">{error}</p>}
            <button
              onClick={handleJoin}
              disabled={status === "joining"}
              className="w-full bg-gradient-to-r from-[#8b7355] to-[#6b5847] hover:from-[#6b5847] hover:to-[#4a3728] disabled:opacity-50 text-white py-3 rounded-xl font-semibold text-sm shadow-lg transition-all"
            >
              {status === "joining" ? "Joining…" : "Join Group"}
            </button>
            {error.toLowerCase().includes("session expired") && (
              <Link href="/login" className="block text-sm text-[#8b7355] underline">
                Log in to continue
              </Link>
            )}
          </>
        )}

        {status === "joined" && (
          <div className="space-y-2">
            <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto" />
            <p className="text-[#4a3728] font-semibold">You&apos;re in! Redirecting to your group…</p>
          </div>
        )}

        {status === "member" && groupId && (
          <div className="space-y-3">
            <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto" />
            <p className="text-[#4a3728] font-semibold">
              You&apos;re already a member of this group.
            </p>
            <Link
              href={groupPath(groupId)}
              className="block w-full bg-gradient-to-r from-[#8b7355] to-[#6b5847] hover:from-[#6b5847] hover:to-[#4a3728] text-white py-3 rounded-xl font-semibold text-sm shadow-lg transition-all"
            >
              Open Group
            </Link>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-3">
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
            <p className="text-sm text-red-600">{error}</p>
            <Link href="/study" className="block text-sm text-[#8b7355] underline">
              Browse study groups
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}