"use client";

import React, { memo } from "react";
import Link from "next/link";
import {
  Play,
  Sparkles,
  Trophy,
  Flame,
  Calendar,
  Compass,
} from "lucide-react";
import { formatHours, getGreeting } from "./DashboardPrimitives";

interface WelcomeHeroSectionProps {
  studentName: string;
  studentEmail?: string;
  avatarUrl?: string | null;
  globalRank?: number;
  currentStreak?: number;
  todayStudyHours: number;
  dailyTargetHours: number;
  weeklyStudyHours: number;
  weeklyTargetHours: number;
  loading?: boolean;
  statsError?: string | null;
}

const WelcomeHeroSection = memo(function WelcomeHeroSection({
  studentName,
  studentEmail,
  avatarUrl,
  globalRank,
  currentStreak = 0,
  todayStudyHours,
  dailyTargetHours,
  weeklyStudyHours,
  weeklyTargetHours,
  loading = false,
  statsError = null,
}: WelcomeHeroSectionProps) {
  const greeting = getGreeting();
  const initial = (studentName || studentEmail || "S").charAt(0).toUpperCase();

  const todayPct =
    dailyTargetHours > 0
      ? Math.min(100, Math.round((todayStudyHours / dailyTargetHours) * 100))
      : 0;
  const weeklyPct =
    weeklyTargetHours > 0
      ? Math.min(100, Math.round((weeklyStudyHours / weeklyTargetHours) * 100))
      : 0;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#d4a574]/40 bg-gradient-to-br from-[#3a2a1e] via-[#4a3728] to-[#6e5239] p-5 sm:p-6 md:p-7 text-white shadow-[0_12px_32px_-10px_rgba(74,55,40,0.45)]">
      {/* Subtle decorative radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#d4a574]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-[#f5e1c0]/10 blur-3xl"
      />

      <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Avatar + Greeting + Meta */}
        <div className="flex items-start sm:items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={studentName}
              className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl object-cover ring-2 ring-[#d4a574]/60 shadow-md flex-shrink-0 bg-[#2d1f15]"
            />
          ) : (
            <div className="flex h-14 w-14 sm:h-16 sm:w-16 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#d4a574] to-[#b5824c] text-xl sm:text-2xl font-extrabold text-[#2d1f15] ring-2 ring-[#f5e1c0]/40 shadow-md">
              {initial}
            </div>
          )}

          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#f5e1c0] backdrop-blur-sm">
              <Sparkles className="h-3 w-3 text-[#d4a574]" />
              <span>{greeting}</span>
            </div>

            <h1 className="mt-1.5 text-xl sm:text-2xl md:text-[26px] font-bold tracking-tight text-white truncate">
              {studentName}
            </h1>

            <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-[#e8d9c5]">
              {studentEmail && (
                <span className="truncate max-w-[220px] sm:max-w-xs">
                  {studentEmail}
                </span>
              )}
              {typeof globalRank === "number" && globalRank > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#d4a574]/20 px-2 py-0.5 text-[11px] font-semibold text-[#f7dfb9] border border-[#d4a574]/30">
                  <Trophy className="h-3 w-3 text-[#d4a574]" />
                  Rank #{globalRank}
                </span>
              )}
              {currentStreak > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-[#f7dfb9]">
                  <Flame className="h-3 w-3 text-amber-300" />
                  {currentStreak}d streak
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Progress Bars + Quick Action */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 lg:gap-5">
          {/* Today & Weekly Progress */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:min-w-[300px] md:min-w-[340px]">
            <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm">
              <div className="flex items-center justify-between text-[11px] text-[#e8d9c5]">
                <span className="font-medium">Today&apos;s Progress</span>
                <span className="font-semibold text-[#f7dfb9]">
                  {statsError
                    ? "—"
                    : loading
                    ? "..."
                    : `${formatHours(todayStudyHours)} / ${formatHours(dailyTargetHours)}`}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/25">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#d4a574] to-[#f3d19c] transition-all duration-500"
                  style={{ width: `${statsError ? 0 : todayPct}%` }}
                />
              </div>
              <p className="mt-1 text-[10px] text-[#d9c5ac]">
                {statsError
                  ? "Unavailable"
                  : `${todayPct}% of daily target`}
              </p>
            </div>

            <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm">
              <div className="flex items-center justify-between text-[11px] text-[#e8d9c5]">
                <span className="inline-flex items-center gap-1 font-medium">
                  <Calendar className="h-3 w-3 text-[#d4a574]" />
                  Weekly Goal
                </span>
                <span className="font-semibold text-[#f7dfb9]">
                  {statsError
                    ? "—"
                    : loading
                    ? "..."
                    : `${formatHours(weeklyStudyHours)} / ${formatHours(weeklyTargetHours)}`}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/25">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#e2b87d] to-[#fae0b3] transition-all duration-500"
                  style={{ width: `${statsError ? 0 : weeklyPct}%` }}
                />
              </div>
              <p className="mt-1 text-[10px] text-[#d9c5ac]">
                {statsError
                  ? "Unavailable"
                  : `${weeklyPct}% of 7-day goal`}
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex sm:flex-col gap-2 flex-shrink-0">
            <Link
              href="/study/timer"
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d4a574] to-[#e6be8a] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#2d1f15] shadow-md transition-all hover:brightness-105 active:scale-[0.99]"
            >
              <Play className="h-4 w-4 fill-current" />
              Start Studying
            </Link>
            <Link
              href="/study/groups"
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <Compass className="h-3.5 w-3.5" />
              Browse Groups
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
});

export default WelcomeHeroSection;
