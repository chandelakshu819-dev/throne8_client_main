"use client";

import React, { memo, useMemo } from "react";
import Link from "next/link";
import { Clock, ArrowRight, BookOpen, Users } from "lucide-react";
import type { TimerSessionResponse, GroupResponse } from "@/lib/api/studyGroup.service";
import {
  SectionCard,
  SectionHeader,
  SectionErrorState,
  SectionEmptyState,
  CardSkeleton,
  formatMinutesOrHours,
} from "./DashboardPrimitives";

interface RecentSessionsSectionProps {
  sessions: TimerSessionResponse[];
  myGroups: GroupResponse[];
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
}

const STATUS_BADGE: Record<string, string> = {
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  active: "bg-amber-50 text-amber-700 border-amber-200",
  paused: "bg-stone-100 text-stone-700 border-stone-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

const RecentSessionsSection = memo(function RecentSessionsSection({
  sessions,
  myGroups,
  loading,
  error,
  onRetry,
}: RecentSessionsSectionProps) {
  const groupTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of myGroups) {
      if (g?.groupId && g?.title) map.set(g.groupId, g.title);
    }
    return map;
  }, [myGroups]);

  const recentCompleted = useMemo(() => {
    const completed = sessions.filter((s) => s.status === "completed");
    const list = completed.length > 0 ? completed : sessions;
    return list.slice(0, 5);
  }, [sessions]);

  return (
    <SectionCard className="h-full flex flex-col">
      <SectionHeader
        title="Recent Study Sessions"
        subtitle="Your latest completed focus sessions"
        icon={<Clock className="h-4.5 w-4.5" />}
        action={
          <Link
            href="/study/timer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#8b6f47] hover:text-[#4a3728] transition-colors"
          >
            View All
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {error ? (
        <SectionErrorState message={error} onRetry={onRetry} />
      ) : loading && sessions.length === 0 ? (
        <CardSkeleton rows={4} />
      ) : recentCompleted.length === 0 ? (
        <SectionEmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No study sessions yet"
          description="Start a timer session to track your subjects, durations, and study progress."
          ctaLabel="Open Study Timer"
          ctaHref="/study/timer"
        />
      ) : (
        <div className="divide-y divide-[#f0e9e0]">
          {recentCompleted.map((session) => {
            const rawSession = session as any;
            const groupId = rawSession.groupId || rawSession.group?.groupId;
            const groupName =
              rawSession.groupName ||
              rawSession.group?.title ||
              (groupId ? groupTitleMap.get(String(groupId)) : undefined);

            const dateStr = session.endTime || session.startTime;
            const formattedDate = dateStr
              ? new Date(dateStr).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "—";

            const durationLabel = formatMinutesOrHours(
              session.durationInMinutes,
              session.durationInHours,
              session.duration
            );

            const statusKey = session.status || "completed";

            return (
              <div
                key={session.sessionId}
                className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-[#4a3728]">
                      {session.subject?.trim() || "General Study"}
                    </p>
                    {groupName && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#f6ede8] px-2 py-0.5 text-[10px] font-medium text-[#6b5847]">
                        <Users className="h-2.5 w-2.5" />
                        {groupName}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#8b6f47]">
                    {formattedDate}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 flex-shrink-0">
                  <span className="text-sm font-bold text-[#4a3728]">
                    {durationLabel}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                      STATUS_BADGE[statusKey] ?? STATUS_BADGE.completed
                    }`}
                  >
                    {statusKey}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
});

export default RecentSessionsSection;
