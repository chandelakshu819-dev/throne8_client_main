"use client";

import React, { useEffect, useState } from "react";
import { Zap } from "lucide-react";
import SeniorRankService, { SeniorRankDetailsResponse } from "@/lib/api/seniorRank.service";
import SeniorMentorRankBadge from "../SeniorMentorRankBadge";
import { calculateSeniorMentorRank } from "@/lib/constants/seniorMentorRank.constants";

export interface MentoringExperienceCardProps {
  mentorId: string;
  initialRank?: string;
  initialXP?: number;
}

export default function MentoringExperienceCard({
  mentorId,
  initialRank,
  initialXP = 0,
}: MentoringExperienceCardProps) {
  const [rankDetails, setRankDetails] = useState<SeniorRankDetailsResponse | null>(null);

  useEffect(() => {
    let isMounted = true;
    if (!mentorId) return;

    SeniorRankService.getRankDetails(mentorId)
      .then((data) => {
        if (isMounted && data) {
          setRankDetails(data);
        }
      })
      .catch(() => {
        // Fallback gracefully to local calculation if backend route is unavailable
      });

    return () => {
      isMounted = false;
    };
  }, [mentorId]);

  // If backend rankDetails loaded, use backend values. Otherwise fallback to constant calculation.
  const fallbackCalc = calculateSeniorMentorRank(initialXP);
  const rankKey = rankDetails?.currentRank ?? (initialRank?.toLowerCase() || fallbackCalc.key);
  const rankName = rankDetails?.currentRankName ?? fallbackCalc.name;
  const currentXP = rankDetails?.currentXP ?? initialXP;
  const nextRankName = rankDetails ? rankDetails.nextRankName : fallbackCalc.nextRankName;
  const xpRequired = rankDetails ? rankDetails.xpRequired : fallbackCalc.nextRankMinXP;
  const progress = rankDetails ? rankDetails.progress : fallbackCalc.progress;
  const xpNeeded = rankDetails ? rankDetails.xpNeeded : fallbackCalc.xpNeededForNextRank;

  const isMaxRank = !nextRankName || xpRequired === null;

  return (
    <section className="rounded-3xl border border-[#ece7e2] bg-white p-5 shadow-xs sm:p-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#9b8876]">
            Current Rank
          </span>
          <h2 className="text-base font-bold uppercase tracking-tight text-[#2d2015] sm:text-lg">
            {rankName} Mentor
          </h2>
        </div>
        <SeniorMentorRankBadge rank={rankKey} size="md" showLabel={false} />
      </div>

      {/* XP & Progress */}
      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="inline-flex items-center gap-1 text-[#6b5643]">
            <Zap className="h-3.5 w-3.5 text-[#b48324]" />
            XP Progress
          </span>
          <span className="text-[#2d2015]">
            {currentXP} XP {xpRequired ? `/ ${xpRequired} XP` : ""}
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#f0ebe5]">
          <div
            className="h-full rounded-full bg-[#4a3728] transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>

        <p className="text-right text-[11px] font-medium text-[#8b7355]">
          {isMaxRank ? (
            <span className="text-[#2e7d32]">Maximum Rank Achieved</span>
          ) : (
            `${xpNeeded} XP needed for ${nextRankName}`
          )}
        </p>
      </div>
    </section>
  );
}
