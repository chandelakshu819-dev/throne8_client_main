"use client";

import React, { useState } from "react";
import { CheckCircle2, GraduationCap, Landmark } from "lucide-react";
import { PublicSeniorMentor } from "@/lib/api/mentorship.service";

export interface MentorIdentityProps {
  profile: PublicSeniorMentor;
}

function displayLabel(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export default function MentorIdentity({ profile }: MentorIdentityProps) {
  const [imageFailed, setImageFailed] = useState(false);

  const initials =
    profile.displayName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "M";

  const headline = profile.currentRole
    ? profile.company
      ? `${profile.currentRole} at ${profile.company}`
      : profile.currentRole
    : "Senior Mentor";

  return (
    <section className="rounded-3xl border border-[#ece7e2] bg-white p-5 shadow-xs sm:p-6">
      {/* Avatar & Header */}
      <div className="flex flex-row items-center gap-4 text-left sm:flex-col sm:text-center">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-4 border-white bg-[#f4ece1] shadow-md sm:h-24 sm:w-24">
          {profile.profilePic && !imageFailed ? (
            <img
              src={profile.profilePic}
              alt={profile.displayName}
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-[#4a3728]">
              {initials}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 sm:mt-2">
          <div className="flex items-center gap-1.5 sm:justify-center">
            <h1 className="truncate text-lg font-bold text-[#2d2015] sm:text-xl">
              {profile.displayName}
            </h1>
          </div>
          <p className="mt-0.5 truncate text-xs font-semibold text-[#8b7355] sm:text-sm">
            {headline}
          </p>

          {/* Verified Senior Mentor Pill */}
          <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#d2e7d2] bg-[#f4f8f4] px-3 py-1 text-xs font-semibold text-[#2e7d32]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#2e7d32]" />
            <span>Verified Senior Mentor</span>
          </div>
        </div>
      </div>

      {/* Details & Education */}
      <div className="mt-5 space-y-4 border-t border-[#eee5dc] pt-5 sm:mt-6">
        {profile.college && (
          <div className="flex items-start gap-3">
            <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-[#8b7355]" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9b8876]">
                College
              </p>
              <p className="mt-0.5 break-words text-sm font-medium text-[#4a3728]">
                {profile.college}
              </p>
            </div>
          </div>
        )}

        {profile.degree && (
          <div className="flex items-start gap-3">
            <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-[#8b7355]" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9b8876]">
                Degree
              </p>
              <p className="mt-0.5 break-words text-sm font-medium text-[#4a3728]">
                {profile.degree}
              </p>
            </div>
          </div>
        )}

        {profile.fieldOfStudy && (
          <div className="min-w-0 pl-7">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9b8876]">
              Field of study
            </p>
            <p className="mt-0.5 break-words text-sm font-medium text-[#4a3728]">
              {profile.fieldOfStudy}
            </p>
          </div>
        )}

        {profile.skills && profile.skills.length > 0 && (
          <div className="min-w-0 border-t border-[#f0ebe5] pt-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#9b8876]">
              Skills & Expertise
            </p>
            <div className="flex flex-wrap gap-1.5">
              {profile.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-xl border border-[#ebdcd0] bg-[#f6efe8] px-2.5 py-1 text-xs font-medium text-[#6b5643]"
                >
                  {displayLabel(skill)}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
