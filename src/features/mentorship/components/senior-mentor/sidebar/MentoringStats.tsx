"use client";

import React from "react";
import { Award, CheckCircle, MessageSquare, Star, Users } from "lucide-react";

export interface MentoringStatsProps {
  stats?: {
    completedSessions?: number;
    juniorsHelped?: number;
    averageRating?: number;
    totalReviews?: number;
    xp?: number;
  };
  sessionsCount?: number;
}

export default function MentoringStats({ stats, sessionsCount }: MentoringStatsProps) {
  const completed = stats?.completedSessions ?? sessionsCount ?? 0;
  const helped = stats?.juniorsHelped ?? 0;
  const rating = stats?.averageRating ?? 0;
  const reviews = stats?.totalReviews ?? 0;

  return (
    <section className="rounded-3xl border border-[#ece7e2] bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#9b8876]">
            Mentoring Credibility
          </h2>
          <p className="text-xs text-[#8b7355]">Verified session outcomes and feedback</p>
        </div>
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f7efe6] text-[#8b7355]">
          <Award className="h-4 w-4" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Completed Sessions */}
        <div className="rounded-2xl border border-[#ebdcd0] bg-[#faf6f1] p-3 text-center transition-colors hover:border-[#dbc5b4]">
          <div className="flex items-center justify-center gap-1.5 text-xs text-[#8b7355]">
            <CheckCircle className="h-3.5 w-3.5 text-[#5e4b3c]" />
            <span className="font-medium">Sessions</span>
          </div>
          <div className="mt-1 text-xl font-bold text-[#2d2015] sm:text-2xl">
            {completed}
          </div>
          <p className="mt-0.5 text-[11px] font-medium text-[#7a6857]">
            Completed Sessions
          </p>
        </div>

        {/* Juniors Helped */}
        <div className="rounded-2xl border border-[#ebdcd0] bg-[#faf6f1] p-3 text-center transition-colors hover:border-[#dbc5b4]">
          <div className="flex items-center justify-center gap-1.5 text-xs text-[#8b7355]">
            <Users className="h-3.5 w-3.5 text-[#5e4b3c]" />
            <span className="font-medium">Mentees</span>
          </div>
          <div className="mt-1 text-xl font-bold text-[#2d2015] sm:text-2xl">
            {helped}
          </div>
          <p className="mt-0.5 text-[11px] font-medium text-[#7a6857]">
            {helped === 1 ? "Junior Helped" : "Juniors Helped"}
          </p>
        </div>

        {/* Rating */}
        <div className="rounded-2xl border border-[#ebdcd0] bg-[#faf6f1] p-3 text-center transition-colors hover:border-[#dbc5b4]">
          <div className="flex items-center justify-center gap-1.5 text-xs text-[#8b7355]">
            <Star className="h-3.5 w-3.5 fill-[#d4af37] text-[#d4af37]" />
            <span className="font-medium">Rating</span>
          </div>
          <div className="mt-1 flex items-center justify-center gap-1 text-xl font-bold text-[#2d2015] sm:text-2xl">
            {rating > 0 ? rating.toFixed(1) : "New"}
            {rating > 0 && <span className="text-sm font-semibold text-[#b48324]">★</span>}
          </div>
          <p className="mt-0.5 text-[11px] font-medium text-[#7a6857]">
            Average Rating
          </p>
        </div>

        {/* Reviews */}
        <div className="rounded-2xl border border-[#ebdcd0] bg-[#faf6f1] p-3 text-center transition-colors hover:border-[#dbc5b4]">
          <div className="flex items-center justify-center gap-1.5 text-xs text-[#8b7355]">
            <MessageSquare className="h-3.5 w-3.5 text-[#5e4b3c]" />
            <span className="font-medium">Feedback</span>
          </div>
          <div className="mt-1 text-xl font-bold text-[#2d2015] sm:text-2xl">
            {reviews}
          </div>
          <p className="mt-0.5 text-[11px] font-medium text-[#7a6857]">
            {reviews === 1 ? "Review" : "Reviews"}
          </p>
        </div>
      </div>
    </section>
  );
}
