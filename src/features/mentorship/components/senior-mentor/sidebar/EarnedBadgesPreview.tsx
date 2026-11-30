"use client";

import React, { useEffect, useState } from "react";
import {
  Award,
  Flame,
  GraduationCap,
  Rocket,
  ShieldCheck,
  Star,
  Trophy,
  Users,
} from "lucide-react";
import SeniorBadgesService from "@/lib/api/seniorBadges.service";
import { SeniorMentorBadgeResult } from "@/lib/constants/seniorMentorBadges.constants";

export interface EarnedBadgesPreviewProps {
  mentorId: string;
}

const BADGE_ICONS: Record<string, React.ElementType> = {
  Rocket,
  Award,
  Users,
  Star,
  GraduationCap,
  Flame,
};

export default function EarnedBadgesPreview({ mentorId }: EarnedBadgesPreviewProps) {
  const [earnedBadges, setEarnedBadges] = useState<SeniorMentorBadgeResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    if (!mentorId) return;

    setLoading(true);
    SeniorBadgesService.getBadgesByMentorId(mentorId)
      .then((data) => {
        if (isMounted && data && Array.isArray(data.badges)) {
          const onlyEarned = data.badges.filter((b) => b.isEarned);
          setEarnedBadges(onlyEarned);
        }
      })
      .catch(() => {
        // Fallback gracefully if badges endpoint is unavailable
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [mentorId]);

  return (
    <section className="rounded-3xl border border-[#ece7e2] bg-white p-5 shadow-xs sm:p-6">
      {/* Header */}
      <div className="mb-4">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#9b8876]">
          Achievements
        </span>
        <h2 className="text-base font-bold text-[#2d2015] sm:text-lg">
          Earned Badges
        </h2>
      </div>

      {loading ? (
        <div className="space-y-2 py-2">
          <div className="h-12 w-full animate-pulse rounded-xl bg-[#f5efe9]" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-[#f5efe9]" />
        </div>
      ) : earnedBadges.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#e6ddd4] bg-[#faf6f1] p-4 text-center">
          <Trophy className="mx-auto h-6 w-6 text-[#bba996]" />
          <p className="mt-1.5 text-xs font-semibold text-[#7a6857]">
            No badges unlocked yet
          </p>
          <p className="mt-0.5 text-[11px] text-[#9b8876]">
            Earned milestones will be highlighted here as sessions are completed.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {earnedBadges.map((badge) => {
            const IconComponent = BADGE_ICONS[badge.iconName] || Trophy;

            return (
              <div
                key={badge.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#ebdcd0] bg-[#fffdfa] p-3 shadow-2xs transition-all hover:border-[#d9c4b2]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#edd7b6] bg-[#fbf2e2] text-[#b48324]">
                    <IconComponent className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-bold text-[#2d2015]">
                      {badge.name}
                    </p>
                    <p className="truncate text-[11px] text-[#8b7355]">
                      {badge.description}
                    </p>
                  </div>
                </div>

                <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[#d2e7d2] bg-[#f4f8f4] px-2 py-0.5 text-[10px] font-bold text-[#2e7d32]">
                  <ShieldCheck className="h-3 w-3" />
                  Earned
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
