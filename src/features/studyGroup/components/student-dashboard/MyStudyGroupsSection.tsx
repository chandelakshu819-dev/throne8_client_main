"use client";

import React, { memo } from "react";
import Link from "next/link";
import { Users, ArrowRight, Target, CheckCircle2, Compass } from "lucide-react";
import type { GroupResponse } from "@/lib/api/studyGroup.service";
import {
  SectionCard,
  SectionHeader,
  SectionErrorState,
  SectionEmptyState,
  CardSkeleton,
  formatHours,
} from "./DashboardPrimitives";

interface MyStudyGroupsSectionProps {
  groups: GroupResponse[];
  attendancePercentage: number | null;
  todayStudyHours: number;
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
}

const MyStudyGroupsSection = memo(function MyStudyGroupsSection({
  groups,
  attendancePercentage,
  todayStudyHours,
  loading,
  error,
  onRetry,
}: MyStudyGroupsSectionProps) {
  return (
    <SectionCard>
      <SectionHeader
        title="My Study Groups"
        subtitle={
          groups.length > 0
            ? `Active in ${groups.length} ${groups.length === 1 ? "group" : "groups"}`
            : "Collaborate and stay accountable with peers"
        }
        icon={<Users className="h-4.5 w-4.5" />}
        action={
          <Link
            href="/study/my-groups"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#8b6f47] hover:text-[#4a3728] transition-colors"
          >
            View All
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {error ? (
        <SectionErrorState message={error} onRetry={onRetry} />
      ) : loading && groups.length === 0 ? (
        <CardSkeleton rows={3} />
      ) : groups.length === 0 ? (
        <SectionEmptyState
          icon={<Compass className="h-5 w-5" />}
          title="No study groups joined yet"
          description="Join a study group to share daily goals, track attendance, and study together."
          ctaLabel="Browse Study Groups"
          ctaHref="/study/groups"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {groups.slice(0, 6).map((group) => {
            const membersCount = group.currentMemberCount ?? 0;
            const capacity = group.capacity ?? 0;
            const dailyGoal = group.goalHours ?? 0;
            const studyProgressPct =
              dailyGoal > 0
                ? Math.min(100, Math.round((todayStudyHours / dailyGoal) * 100))
                : capacity > 0
                ? Math.min(100, Math.round((membersCount / capacity) * 100))
                : 0;

            return (
              <div
                key={group.groupId}
                className="flex flex-col justify-between rounded-xl border border-[#e0d8cf] bg-gradient-to-b from-[#fffdf9] to-[#faf6f0] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#d4a574] hover:shadow-md"
              >
                <div>
                  {/* Title & Role */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-[#4a3728]">
                        {group.title}
                      </h3>
                      <span className="mt-1 inline-block rounded-full bg-[#f6ede8] px-2 py-0.5 text-[10px] font-medium text-[#6b5847]">
                        {group.category}
                      </span>
                    </div>
                    {group.memberRole && (
                      <span className="flex-shrink-0 rounded-md bg-[#4a3728] px-2 py-0.5 text-[10px] font-semibold capitalize text-white">
                        {group.memberRole}
                      </span>
                    )}
                  </div>

                  {/* Metrics */}
                  <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-lg border border-[#e0d8cf]/70 bg-white/80 p-2.5 text-center">
                    <div>
                      <p className="text-[10px] text-[#8b6f47]">Members</p>
                      <p className="mt-0.5 text-xs font-bold text-[#4a3728]">
                        {membersCount}
                        {capacity > 0 ? `/${capacity}` : ""}
                      </p>
                    </div>
                    <div className="border-x border-[#f0e9e0]">
                      <p className="text-[10px] text-[#8b6f47]">Daily Goal</p>
                      <p className="mt-0.5 text-xs font-bold text-[#4a3728]">
                        {dailyGoal > 0 ? `${dailyGoal}h` : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#8b6f47]">Attendance</p>
                      <p className="mt-0.5 text-xs font-bold text-[#4a3728]">
                        {attendancePercentage !== null
                          ? `${Math.round(attendancePercentage)}%`
                          : group.minAttendancePercent
                          ? `≥${group.minAttendancePercent}%`
                          : "—"}
                      </p>
                    </div>
                  </div>

                  {/* Study Progress */}
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 font-medium text-[#6b5847]">
                        {dailyGoal > 0 ? (
                          <>
                            <Target className="h-3 w-3 text-[#8b6f47]" />
                            Today&apos;s Goal Progress
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3 w-3 text-[#8b6f47]" />
                            Group Capacity
                          </>
                        )}
                      </span>
                      <span className="font-semibold text-[#4a3728]">
                        {dailyGoal > 0
                          ? `${formatHours(todayStudyHours)} / ${dailyGoal}h`
                          : `${studyProgressPct}%`}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ece4da]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#8b6f47] to-[#4a3728] transition-all duration-500"
                        style={{ width: `${studyProgressPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Action */}
                <Link
                  href={`/study/my-groups/${group.groupId}`}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4a3728] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#3a2a1e]"
                >
                  Open Group
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
});

export default MyStudyGroupsSection;
