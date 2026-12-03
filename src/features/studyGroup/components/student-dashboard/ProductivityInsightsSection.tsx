"use client";

import React, { memo, useMemo } from "react";
import { Sparkles, Clock, CalendarCheck, Flame, Award } from "lucide-react";
import type { StudyStatisticsResponse } from "@/lib/api/studyGroup.service";
import {
  SectionCard,
  SectionHeader,
  SectionErrorState,
  SectionEmptyState,
  formatHours,
  formatLocalDateKey,
} from "./DashboardPrimitives";

interface ProductivityInsightsSectionProps {
  heatmapStatistics: StudyStatisticsResponse | null;
  currentStreak: number;
  longestStreak: number;
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
}

const FULL_WEEKDAYS = [
  "Sundays",
  "Mondays",
  "Tuesdays",
  "Wednesdays",
  "Thursdays",
  "Fridays",
  "Saturdays",
];

const ProductivityInsightsSection = memo(function ProductivityInsightsSection({
  heatmapStatistics,
  currentStreak,
  longestStreak,
  loading,
  error,
  onRetry,
}: ProductivityInsightsSectionProps) {
  const insights = useMemo(() => {
    const rawStats = heatmapStatistics?.statistics ?? [];
    const byDate = new Map<string, number>();
    const byWeekday = new Array<number>(7).fill(0);

    let totalHours90 = 0;
    let activeDays90 = 0;

    for (const item of rawStats) {
      if (!item?.date) continue;
      const hrs = Number(item.hours) || 0;
      const key = String(item.date).slice(0, 10);
      byDate.set(key, hrs);
      totalHours90 += hrs;
      if (hrs > 0) {
        activeDays90 += 1;
        const parsed = new Date(`${key}T00:00:00`);
        if (!Number.isNaN(parsed.getTime())) {
          byWeekday[parsed.getDay()] += hrs;
        }
      }
    }

    // Weekly consistency (last 7 days)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let weeklyActiveDays = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const hrs = byDate.get(formatLocalDateKey(d)) ?? 0;
      if (hrs > 0) weeklyActiveDays += 1;
    }

    // Most productive weekday
    let bestDayIndex = -1;
    let bestDayHours = 0;
    byWeekday.forEach((hrs, idx) => {
      if (hrs > bestDayHours) {
        bestDayHours = hrs;
        bestDayIndex = idx;
      }
    });

    return {
      hasData: totalHours90 > 0,
      avgDaily90: totalHours90 / 90,
      avgActiveDay: activeDays90 > 0 ? totalHours90 / activeDays90 : 0,
      mostProductiveDay:
        bestDayIndex >= 0 ? FULL_WEEKDAYS[bestDayIndex] : null,
      mostProductiveDayHours: bestDayHours,
      weeklyActiveDays,
      weeklyConsistencyPct: Math.round((weeklyActiveDays / 7) * 100),
    };
  }, [heatmapStatistics]);

  return (
    <SectionCard>
      <SectionHeader
        title="Productivity Insights"
        subtitle="Derived from your last 90 days of recorded study activity"
        icon={<Sparkles className="h-4.5 w-4.5" />}
      />

      {error ? (
        <SectionErrorState message={error} onRetry={onRetry} />
      ) : loading && !heatmapStatistics ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-[#f2ebe2]" />
          ))}
        </div>
      ) : !insights.hasData && currentStreak === 0 ? (
        <SectionEmptyState
          icon={<Sparkles className="h-5 w-5" />}
          title="Not enough study history yet"
          description="Record a few study sessions to reveal your daily average, peak study day, and weekly consistency."
          ctaLabel="Start Studying"
          ctaHref="/study/timer"
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-[#e0d8cf] bg-gradient-to-br from-[#faf8f5] to-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8b6f47]">
                Avg. Daily Study
              </span>
              <Clock className="h-4 w-4 text-[#8b6f47]" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#4a3728]">
              {formatHours(insights.avgDaily90)}
            </p>
            <p className="mt-1 text-[11px] text-[#8b6f47]">
              {insights.avgActiveDay > 0
                ? `${formatHours(insights.avgActiveDay)} on active days`
                : "90-day daily average"}
            </p>
          </div>

          <div className="rounded-xl border border-[#e0d8cf] bg-gradient-to-br from-[#faf8f5] to-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8b6f47]">
                Most Productive Day
              </span>
              <Award className="h-4 w-4 text-[#8b6f47]" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#4a3728] truncate">
              {insights.mostProductiveDay ?? "—"}
            </p>
            <p className="mt-1 text-[11px] text-[#8b6f47]">
              {insights.mostProductiveDay
                ? `${formatHours(insights.mostProductiveDayHours)} total logged`
                : "No sessions recorded"}
            </p>
          </div>

          <div className="rounded-xl border border-[#e0d8cf] bg-gradient-to-br from-[#faf8f5] to-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8b6f47]">
                Weekly Consistency
              </span>
              <CalendarCheck className="h-4 w-4 text-[#8b6f47]" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#4a3728]">
              {insights.weeklyConsistencyPct}%
            </p>
            <p className="mt-1 text-[11px] text-[#8b6f47]">
              {insights.weeklyActiveDays} of 7 days active this week
            </p>
          </div>

          <div className="rounded-xl border border-[#e0d8cf] bg-gradient-to-br from-amber-50/50 to-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8b6f47]">
                Current Streak
              </span>
              <Flame className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#4a3728]">
              {currentStreak} {currentStreak === 1 ? "day" : "days"}
            </p>
            <p className="mt-1 text-[11px] text-[#8b6f47]">
              Longest streak: {longestStreak}{" "}
              {longestStreak === 1 ? "day" : "days"}
            </p>
          </div>
        </div>
      )}
    </SectionCard>
  );
});

export default ProductivityInsightsSection;
