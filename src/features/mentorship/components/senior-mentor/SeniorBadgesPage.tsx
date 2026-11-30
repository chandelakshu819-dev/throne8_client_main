"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  Lock,
  ArrowLeft,
  Users,
  Star,
  Rocket,
  GraduationCap,
  Flame,
  RefreshCw,
  Clock,
  Check,
  Sparkles,
  Trophy,
  ShieldCheck,
  Target,
} from "lucide-react";
import {
  SENIOR_MENTOR_BADGE_DEFINITIONS,
  SeniorMentorBadgeResult,
  calculateSeniorMentorBadges,
} from "@/lib/constants/seniorMentorBadges.constants";
import SeniorBadgesService, {
  SeniorMentorBadgesResponse,
} from "@/lib/api/seniorBadges.service";

const BADGE_ICONS: Record<string, React.ElementType> = {
  Rocket: Rocket,
  Award: Award,
  Users: Users,
  Star: Star,
  GraduationCap: GraduationCap,
  Flame: Flame,
};

interface SeniorBadgesPageProps {
  seniorData?: any;
}

export default function SeniorBadgesPage({ seniorData }: SeniorBadgesPageProps) {
  const mentorId = seniorData?.userId || seniorData?._id || "";

  const [loading, setLoading] = useState(false);
  const [backendData, setBackendData] = useState<SeniorMentorBadgesResponse | null>(null);

  // Dynamic fallback calculated from seniorData.stats
  const fallbackSummary = useMemo(() => {
    return calculateSeniorMentorBadges({
      completedSessions: seniorData?.stats?.completedSessions ?? 3,
      juniorsHelped: seniorData?.stats?.juniorsHelped ?? 1,
      averageRating: seniorData?.stats?.averageRating ?? 4.5,
      totalReviews: seniorData?.stats?.totalReviews ?? 2,
      xp: seniorData?.stats?.xp ?? 30,
      groupSessionsCompleted: 0,
    });
  }, [seniorData?.stats]);

  // Load backend badges
  const fetchBadges = async () => {
    if (!mentorId) return;
    setLoading(true);
    try {
      const data = await SeniorBadgesService.getBadgesByMentorId(mentorId);
      if (data) {
        setBackendData(data);
      }
    } catch (err) {
      console.warn("Failed to load backend badges, using live stats fallback:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBadges();
  }, [mentorId]);

  const activeSummary = backendData || fallbackSummary;
  const badges = activeSummary.badges;
  const latestBadge = activeSummary.latestBadge || badges[0];
  const LatestIcon = BADGE_ICONS[latestBadge.iconName] || Trophy;

  return (
    <div className="space-y-8 pb-16 font-sans">
      {/* ── Top Header ────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href={`/mentorship/senior-mentor-profile/${mentorId}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8a7a6a] hover:text-[#4a3728] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Profile
            </Link>
            <span className="text-xs text-[#c0b3a3]">•</span>
            <span className="text-xs font-semibold text-[#8a7a6a]">Mentorship System</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#4a3728] tracking-tight">
            Senior Mentor Badges
          </h1>
          <p className="text-sm text-[#8a7a6a] font-medium mt-1">
            Recognize your mentoring achievements, milestones, and community dedication.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchBadges}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border border-[#e0d8cf] text-xs font-bold text-[#4a3728] hover:bg-[#fbf7f3] active:scale-95 transition shadow-xs disabled:opacity-60"
            title="Refresh Badges"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <Link
            href={`/mentorship/senior-mentor-profile/${mentorId}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#4a3728] text-white text-xs font-bold hover:bg-[#7a5c3e] transition shadow-xs"
          >
            View Profile
          </Link>
        </div>
      </div>

      {/* ── Section 1: Featured Achievement Card ──────────────── */}
      <div className="bg-gradient-to-br from-[#4a3728] via-[#3d2c1e] to-[#251910] text-[#fbf7f3] rounded-3xl p-5 sm:p-6 md:p-8 shadow-md border border-[#5c4632] relative overflow-hidden">
        {/* Ambient Glow */}
        <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none bg-[#c9932a]" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 sm:gap-8">
          {/* Badge Emblem & Info */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl flex items-center justify-center font-bold text-2xl sm:text-3xl shadow-lg shrink-0 border-2 bg-[#fffbeb] border-[#fcd34d] text-[#d97706]">
              <LatestIcon className="w-8 h-8 sm:w-10 sm:h-10" />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-xs uppercase tracking-widest font-black text-[#d6b797]">
                  {latestBadge.isEarned ? "Latest Achievement" : "Featured Milestone"}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-[#fbf7f3]/15 text-[#fbf7f3] border border-white/20">
                  {latestBadge.category}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-white">
                {latestBadge.name}
              </h2>
              <p className="text-xs text-[#d6b797] font-medium max-w-md">
                {latestBadge.description}
              </p>
            </div>
          </div>

          {/* Achievement Status Box */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-white/15 w-full lg:w-auto min-w-0 lg:min-w-[290px] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#d6b797] uppercase tracking-wider">
                Status
              </span>
              {latestBadge.isEarned ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-500/25 text-emerald-200 border border-emerald-400/30">
                  <Check className="w-3 h-3 stroke-[3]" /> Earned
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-500/25 text-amber-200 border border-amber-400/30">
                  <Clock className="w-3 h-3" /> In Progress
                </span>
              )}
            </div>

            <div className="text-sm font-extrabold text-white">
              {latestBadge.isEarned
                ? latestBadge.earnedDate || "Milestone Completed"
                : latestBadge.progressLabel}
            </div>

            <div className="pt-2 border-t border-white/15 text-[11px] text-[#fcefdc] flex items-center justify-between">
              <span>Requirement:</span>
              <span className="font-semibold">{latestBadge.requirement}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Section 2: Badge Overview Statistics ──────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-[#e0d8cf] shadow-xs space-y-1">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8a7a6a]">
            Total Badges
          </span>
          <div className="text-3xl font-black text-[#4a3728]">
            {activeSummary.totalBadges}
          </div>
          <p className="text-xs text-[#8a7a6a] font-medium">Available platform achievements</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-[#e0d8cf] shadow-xs space-y-1">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
            Earned Badges
          </span>
          <div className="text-3xl font-black text-emerald-700 flex items-center gap-2">
            <span>{activeSummary.earnedCount}</span>
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
          </div>
          <p className="text-xs text-[#8a7a6a] font-medium">Verified milestones unlocked</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-[#e0d8cf] shadow-xs space-y-1">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a5c3e]">
            In Progress
          </span>
          <div className="text-3xl font-black text-[#7a5c3e] flex items-center gap-2">
            <span>{activeSummary.inProgressCount}</span>
            <Target className="w-6 h-6 text-[#7a5c3e]" />
          </div>
          <p className="text-xs text-[#8a7a6a] font-medium">Upcoming achievements</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-[#e0d8cf] shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8a7a6a]">
              Completion
            </span>
            <span className="text-xs font-black text-[#4a3728]">
              {activeSummary.completionPercent}%
            </span>
          </div>
          <div className="text-2xl font-black text-[#4a3728]">
            {activeSummary.earnedCount} / {activeSummary.totalBadges}
          </div>
          <div className="w-full bg-[#f6ede8] h-2 rounded-full overflow-hidden border border-[#e0d8cf]">
            <div
              className="bg-gradient-to-r from-[#4a3728] to-[#c9932a] h-full rounded-full transition-all duration-500"
              style={{ width: `${activeSummary.completionPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* ── Section 3: Badge Collection Grid ──────────────────── */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-extrabold text-[#4a3728] tracking-tight">
              Badge Collection
            </h3>
            <p className="text-xs text-[#8a7a6a] font-medium">
              Every badge represents verified mentoring performance and community impact.
            </p>
          </div>
          <span className="text-xs font-bold text-[#8a7a6a] bg-white px-3 py-1.5 rounded-xl border border-[#e0d8cf]">
            {activeSummary.earnedCount} of {activeSummary.totalBadges} Badges Unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {badges.map((badge) => {
            const BadgeIcon = BADGE_ICONS[badge.iconName] || Trophy;

            return (
              <div
                key={badge.id}
                className={`p-6 rounded-3xl border transition-all duration-200 relative flex flex-col justify-between ${
                  badge.isEarned
                    ? "bg-white border-[#4a3728]/30 shadow-sm ring-1 ring-[#4a3728]/10"
                    : "bg-white/80 border-[#e0d8cf] shadow-xs"
                }`}
              >
                {/* Header row: Emblem + Status Pill */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-xl border transition-colors ${
                        badge.isEarned
                          ? "bg-[#fffbeb] border-[#fcd34d] text-[#d97706] shadow-xs"
                          : "bg-[#fbf7f3] border-[#e0d8cf] text-[#8a7a6a]"
                      }`}
                    >
                      <BadgeIcon className="w-6 h-6" />
                    </div>

                    <div>
                      {badge.isEarned ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <Check className="w-3 h-3 stroke-[3]" /> Earned
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold text-[#8a7a6a] bg-[#fbf7f3] border border-[#e0d8cf]">
                          <Lock className="w-3 h-3 text-[#a08070]" /> In Progress
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-extrabold text-[#4a3728]">
                        {badge.name}
                      </h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#fbf7f3] text-[#7a5c3e] border border-[#e8dfd5]">
                        {badge.category}
                      </span>
                    </div>
                    <p className="text-xs text-[#8a7a6a] font-medium leading-relaxed">
                      {badge.description}
                    </p>
                  </div>
                </div>

                {/* Footer Requirement / Progress */}
                <div className="mt-5 pt-3.5 border-t border-[#f0e8df] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#8a7a6a] font-medium">Requirement</span>
                    <span className="font-bold text-[#4a3728]">{badge.requirement}</span>
                  </div>

                  {badge.isEarned ? (
                    <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700 bg-emerald-50/70 px-3 py-1.5 rounded-xl border border-emerald-200/60">
                      <span>Milestone Achieved</span>
                      <span>{badge.earnedDate || "Earned"}</span>
                    </div>
                  ) : (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[10px] font-bold text-[#8a7a6a]">
                        <span>Progress</span>
                        <span>
                          {badge.progressLabel} ({badge.progressPercent}%)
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
      </div>

      {/* ── Section 4: How Badges Are Earned ──────────────────── */}
      <div className="bg-white rounded-3xl p-6 md:p-7 border border-[#e0d8cf] shadow-sm space-y-4">
        <div>
          <h3 className="text-base font-extrabold text-[#4a3728] tracking-tight">
            How Badges Are Earned
          </h3>
          <p className="text-xs text-[#8a7a6a] font-medium mt-0.5">
            Badges are automatically awarded by the Throne8 Mentorship Engine when specific achievements and milestones are reached.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
          <div className="p-4 rounded-2xl bg-[#fbf7f3] border border-[#e0d8cf] space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#4a3728]">
              <ShieldCheck className="w-4 h-4 text-[#7a5c3e]" />
              <span>Automated Verification</span>
            </div>
            <p className="text-[11px] text-[#8a7a6a] leading-relaxed">
              Every completed booking, mentee review, and group workshop is verified by backend services before unlocking achievements.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#fbf7f3] border border-[#e0d8cf] space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#4a3728]">
              <Sparkles className="w-4 h-4 text-[#7a5c3e]" />
              <span>Permanent Honors</span>
            </div>
            <p className="text-[11px] text-[#8a7a6a] leading-relaxed">
              Once unlocked, badges become a permanent honor on your Senior Mentor profile and showcase your dedication to juniors.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#fbf7f3] border border-[#e0d8cf] space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#4a3728]">
              <Target className="w-4 h-4 text-[#7a5c3e]" />
              <span>Progress Tracking</span>
            </div>
            <p className="text-[11px] text-[#8a7a6a] leading-relaxed">
              Real-time progress bars keep you informed on exactly how close you are to reaching the next milestone.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
