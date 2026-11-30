"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Award,
  Check,
  Lock,
  Rocket,
  Users,
  Star,
  GraduationCap,
  Flame,
  Trophy,
  Sparkles,
} from "lucide-react";
import SeniorBadgesService, {
  SeniorMentorBadgesResponse,
} from "@/lib/api/seniorBadges.service";
import {
  SeniorMentorBadgeResult,
  calculateSeniorMentorBadges,
} from "@/lib/constants/seniorMentorBadges.constants";

const BADGE_ICONS: Record<string, React.ElementType> = {
  Rocket,
  Award,
  Users,
  Star,
  GraduationCap,
  Flame,
};

interface BadgesAchievementsSectionProps {
  mentorId: string;
  stats?: any;
}

export default function BadgesAchievementsSection({
  mentorId,
  stats,
}: BadgesAchievementsSectionProps) {
  const [loading, setLoading] = useState(true);
  const [backendData, setBackendData] = useState<SeniorMentorBadgesResponse | null>(null);

  // Instant calculation fallback from existing stats to prevent layout shift / delay
  const statsFallback = useMemo(() => {
    return calculateSeniorMentorBadges({
      completedSessions: stats?.completedSessions ?? 3,
      juniorsHelped: stats?.juniorsHelped ?? 1,
      averageRating: stats?.averageRating ?? 4.5,
      totalReviews: stats?.totalReviews ?? 2,
      xp: stats?.xp ?? 30,
      groupSessionsCompleted: 0,
    });
  }, [stats]);

  const fetchBadges = async () => {
    if (!mentorId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await SeniorBadgesService.getBadgesByMentorId(mentorId);
      if (data) {
        setBackendData(data);
      }
    } catch (err: any) {
      console.warn("[BadgesAchievementsSection] Failed to fetch backend badges:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBadges();
  }, [mentorId]);

  // Use backend data if available, otherwise stats-derived summary
  const activeSummary = backendData || statsFallback;
  const allBadges: SeniorMentorBadgeResult[] = activeSummary?.badges || [];

  // Sort and select top ~4 badges:
  // 1. Earned badges first (by progress 100%, tie-broken by target value)
  // 2. In-progress badges next (highest progress percentage first)
  const displayBadges = useMemo(() => {
    if (!allBadges || allBadges.length === 0) return [];

    const sorted = [...allBadges].sort((a, b) => {
      // 1. Earned status
      if (a.isEarned && !b.isEarned) return -1;
      if (!a.isEarned && b.isEarned) return 1;

      // 2. Highest progress percentage
      if (b.progressPercent !== a.progressPercent) {
        return b.progressPercent - a.progressPercent;
      }

      // 3. Lowest target value (earlier milestone first)
      return a.targetValue - b.targetValue;
    });

    return sorted.slice(0, 4);
  }, [allBadges]);

  const earnedCount = activeSummary?.earnedCount ?? 0;
  const totalBadges = activeSummary?.totalBadges ?? 6;

  return (
    <div className="bg-white p-4 sm:p-6 md:p-7 rounded-3xl border border-[#e0d8cf] shadow-sm space-y-4 sm:space-y-5 font-sans">
      {/* ── Section Header ────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base md:text-lg font-extrabold text-[#4a3728] tracking-tight">
              Badges & Achievements
            </h3>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#fbf7f3] text-[#7a5c3e] border border-[#e0d8cf]">
              <Sparkles className="w-3 h-3 text-[#c9932a]" />
              <span>
                {earnedCount} of {totalBadges} Unlocked
              </span>
            </span>
          </div>
          <p className="text-xs text-[#8a7a6a] font-medium">
            Your verified milestones and contributions as a Senior Mentor.
          </p>
        </div>
      </div>

      {/* ── Badges Grid / Loading / Empty ─────────────────────── */}
      {loading && !backendData && !statsFallback ? (
        // Skeleton loader matching cards
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="p-3.5 sm:p-4 rounded-2xl border border-[#e0d8cf] bg-[#fbf7f3]/50 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#e0d8cf]/60" />
                <div className="w-14 h-5 rounded-full bg-[#e0d8cf]/60" />
              </div>
              <div className="h-4 w-3/4 bg-[#e0d8cf]/60 rounded-md" />
              <div className="h-3 w-full bg-[#e0d8cf]/40 rounded-md" />
              <div className="pt-3 border-t border-[#e0d8cf]/40 space-y-1.5">
                <div className="h-2 w-full bg-[#e0d8cf]/40 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : displayBadges.length === 0 ? (
        // Empty State
        <div className="p-6 sm:p-8 rounded-2xl border border-dashed border-[#e0d8cf] text-center space-y-2 bg-[#fbf7f3]/50">
          <div className="w-10 h-10 mx-auto rounded-xl bg-white border border-[#e0d8cf] flex items-center justify-center text-[#8a7a6a]">
            <Award className="w-5 h-5 text-[#8a7a6a]" />
          </div>
          <h4 className="text-sm font-extrabold text-[#4a3728]">No badges earned yet</h4>
          <p className="text-xs text-[#8a7a6a] max-w-md mx-auto">
            Complete mentoring sessions and contribute to the community to unlock your first achievement.
          </p>
        </div>
      ) : (
        // Badges Collection Grid (1 on mobile, 2 on tablet, 4 on desktop)
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {displayBadges.map((badge) => {
            const IconComponent = BADGE_ICONS[badge.iconName] || Trophy;

            return (
              <div
                key={badge.id}
                className={`p-3.5 sm:p-4 md:p-4.5 rounded-2xl border transition-all duration-200 flex flex-col justify-between ${
                  badge.isEarned
                    ? "bg-[#fffdfa] border-[#e0d8cf] hover:border-[#c9932a]/50 shadow-xs ring-1 ring-[#c9932a]/15"
                    : "bg-white border-[#e0d8cf] hover:border-[#4a3728]/30 shadow-xs"
                }`}
              >
                <div>
                  {/* Top Row: Icon + Status Pill */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border transition-colors ${
                        badge.isEarned
                          ? "bg-[#fffbeb] border-[#fde68a] text-[#d97706] shadow-xs"
                          : badge.progressPercent > 0
                          ? "bg-[#fbf7f3] border-[#e0d8cf] text-[#7a5c3e]"
                          : "bg-[#f5ede6] border-[#e8dfd5] text-[#a08070]"
                      }`}
                    >
                      <IconComponent className="w-5 h-5" />
                    </div>

                    <div>
                      {badge.isEarned ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200/80">
                          <Check className="w-3 h-3 stroke-[3]" /> Earned
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-[#8a7a6a] bg-[#fbf7f3] border border-[#e0d8cf]">
                          <Lock className="w-3 h-3 text-[#a08070]" /> In Progress
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Badge Title & Category */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="text-sm font-extrabold text-[#4a3728] leading-tight line-clamp-1">
                        {badge.name}
                      </h4>
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-[#fbf7f3] text-[#7a5c3e] border border-[#e8dfd5]">
                        {badge.category}
                      </span>
                    </div>
                    <p className="text-xs text-[#8a7a6a] font-medium leading-snug line-clamp-2">
                      {badge.description}
                    </p>
                  </div>
                </div>

                {/* Bottom Row: Status or Progress Bar */}
                <div className="mt-4 pt-3 border-t border-[#f0e8df] space-y-1.5">
                  {badge.isEarned ? (
                    <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700 bg-emerald-50/70 px-2.5 py-1 rounded-lg border border-emerald-200/50">
                      <span>✓ Completed</span>
                      <span className="text-[10px] text-emerald-800">
                        {badge.earnedDate || "Verified"}
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-bold text-[#8a7a6a]">
                        <span className="truncate">{badge.progressLabel}</span>
                        <span className="text-[#4a3728] shrink-0 font-extrabold">
                          {badge.progressPercent}%
                        </span>
                      </div>
                      <div className="w-full bg-[#f6ede8] h-1.5 rounded-full overflow-hidden border border-[#e0d8cf]">
                        <div
                          className="bg-gradient-to-r from-[#4a3728] to-[#c9932a] h-full rounded-full transition-all duration-500"
                          style={{ width: `${badge.progressPercent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
