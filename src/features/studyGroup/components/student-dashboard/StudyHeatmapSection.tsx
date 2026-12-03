"use client";

import React, { memo, useMemo, useState } from "react";
import { Activity } from "lucide-react";
import type { StudyStatisticsResponse } from "@/lib/api/studyGroup.service";
import {
  SectionCard,
  SectionHeader,
  SectionErrorState,
  formatHours,
  formatLocalDateKey,
} from "./DashboardPrimitives";

interface StudyHeatmapSectionProps {
  heatmapStatistics: StudyStatisticsResponse | null;
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
}

interface HeatmapCell {
  isoDate: string;
  displayDate: string;
  hours: number;
  sessions: number;
  level: 0 | 1 | 2 | 3 | 4;
}

const LEVEL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-[#f3ede4] border-[#e6ddd0]",
  1: "bg-[#ebd6b7] border-[#dfc39b]",
  2: "bg-[#d4a574] border-[#c4925e]",
  3: "bg-[#9c7349] border-[#86603b]",
  4: "bg-[#4a3728] border-[#3a2a1e]",
};

const LEVEL_LABELS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "No activity",
  1: "Light",
  2: "Moderate",
  3: "Strong",
  4: "Deep focus",
};

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function intensityLevel(hours: number, sessions: number): 0 | 1 | 2 | 3 | 4 {
  if (hours <= 0 && sessions <= 0) return 0;
  if (hours < 1) return 1;
  if (hours < 2) return 2;
  if (hours < 4) return 3;
  return 4;
}

const StudyHeatmapSection = memo(function StudyHeatmapSection({
  heatmapStatistics,
  loading,
  error,
  onRetry,
}: StudyHeatmapSectionProps) {
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);

  const { weeks, activeDaysCount, totalSessionsCount } = useMemo(() => {
    const rawStats = heatmapStatistics?.statistics ?? [];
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

    // Build 91 days (13 full weeks) aligned to Sunday..Saturday columns
    const start = new Date(today);
    start.setDate(today.getDate() - 89);
    // Pad back to Sunday so columns align cleanly by weekday
    const dayOfWeek = start.getDay();
    start.setDate(start.getDate() - dayOfWeek);

    const cells: (HeatmapCell | null)[] = [];
    let active = 0;
    let sessionsSum = 0;

    const cursor = new Date(start);
    while (cursor <= today) {
      const key = formatLocalDateKey(cursor);
      const entry = byDate.get(key) ?? { hours: 0, sessions: 0 };
      if (entry.hours > 0 || entry.sessions > 0) active += 1;
      sessionsSum += entry.sessions;

      cells.push({
        isoDate: key,
        displayDate: cursor.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        hours: Number(entry.hours.toFixed(2)),
        sessions: entry.sessions,
        level: intensityLevel(entry.hours, entry.sessions),
      });

      cursor.setDate(cursor.getDate() + 1);
    }

    // Group into columns of 7 days (each column = 1 week)
    const groupedWeeks: (HeatmapCell | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      const slice = cells.slice(i, i + 7);
      while (slice.length < 7) slice.push(null);
      groupedWeeks.push(slice);
    }

    return {
      weeks: groupedWeeks,
      activeDaysCount: active,
      totalSessionsCount: sessionsSum,
    };
  }, [heatmapStatistics]);

  return (
    <SectionCard>
      <SectionHeader
        title="Study Activity Heatmap"
        subtitle="Last 90 days of daily study consistency"
        icon={<Activity className="h-4.5 w-4.5" />}
        action={
          !error && !loading ? (
            <span className="inline-flex items-center rounded-full bg-[#f6ede8] px-2.5 py-1 text-[11px] font-semibold text-[#4a3728] border border-[#e0d8cf]">
              {activeDaysCount} active {activeDaysCount === 1 ? "day" : "days"} ·{" "}
              {totalSessionsCount} sessions
            </span>
          ) : null
        }
      />

      {error ? (
        <SectionErrorState message={error} onRetry={onRetry} />
      ) : loading && !heatmapStatistics ? (
        <div className="h-32 w-full animate-pulse rounded-xl bg-[#f2ebe2]" />
      ) : (
        <div>
          <div className="overflow-x-auto pb-2 throne8-scrollbar">
            <div className="inline-flex items-start gap-2 min-w-max">
              {/* Weekday Labels */}
              <div className="grid grid-rows-7 gap-1.5 pr-1 text-[10px] font-medium text-[#8b6f47]">
                {WEEKDAY_LABELS.map((day, idx) => (
                  <span
                    key={day}
                    className="flex h-3.5 items-center leading-none"
                  >
                    {idx % 2 === 1 ? day : ""}
                  </span>
                ))}
              </div>

              {/* Weeks Grid */}
              <div className="flex gap-1.5">
                {weeks.map((week, wIdx) => (
                  <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                    {week.map((cell, dIdx) =>
                      cell ? (
                        <button
                          key={cell.isoDate}
                          type="button"
                          onMouseEnter={() => setHoveredCell(cell)}
                          onFocus={() => setHoveredCell(cell)}
                          onMouseLeave={() => setHoveredCell(null)}
                          aria-label={`${cell.displayDate}: ${formatHours(
                            cell.hours
                          )}, ${cell.sessions} sessions (${
                            LEVEL_LABELS[cell.level]
                          })`}
                          className={`h-3.5 w-3.5 rounded-[4px] border transition-transform duration-150 hover:scale-125 focus:outline-none focus:ring-2 focus:ring-[#4a3728]/40 ${
                            LEVEL_COLORS[cell.level]
                          }`}
                        />
                      ) : (
                        <div key={`empty-${wIdx}-${dIdx}`} className="h-3.5 w-3.5" />
                      )
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer: Live Tooltip Readout + Legend */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e9e0] pt-3 text-xs">
            <div className="min-h-[20px] text-[#6b5847]">
              {hoveredCell ? (
                <span>
                  <strong className="text-[#4a3728]">
                    {hoveredCell.displayDate}
                  </strong>{" "}
                  — {formatHours(hoveredCell.hours)} across{" "}
                  {hoveredCell.sessions}{" "}
                  {hoveredCell.sessions === 1 ? "session" : "sessions"}{" "}
                  <span className="text-[#8b6f47]">
                    ({LEVEL_LABELS[hoveredCell.level]})
                  </span>
                </span>
              ) : (
                <span className="text-[#8b6f47]">
                  Hover or focus any day cell to inspect duration and sessions
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-[#8b6f47]">
              <span>Less</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span
                  key={lvl}
                  className={`h-3 w-3 rounded-[3px] border ${LEVEL_COLORS[lvl]}`}
                  title={LEVEL_LABELS[lvl]}
                />
              ))}
              <span>More</span>
            </div>
          </div>
        </div>
      )}
    </SectionCard>
  );
});

export default StudyHeatmapSection;
