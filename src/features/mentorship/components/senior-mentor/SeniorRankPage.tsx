"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Shield,
  Award,
  Star,
  Crown,
  Sparkles,
  Gem,
  CheckCircle2,
  Lock,
  ArrowLeft,
  Users,
  Eye,
  RefreshCw,
  Clock,
  Check,
  ChevronRight,
  Sparkle,
} from "lucide-react";
import {
  SENIOR_MENTOR_RANKS,
  SeniorMentorRankKey,
  SeniorMentorRankConfig,
  calculateSeniorMentorRank,
} from "@/lib/constants/seniorMentorRank.constants";
import SeniorRankService, {
  SeniorRankHistoryResponse,
  SeniorRankPerksResponse,
  SeniorRankDetailsResponse,
} from "@/lib/api/seniorRank.service";

const RANK_ICON_MAP: Record<SeniorMentorRankKey, React.ElementType> = {
  starter: Shield,
  bronze: Award,
  silver: Star,
  gold: Crown,
  platinum: Sparkles,
  diamond: Gem,
};

interface SeniorRankPageProps {
  seniorData?: any;
}

export default function SeniorRankPage({ seniorData }: SeniorRankPageProps) {
  const mentorId = seniorData?.userId || seniorData?._id || "";
  const initialXP = Number(seniorData?.stats?.xp ?? 0);

  const [loading, setLoading] = useState(false);
  const [historyData, setHistoryData] = useState<SeniorRankHistoryResponse | null>(null);
  const [backendPerksData, setBackendPerksData] = useState<SeniorRankPerksResponse | null>(null);
  const [activeXP, setActiveXP] = useState<number>(initialXP);

  // Synchronize when seniorData changes
  useEffect(() => {
    if (typeof seniorData?.stats?.xp === "number") {
      setActiveXP(seniorData.stats.xp);
    }
  }, [seniorData?.stats?.xp]);

  // Load backend authoritative rank data, perks breakdown, and history
  const fetchRankData = async () => {
    if (!mentorId) return;
    setLoading(true);
    try {
      const [history, perks] = await Promise.all([
        SeniorRankService.getRankHistory(mentorId, 50).catch(() => null),
        SeniorRankService.getRankPerks(mentorId).catch(() => null),
      ]);

      if (history) {
        setHistoryData(history);
        if (typeof history.xp === "number") {
          setActiveXP(history.xp);
        }
      }

      if (perks) {
        setBackendPerksData(perks);
        if (typeof perks.currentXP === "number") {
          setActiveXP(perks.currentXP);
        }
      }
    } catch (err) {
      console.error("Failed to load rank data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRankData();
  }, [mentorId]);

  // Authoritative client rank calculation with latest active XP
  const rankResult = useMemo(() => {
    return calculateSeniorMentorRank(activeXP);
  }, [activeXP]);

  const CurrentIcon = RANK_ICON_MAP[rankResult.key] || Shield;

  const nextRankConfig = useMemo(() => {
    if (!rankResult.nextRank) return null;
    return SENIOR_MENTOR_RANKS.find((r) => r.key === rankResult.nextRank) ?? null;
  }, [rankResult.nextRank]);

  // Format reason code for human readability
  const formatReason = (reason: string) => {
    switch (reason) {
      case "completed_1_on_1":
        return { label: "1:1 Session Completed", icon: "🤝", color: "bg-amber-50 text-amber-900 border-amber-200" };
      case "completed_group":
        return { label: "Group Session Completed", icon: "👥", color: "bg-emerald-50 text-emerald-900 border-emerald-200" };
      case "helped_new_junior":
        return { label: "Helped New Junior", icon: "🌱", color: "bg-blue-50 text-blue-900 border-blue-200" };
      case "positive_feedback":
        return { label: "Positive Mentee Feedback", icon: "⭐", color: "bg-purple-50 text-purple-900 border-purple-200" };
      default:
        return { label: reason.replace(/_/g, " "), icon: "⚡", color: "bg-stone-50 text-stone-800 border-stone-200" };
    }
  };

  return (
    <div className="space-y-8 pb-16">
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
            Senior Mentor Rank & Perks
          </h1>
          <p className="text-sm text-[#8a7a6a] font-medium mt-1">
            Each rank unlocks progressively better visibility and group session capacity. Backend-driven source of truth.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchRankData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border border-[#e0d8cf] text-xs font-bold text-[#4a3728] hover:bg-[#fbf7f3] active:scale-95 transition shadow-xs disabled:opacity-60"
            title="Refresh Rank Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh Data
          </button>
          <Link
            href={`/mentorship/senior-mentor-profile/${mentorId}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#4a3728] text-white text-xs font-bold hover:bg-[#7a5c3e] transition shadow-xs"
          >
            View Profile
          </Link>
        </div>
      </div>

      {/* ── Section 1: Hero Rank Card ─────────────────────────── */}
      <div className="bg-gradient-to-br from-[#4a3728] via-[#3d2c1e] to-[#251910] text-[#fbf7f3] rounded-3xl p-5 sm:p-6 md:p-8 shadow-md border border-[#5c4632] relative overflow-hidden">
        {/* Background Ambient Glow */}
        <div
          className="absolute -right-16 -top-16 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ backgroundColor: rankResult.badge.accent }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 sm:gap-8">
          {/* Rank Identification */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5">
            <div
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl flex items-center justify-center font-bold text-2xl sm:text-3xl shadow-lg shrink-0 border-2"
              style={{
                backgroundColor: rankResult.badge.bg,
                borderColor: rankResult.badge.border,
                color: rankResult.badge.accent,
              }}
            >
              <CurrentIcon className="w-8 h-8 sm:w-10 sm:h-10" />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-xs uppercase tracking-widest font-black text-[#d6b797]">
                  Current Rank
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-[#fbf7f3]/15 text-[#fbf7f3] border border-white/20">
                  {rankResult.description}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-white">
                {rankResult.name} Mentor
              </h2>
              <p className="text-xs text-[#d6b797] font-medium max-w-md">
                Verified tier based on completed sessions, junior mentee guidance, and community feedback.
              </p>
            </div>
          </div>

          {/* XP & Next Rank Status */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-white/15 w-full lg:w-auto min-w-0 lg:min-w-[320px] space-y-3">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-[11px] font-bold text-[#d6b797] uppercase tracking-wider">
                  Total Experience
                </span>
                <div className="text-3xl font-black text-white">{activeXP} XP</div>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-bold text-[#d6b797] uppercase tracking-wider">
                  Target Tier
                </span>
                <div className="text-sm font-bold text-[#fcefdc]">
                  {rankResult.nextRankName ? `${rankResult.nextRankName} (${rankResult.nextRankMinXP} XP)` : "Max Rank Achieved"}
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="w-full bg-white/20 h-2.5 rounded-full overflow-hidden border border-white/10">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{
                    width: `${Math.min(100, Math.max(0, rankResult.progress))}%`,
                    backgroundColor: rankResult.badge.accent || "#c9932a",
                  }}
                />
              </div>
              <div className="flex justify-between items-center text-[11px] font-semibold text-[#d6b797]">
                <span>{rankResult.progress}% Progress</span>
                <span>
                  {rankResult.xpNeededForNextRank > 0
                    ? `${rankResult.xpNeededForNextRank} XP needed`
                    : "Tier Complete"}
                </span>
              </div>
            </div>

            {/* Perks Strip */}
            <div className="pt-2 border-t border-white/15 flex items-center justify-between text-xs text-[#fcefdc]">
              <div className="flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-[#d6b797]" />
                <span>{rankResult.perks.visibility} Visibility</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#d6b797]" />
                <span>Up to {rankResult.perks.groupCapacity} Mentees</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Section 2: Rank Perks Breakdown (Unlocked vs Locked) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Unlocked Perks Card */}
        <div className="bg-white rounded-3xl p-6 md:p-7 border border-[#e0d8cf] shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center font-bold">
                <Check className="w-4 h-4 stroke-[3]" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#4a3728]">
                  Unlocked Rank Perks
                </h3>
                <span className="text-[11px] font-semibold text-emerald-700">
                  Active for {rankResult.name} Mentor ({activeXP} XP)
                </span>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100/70 text-emerald-800">
              Active Tier
            </span>
          </div>

          <p className="text-xs text-[#8a7a6a] font-medium leading-relaxed">
            These platform capabilities are currently unlocked and enforced on your Senior Mentor profile and sessions.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-2xl bg-[#fbf7f3] border border-[#e0d8cf] space-y-1">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8a7a6a]">
                Directory Visibility
              </span>
              <div className="text-sm font-black text-[#4a3728] flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-[#7a5c3e]" />
                <span>{rankResult.perks.visibility} Visibility</span>
              </div>
              <p className="text-[11px] text-[#8a7a6a]">
                {rankResult.perks.featureLabel}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#fbf7f3] border border-[#e0d8cf] space-y-1">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8a7a6a]">
                Group Session Limit
              </span>
              <div className="text-sm font-black text-[#4a3728] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#7a5c3e]" />
                <span>Up to {rankResult.perks.groupCapacity} Mentees</span>
              </div>
              <p className="text-[11px] text-[#8a7a6a]">
                Backend-enforced on session creation & bookings
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#f0e8df]">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8a7a6a]">
              Active Capabilities
            </span>
            <ul className="space-y-2 text-xs font-semibold text-[#4a3728]">
              {rankResult.perks.features?.map((feat, i) => (
                <li key={i} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Locked Perks Card */}
        <div className="bg-white rounded-3xl p-6 md:p-7 border border-[#e0d8cf] shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center font-bold">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#4a3728]">
                  Upcoming Locked Perks
                </h3>
                <span className="text-[11px] font-semibold text-[#8a7a6a]">
                  {nextRankConfig
                    ? `Unlocks at ${nextRankConfig.name} Rank (${nextRankConfig.minXP} XP)`
                    : "Maximum Rank Achieved"}
                </span>
              </div>
            </div>
            {nextRankConfig && (
              <span className="px-2.5 py-1 rounded-full text-xs font-black bg-[#f6ede8] text-[#7a5c3e] border border-[#e0d8cf]">
                {rankResult.xpNeededForNextRank} XP Needed
              </span>
            )}
          </div>

          {nextRankConfig ? (
            <>
              <p className="text-xs text-[#8a7a6a] font-medium leading-relaxed">
                Earn {rankResult.xpNeededForNextRank} more XP by hosting sessions and receiving positive ratings to upgrade your capabilities to {nextRankConfig.name}.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-2xl bg-[#fbf7f3]/70 border border-[#e0d8cf] space-y-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8a7a6a]">
                    Upgraded Visibility
                  </span>
                  <div className="text-sm font-black text-[#4a3728] flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-[#8a7a6a]" />
                    <span>{nextRankConfig.perks.visibility} Visibility</span>
                  </div>
                  <p className="text-[11px] text-[#8a7a6a]">
                    {nextRankConfig.perks.featureLabel}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#fbf7f3]/70 border border-[#e0d8cf] space-y-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8a7a6a]">
                    Upgraded Group Limit
                  </span>
                  <div className="text-sm font-black text-[#4a3728] flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#8a7a6a]" />
                    <span>Up to {nextRankConfig.perks.groupCapacity} Mentees</span>
                  </div>
                  <p className="text-[11px] text-[#8a7a6a]">
                    +{nextRankConfig.perks.groupCapacity - rankResult.perks.groupCapacity} additional mentees per session
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#f0e8df]">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8a7a6a]">
                  Features Unlocking Next
                </span>
                <ul className="space-y-2 text-xs font-semibold text-[#8a7a6a]">
                  {nextRankConfig.perks.features?.map((feat, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 text-[#a08070] shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <div className="py-8 text-center text-[#8a7a6a] space-y-2">
              <Crown className="w-10 h-10 text-amber-600 mx-auto" />
              <h4 className="text-base font-extrabold text-[#4a3728]">Master Mentor Unlocked</h4>
              <p className="text-xs max-w-sm mx-auto">
                Congratulations! You have reached Diamond Rank, the pinnacle tier in Senior Mentorship. You enjoy maximum platform visibility and up to 30 mentees per cohort workshop.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ── Section 3: Rank Progression Journey (The 6 Tiers) ─── */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-extrabold text-[#4a3728] tracking-tight">
              Rank Progression Journey
            </h3>
            <p className="text-xs text-[#8a7a6a] font-medium">
              Advance through 6 tiers by actively mentoring and maintaining high ratings.
            </p>
          </div>
          <span className="text-xs font-bold text-[#8a7a6a] bg-white px-3 py-1.5 rounded-xl border border-[#e0d8cf]">
            Tier {SENIOR_MENTOR_RANKS.findIndex((r) => r.key === rankResult.key) + 1} of 6 Unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SENIOR_MENTOR_RANKS.map((tierConfig) => {
            const isCurrent = tierConfig.key === rankResult.key;
            const isUnlocked = activeXP >= tierConfig.minXP;
            const TierIcon = RANK_ICON_MAP[tierConfig.key] || Shield;

            return (
              <div
                key={tierConfig.key}
                className={`p-5 rounded-3xl border transition-all duration-200 relative flex flex-col justify-between ${
                  isCurrent
                    ? "bg-white border-[#4a3728] ring-2 ring-[#4a3728]/15 shadow-md"
                    : isUnlocked
                    ? "bg-white border-[#e0d8cf] shadow-xs"
                    : "bg-[#fbf7f3]/70 border-[#e8dfd5] opacity-80"
                }`}
              >
                {/* Header Row */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div
                      className="w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-lg border"
                      style={{
                        backgroundColor: tierConfig.badge.pillBg,
                        borderColor: tierConfig.badge.border,
                        color: tierConfig.badge.accent,
                      }}
                    >
                      <TierIcon className="w-5 h-5" />
                    </div>

                    <div>
                      {isCurrent ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#4a3728] text-white">
                          Current Rank
                        </span>
                      ) : isUnlocked ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200">
                          <Check className="w-3 h-3 stroke-[3]" /> Unlocked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold text-[#8a7a6a] bg-[#f6ede8] border border-[#e0d8cf]">
                          <Lock className="w-3 h-3" /> Locked
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between">
                      <h4 className="text-base font-extrabold text-[#4a3728]">
                        {tierConfig.name}
                      </h4>
                      <span className="text-xs font-black text-[#7a5c3e]">
                        {tierConfig.minXP} XP
                        {tierConfig.maxXP !== null ? ` – ${tierConfig.maxXP} XP` : "+"}
                      </span>
                    </div>
                    <p className="text-xs text-[#8a7a6a] font-medium">
                      {tierConfig.description}
                    </p>
                  </div>
                </div>

                {/* Perks List */}
                <div className="mt-4 pt-3 border-t border-[#f0e8df] space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[#4a3728]">
                    <span className="text-[#8a7a6a] font-medium">Directory Visibility</span>
                    <span className="font-bold">{tierConfig.perks.visibility}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#4a3728]">
                    <span className="text-[#8a7a6a] font-medium">Group Capacity</span>
                    <span className="font-bold">{tierConfig.perks.groupCapacity} Mentees</span>
                  </div>
                  <div className="text-[11px] text-[#8a7a6a] pt-1 border-t border-[#fbf7f3]">
                    {tierConfig.perks.featureLabel}
                  </div>
                </div>

                {/* Progress bar inside card if it is the current rank */}
                {isCurrent && rankResult.nextRankName && (
                  <div className="mt-4 pt-3 border-t border-[#f0e8df] space-y-1.5">
                    <div className="flex justify-between text-[10px] font-bold text-[#8a7a6a]">
                      <span>Next: {rankResult.nextRankName}</span>
                      <span>{rankResult.xpNeededForNextRank} XP away</span>
                    </div>
                    <div className="w-full bg-[#f6ede8] h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#4a3728] h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(0, rankResult.progress))}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Section 4: XP Earning Rules ───────────────────────── */}
      <div className="bg-white rounded-3xl p-6 border border-[#e0d8cf] shadow-sm space-y-4">
        <div>
          <h3 className="text-base font-extrabold text-[#4a3728] tracking-tight">
            How to Earn Senior Mentor XP
          </h3>
          <p className="text-xs text-[#8a7a6a] font-medium">
            XP is granted automatically by backend services when sessions are completed or feedback is recorded.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-[#fbf7f3] border border-[#e0d8cf] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-md">
                +10 XP
              </span>
              <span className="text-lg">🤝</span>
            </div>
            <div className="font-extrabold text-xs text-[#4a3728]">1:1 Senior Session</div>
            <p className="text-[11px] text-[#8a7a6a] leading-relaxed">
              Awarded upon successful completion of any one-on-one senior mentorship booking.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#fbf7f3] border border-[#e0d8cf] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-md">
                +15 XP
              </span>
              <span className="text-lg">👥</span>
            </div>
            <div className="font-extrabold text-xs text-[#4a3728]">Group Session</div>
            <p className="text-[11px] text-[#8a7a6a] leading-relaxed">
              Awarded when hosting a scheduled cohort or group mentorship workshop.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#fbf7f3] border border-[#e0d8cf] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-blue-800 bg-blue-100/80 px-2 py-0.5 rounded-md">
                +3 XP
              </span>
              <span className="text-lg">🌱</span>
            </div>
            <div className="font-extrabold text-xs text-[#4a3728]">Help New Junior</div>
            <p className="text-[11px] text-[#8a7a6a] leading-relaxed">
              Awarded when completing a session with a first-time junior mentee.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#fbf7f3] border border-[#e0d8cf] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-purple-800 bg-purple-100/80 px-2 py-0.5 rounded-md">
                +5 XP
              </span>
              <span className="text-lg">⭐</span>
            </div>
            <div className="font-extrabold text-xs text-[#4a3728]">Positive Feedback</div>
            <p className="text-[11px] text-[#8a7a6a] leading-relaxed">
              Awarded automatically when a mentee submits a positive review with a high rating.
            </p>
          </div>
        </div>
      </div>

      {/* ── Section 5: Real XP Transaction History (Ledger) ───── */}
      <div className="bg-white rounded-3xl p-6 border border-[#e0d8cf] shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-[#4a3728] tracking-tight">
              XP Activity Ledger
            </h3>
            <p className="text-xs text-[#8a7a6a] font-medium">
              Verified record of XP transactions rewarded to your Senior Mentor profile.
            </p>
          </div>
          <span className="text-xs font-bold text-[#8a7a6a]">
            {historyData?.transactions?.length ?? 0} Events Logged
          </span>
        </div>

        {loading && !historyData ? (
          <div className="py-12 flex flex-col items-center justify-center text-[#8a7a6a] gap-2">
            <RefreshCw className="w-5 h-5 animate-spin" />
            <span className="text-xs font-semibold">Loading XP ledger...</span>
          </div>
        ) : historyData?.transactions && historyData.transactions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#e0d8cf] text-[#8a7a6a] font-extrabold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-3">Date & Time</th>
                  <th className="py-3 px-3">Activity</th>
                  <th className="py-3 px-3">Source Ref</th>
                  <th className="py-3 px-3 text-right">XP Awarded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2ebe3]">
                {historyData.transactions.map((tx: any, idx: number) => {
                  const meta = formatReason(tx.reason);
                  const formattedDate = tx.createdAt
                    ? new Date(tx.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "Recent";

                  return (
                    <tr key={tx._id || idx} className="hover:bg-[#fbf7f3]/60 transition-colors">
                      <td className="py-3.5 px-3 text-[#4a3728] font-semibold whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#8a7a6a]" />
                          <span>{formattedDate}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${meta.color}`}
                        >
                          <span>{meta.icon}</span>
                          <span>{meta.label}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[11px] text-[#8a7a6a] max-w-[140px] truncate">
                        {tx.sourceId || "—"}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-black text-xs">
                          +{tx.amount} XP
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center text-[#8a7a6a] bg-[#fbf7f3] rounded-2xl border border-dashed border-[#e0d8cf] space-y-1">
            <p className="text-xs font-bold text-[#4a3728]">No XP transactions recorded yet</p>
            <p className="text-[11px]">
              Complete your first Senior Mentor session or receive mentee feedback to earn XP.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
