"use client";

import React, { memo, useMemo } from "react";
import { BarChart3, TrendingUp, TrendingDown, Minus, CalendarDays } from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import type { StatsPeriod } from "@/features/studyGroup/types";
import type { StudyStatisticsResponse } from "@/lib/api/studyGroup.service";
import {
  SectionCard,
  SectionHeader,
  SectionErrorState,
  SectionEmptyState,
  formatHours,
  formatLocalDateKey,
} from "./DashboardPrimitives";

interface StudyAnalyticsSectionProps {
  period: StatsPeriod;
  onPeriodChange: (period: StatsPeriod) => void;
  statistics: StudyStatisticsResponse | null;
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
}

const PERIOD_DAYS: Record<StatsPeriod, number> = {
  "7days": 7,
  "30days": 30,
  "90days": 90,
};

const PERIOD_LABELS: Record<StatsPeriod, string> = {
  "7days": "7D",
  "30days": "30D",
  "90days": "90D",
};

const StudyAnalyticsSection = memo(function StudyAnalyticsSection({
  period,
  onPeriodChange,
  statistics,
  loading,
  error,
  onRetry,
}: StudyAnalyticsSectionProps) {
  const daysCount = PERIOD_DAYS[period];

  const { chartData, totalHours, totalSessions, activeDays, consistencyPct, trendPct } =
    useMemo(() => {
      const rawStats = statistics?.statistics ?? [];
      const byDate = new Map<string, { hours: number; sessions: number }>();

      for (const item of rawStats) {
        if (!item?.date) continue;
        byDate.set(String(item.date).slice(0, 10), {
          hours: Number(item.hours) || 0,
          sessions: Number(item.sessions) || 0,
        });
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const filled: {
        isoDate: string;
        label: string;
        hours: number;
        sessions: number;
      }[] = [];

      let sumHours = 0;
      let sumSessions = 0;
      let active = 0;

      for (let i = daysCount - 1; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const key = formatLocalDateKey(d);
        const entry = byDate.get(key) ?? { hours: 0, sessions: 0 };
        sumHours += entry.hours;
        sumSessions += entry.sessions;
        if (entry.hours > 0 || entry.sessions > 0) active += 1;

        filled.push({
          isoDate: key,
          label: d.toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          }),
          hours: Number(entry.hours.toFixed(2)),
          sessions: entry.sessions,
        });
      }

      const mid = Math.floor(filled.length / 2);
      const firstHalfHours = filled
        .slice(0, mid)
        .reduce((acc, item) => acc + item.hours, 0);
      const secondHalfHours = filled
        .slice(mid)
        .reduce((acc, item) => acc + item.hours, 0);

      let trend: number | null = null;
      if (firstHalfHours > 0) {
        trend = Math.round(((secondHalfHours - firstHalfHours) / firstHalfHours) * 100);
      } else if (secondHalfHours > 0) {
        trend = 100;
      }

      return {
        chartData: filled,
        totalHours: sumHours,
        totalSessions: sumSessions,
        activeDays: active,
        consistencyPct: Math.round((active / daysCount) * 100),
        trendPct: trend,
      };
    }, [statistics, daysCount]);

  const hasAnyActivity = totalSessions > 0 || totalHours > 0;
  const dailyAvg = totalHours / daysCount;

  return (
    <SectionCard className="h-full flex flex-col">
      <SectionHeader
        title="Study Analytics"
        subtitle={`Daily study duration & session trends (${PERIOD_LABELS[period]})`}
        icon={<BarChart3 className="h-4.5 w-4.5" />}
        action={
          <div
            role="tablist"
            aria-label="Study statistics period"
            className="inline-flex rounded-xl border border-[#e0d8cf] bg-[#faf8f5] p-1"
          >
            {(["7days", "30days", "90days"] as StatsPeriod[]).map((p) => {
              const selected = period === p;
              return (
                <button
                  key={p}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onPeriodChange(p)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                    selected
                      ? "bg-gradient-to-r from-[#4a3728] to-[#8b6f47] text-white shadow-sm"
                      : "text-[#8b6f47] hover:text-[#4a3728]"
                  }`}
                >
                  {PERIOD_LABELS[p]}
                </button>
              );
            })}
          </div>
        }
      />

      {error ? (
        <SectionErrorState message={error} onRetry={onRetry} />
      ) : loading && !statistics ? (
        <div className="space-y-4 animate-pulse">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-[#f2ebe2]" />
            ))}
          </div>
          <div className="h-60 rounded-xl bg-[#f2ebe2]" />
        </div>
      ) : !hasAnyActivity ? (
        <SectionEmptyState
          icon={<CalendarDays className="h-5 w-5" />}
          title={`No study sessions in the last ${daysCount} days`}
          description="Complete a focus or pomodoro session to unlock your daily duration chart, consistency score, and time trends."
          ctaLabel="Start a Study Session"
          ctaHref="/study/timer"
        />
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-4">
          {/* Summary Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl border border-[#e0d8cf]/80 bg-[#faf8f5] px-3 py-2.5">
              <p className="text-[11px] font-medium text-[#8b6f47]">Period Total</p>
              <p className="mt-0.5 text-base font-bold text-[#4a3728]">
                {formatHours(totalHours)}{" "}
                <span className="text-xs font-normal text-[#8b6f47]">
                  ({totalSessions} sess.)
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-[#e0d8cf]/80 bg-[#faf8f5] px-3 py-2.5">
              <p className="text-[11px] font-medium text-[#8b6f47]">Daily Average</p>
              <p className="mt-0.5 text-base font-bold text-[#4a3728]">
                {formatHours(dailyAvg)}
                <span className="text-xs font-normal text-[#8b6f47]"> / day</span>
              </p>
            </div>

            <div className="rounded-xl border border-[#e0d8cf]/80 bg-[#faf8f5] px-3 py-2.5">
              <p className="text-[11px] font-medium text-[#8b6f47]">Consistency</p>
              <p className="mt-0.5 text-base font-bold text-[#4a3728]">
                {consistencyPct}%{" "}
                <span className="text-xs font-normal text-[#8b6f47]">
                  ({activeDays}/{daysCount}d)
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-[#e0d8cf]/80 bg-[#faf8f5] px-3 py-2.5">
              <p className="text-[11px] font-medium text-[#8b6f47]">Time Trend</p>
              <div className="mt-0.5 flex items-center gap-1">
                {trendPct === null ? (
                  <span className="text-base font-bold text-[#4a3728]">—</span>
                ) : trendPct > 0 ? (
                  <>
                    <TrendingUp className="h-4 w-4 text-emerald-600" />
                    <span className="text-base font-bold text-emerald-700">
                      +{trendPct}%
                    </span>
                  </>
                ) : trendPct < 0 ? (
                  <>
                    <TrendingDown className="h-4 w-4 text-amber-700" />
                    <span className="text-base font-bold text-amber-800">
                      {trendPct}%
                    </span>
                  </>
                ) : (
                  <>
                    <Minus className="h-4 w-4 text-[#8b6f47]" />
                    <span className="text-base font-bold text-[#4a3728]">0%</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Chart */}
          <div className={`relative h-64 w-full ${loading ? "opacity-60" : ""}`}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartData}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="studyHoursFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d4a574" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#d4a574" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#efe8de" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#8b6f47" }}
                  tickLine={false}
                  axisLine={{ stroke: "#e0d8cf" }}
                  minTickGap={period === "7days" ? 8 : 24}
                />
                <YAxis
                  yAxisId="hours"
                  tick={{ fontSize: 11, fill: "#8b6f47" }}
                  tickLine={false}
                  axisLine={false}
                  unit="h"
                />
                <YAxis
                  yAxisId="sessions"
                  orientation="right"
                  hide
                />
                <Tooltip
                  cursor={{ fill: "#f6ede8", opacity: 0.6 }}
                  contentStyle={{
                    backgroundColor: "#fffdf9",
                    border: "1px solid #d4a574",
                    borderRadius: "12px",
                    fontSize: "12px",
                    boxShadow: "0 8px 20px -6px rgba(74,55,40,0.2)",
                  }}
                  formatter={(value: any, name: any) => {
                    if (name === "Study Hours") return [`${Number(value).toFixed(2)}h`, name];
                    return [value, name];
                  }}
                />
                <Area
                  yAxisId="hours"
                  type="monotone"
                  dataKey="hours"
                  name="Study Hours"
                  stroke="#4a3728"
                  strokeWidth={2}
                  fill="url(#studyHoursFill)"
                />
                <Bar
                  yAxisId="sessions"
                  dataKey="sessions"
                  name="Sessions"
                  fill="#d4a574"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={period === "7days" ? 26 : 12}
                  opacity={0.75}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </SectionCard>
  );
});

export default StudyAnalyticsSection;
