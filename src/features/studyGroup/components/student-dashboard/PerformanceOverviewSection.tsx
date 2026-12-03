"use client";

import React, { memo } from "react";
import {
  Clock,
  Hourglass,
  Flame,
  TrendingUp,
  BarChart2,
  Users,
  Target,
  Trophy,
  CheckCircle2,
} from "lucide-react";
import { formatHours, SectionErrorState } from "./DashboardPrimitives";

interface PerformanceOverviewProps {
  todayStudyHours: number | null;
  totalStudyHours: number | null;
  currentStreak: number | null;
  longestStreak: number | null;
  totalSessions: number | null;
  studyGroupsCount: number | null;
  activeGoals: number | null;
  completedGoals: number | null;
  completedTasks: number | null;
  loading: boolean;
  userDashboardError: string | null;
  analyticsError: string | null;
  onRetry?: () => void;
}

const PerformanceOverviewSection = memo(function PerformanceOverviewSection({
  todayStudyHours,
  totalStudyHours,
  currentStreak,
  longestStreak,
  totalSessions,
  studyGroupsCount,
  activeGoals,
  completedGoals,
  completedTasks,
  loading,
  userDashboardError,
  analyticsError,
  onRetry,
}: PerformanceOverviewProps) {
  const hasBothErrors = Boolean(userDashboardError && analyticsError);

  if (hasBothErrors) {
    return (
      <SectionErrorState
        message={userDashboardError || analyticsError || "Failed to load performance metrics."}
        onRetry={onRetry}
      />
    );
  }

  const dashVal = <T,>(val: T | null, err: string | null, format: (v: T) => string) => {
    if (loading && val === null) return "...";
    if (err && val === null) return "—";
    if (val === null || val === undefined) return "0";
    return format(val);
  };

  const featuredMetrics = [
    {
      label: "Today's Study Hours",
      value: dashVal(todayStudyHours, userDashboardError, (v) => formatHours(v)),
      sub: "Logged today",
      icon: <Clock className="h-5 w-5 text-[#4a3728]" />,
      accent: "from-[#f6ede8] via-[#faf5ef] to-white border-[#d4a574]/50",
      iconBg: "bg-[#d4a574]/25",
    },
    {
      label: "Total Study Hours",
      value: dashVal(
        totalStudyHours,
        userDashboardError && analyticsError ? userDashboardError : null,
        (v) => formatHours(v)
      ),
      sub: "All-time focus",
      icon: <Hourglass className="h-5 w-5 text-[#4a3728]" />,
      accent: "from-[#f3ebe0] via-[#faf6f0] to-white border-[#d4a574]/50",
      iconBg: "bg-[#8b6f47]/15",
    },
    {
      label: "Current Streak",
      value: dashVal(currentStreak, userDashboardError, (v) => `${v}d`),
      sub:
        longestStreak !== null
          ? `Best: ${longestStreak}d`
          : "Consecutive days",
      icon: <Flame className="h-5 w-5 text-amber-700" />,
      accent: "from-amber-50/70 via-[#faf7f2] to-white border-amber-300/60",
      iconBg: "bg-amber-500/15",
    },
  ];

  const secondaryMetrics = [
    {
      label: "Longest Streak",
      value: dashVal(longestStreak, analyticsError && userDashboardError ? analyticsError : null, (v) => `${v}d`),
      icon: <TrendingUp className="h-4 w-4 text-[#8b6f47]" />,
    },
    {
      label: "Study Sessions",
      value: dashVal(totalSessions, analyticsError, (v) => `${v}`),
      icon: <BarChart2 className="h-4 w-4 text-[#8b6f47]" />,
    },
    {
      label: "Study Groups",
      value: dashVal(studyGroupsCount, userDashboardError, (v) => `${v}`),
      icon: <Users className="h-4 w-4 text-[#8b6f47]" />,
    },
    {
      label: "Active Goals",
      value: dashVal(activeGoals, userDashboardError, (v) => `${v}`),
      icon: <Target className="h-4 w-4 text-[#8b6f47]" />,
    },
    {
      label: "Completed Goals",
      value: dashVal(completedGoals, analyticsError, (v) => `${v}`),
      icon: <Trophy className="h-4 w-4 text-[#8b6f47]" />,
    },
    {
      label: "Completed Tasks",
      value: dashVal(completedTasks, analyticsError, (v) => `${v}`),
      icon: <CheckCircle2 className="h-4 w-4 text-[#8b6f47]" />,
    },
  ];

  return (
    <div className="space-y-3">
      {/* Top Row: 3 Featured KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {featuredMetrics.map((m) => (
          <div
            key={m.label}
            className={`rounded-2xl border bg-gradient-to-br ${m.accent} p-4 shadow-[0_2px_12px_-4px_rgba(74,55,40,0.08)] transition-transform duration-200 hover:-translate-y-0.5`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#8b6f47]">{m.label}</p>
                <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#4a3728]">
                  {m.value}
                </p>
                <p className="mt-1 text-[11px] text-[#8b6f47]/90">{m.sub}</p>
              </div>
              <div
                className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${m.iconBg}`}
              >
                {m.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Row: 6 Compact KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {secondaryMetrics.map((m) => (
          <div
            key={m.label}
            className="rounded-xl border border-[#e0d8cf]/90 bg-white/95 p-3.5 shadow-[0_1px_8px_-3px_rgba(74,55,40,0.06)] transition-all duration-200 hover:border-[#d4a574]/70 hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#8b6f47] truncate">
                {m.label}
              </span>
              {m.icon}
            </div>
            <p className="mt-2 text-xl font-bold tracking-tight text-[#4a3728]">
              {m.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
});

export default PerformanceOverviewSection;
