"use client";

import React from "react";
import { Shield, Award, Sparkles, Gem, Crown, Star } from "lucide-react";
import {
  SENIOR_MENTOR_RANKS,
  SeniorMentorRankKey,
  calculateSeniorMentorRank,
} from "@/lib/constants/seniorMentorRank.constants";

export interface SeniorMentorRankBadgeProps {
  rank?: string;
  size?: "xs" | "sm" | "md" | "lg";
  showLabel?: boolean;
  showXP?: boolean;
  xp?: number;
  className?: string;
  onClick?: () => void;
}

const RANK_ICONS: Record<SeniorMentorRankKey, React.ElementType> = {
  starter: Shield,
  bronze: Award,
  silver: Star,
  gold: Crown,
  platinum: Sparkles,
  diamond: Gem,
};

export default function SeniorMentorRankBadge({
  rank,
  size = "md",
  showLabel = true,
  showXP = false,
  xp,
  className = "",
  onClick,
}: SeniorMentorRankBadgeProps) {
  // If rank is not passed or if only xp is passed, calculate rank
  let effectiveRankKey: SeniorMentorRankKey = "starter";
  if (rank) {
    const normalized = rank.toLowerCase() as SeniorMentorRankKey;
    if (SENIOR_MENTOR_RANKS.some((r) => r.key === normalized)) {
      effectiveRankKey = normalized;
    }
  } else if (typeof xp === "number") {
    effectiveRankKey = calculateSeniorMentorRank(xp).key;
  }

  const rankConfig =
    SENIOR_MENTOR_RANKS.find((r) => r.key === effectiveRankKey) ??
    SENIOR_MENTOR_RANKS[0];

  const Icon = RANK_ICONS[effectiveRankKey] || Shield;

  const sizeClasses = {
    xs: {
      container: "px-2 py-0.5 text-[10px] gap-1 rounded-full",
      icon: "w-3 h-3",
    },
    sm: {
      container: "px-2.5 py-1 text-xs gap-1.5 rounded-full",
      icon: "w-3.5 h-3.5",
    },
    md: {
      container: "px-3 py-1 text-xs font-bold gap-1.5 rounded-full shadow-xs",
      icon: "w-3.5 h-3.5",
    },
    lg: {
      container: "px-4 py-1.5 text-sm font-bold gap-2 rounded-xl shadow-xs",
      icon: "w-4 h-4",
    },
  }[size];

  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={`inline-flex items-center font-bold tracking-tight transition-all duration-150 ${
        sizeClasses.container
      } ${
        onClick
          ? "cursor-pointer hover:opacity-90 hover:scale-[1.02] active:scale-[0.98]"
          : ""
      } ${className}`}
      style={{
        backgroundColor: rankConfig.badge.pillBg,
        borderColor: rankConfig.badge.border,
        color: rankConfig.badge.text,
        borderWidth: "1px",
        borderStyle: "solid",
      }}
      title={`Senior Mentor Rank: ${rankConfig.name} (${rankConfig.description})`}
    >
      <Icon
        className={`${sizeClasses.icon} shrink-0`}
        style={{ color: rankConfig.badge.accent }}
      />
      {showLabel && <span>{rankConfig.name}</span>}
      {showXP && typeof xp === "number" && (
        <span
          className="ml-0.5 opacity-80 font-semibold"
          style={{ color: rankConfig.badge.text }}
        >
          • {xp} XP
        </span>
      )}
    </div>
  );
}
