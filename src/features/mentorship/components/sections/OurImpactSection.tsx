"use client";
//src/features/mentorship/components/sections/OurImpactSection.tsx
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Users, GraduationCap, Briefcase, ArrowRight } from "lucide-react";

interface OurImpactSectionProps {
    stats?: {
        /** Optional total. If missing, it is calculated as college + industry */
        mentors?: number;
        collegeMentors: number;
        industryMentors: number;
    };
}

/* -------------------------------------------------------------------------- */
/*  Hooks                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Becomes true once the element scrolls into view (fires only once).
 * Uses a callback ref so it still works when the element mounts later
 * (the component renders null until data arrives).
 */
function useInView<T extends HTMLElement>(threshold = 0.25) {
    const [node, setNode] = useState<T | null>(null);
    const [inView, setInView] = useState(false);

    useEffect(() => {
        if (!node) return;

        // Fallback for very old browsers without IntersectionObserver
        if (typeof IntersectionObserver === "undefined") {
            setInView(true);
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setInView(true);
                    observer.disconnect();
                }
            },
            { threshold }
        );

        observer.observe(node);
        return () => observer.disconnect();
    }, [node, threshold]);

    return { ref: setNode, inView };
}

/** Animates a number from 0 to target when `active` becomes true */
function useCountUp(target: number, active: boolean, duration = 1400) {
    const [value, setValue] = useState(0);

    useEffect(() => {
        if (!active) return;

        // Skip the animation for users who prefer reduced motion
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduce) {
            setValue(target);
            return;
        }

        let raf = 0;
        const start = performance.now();

        const tick = (now: number) => {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
            setValue(Math.round(target * eased));
            if (progress < 1) raf = requestAnimationFrame(tick);
        };

        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [active, target, duration]);

    return value;
}

const formatCount = (n: number) => n.toLocaleString("en-IN");

/* -------------------------------------------------------------------------- */
/*  Donut ring: college vs industry split                                     */
/* -------------------------------------------------------------------------- */

function SplitRing({ collegePct, active }: { collegePct: number; active: boolean }) {
    const radius = 128;
    const circumference = 2 * Math.PI * radius;
    const collegeLength = active ? (collegePct / 100) * circumference : 0;

    return (
        <svg
            viewBox="0 0 280 280"
            className="absolute inset-0 h-full w-full -rotate-90"
            aria-hidden="true"
        >
            {/* Base track = industry share (gold) */}
            <circle
                cx="140"
                cy="140"
                r={radius}
                fill="none"
                stroke="#d4af37"
                strokeOpacity="0.45"
                strokeWidth="9"
            />
            {/* College share (brown) drawn on top. Hidden when 0% so no stray dot appears */}
            {collegePct > 0 && (
                <circle
                    cx="140"
                    cy="140"
                    r={radius}
                    fill="none"
                    stroke="#4a3728"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${collegeLength} ${circumference}`}
                    style={{ transition: "stroke-dasharray 1.4s cubic-bezier(0.22, 1, 0.36, 1)" }}
                />
            )}
        </svg>
    );
}

/* -------------------------------------------------------------------------- */
/*  Side stat card                                                            */
/* -------------------------------------------------------------------------- */

interface SideCardProps {
    icon: React.ReactNode;
    value: number;
    title: string;
    caption: string;
    percent: number;
    barClass: string;
    active: boolean;
}

function SideCard({ icon, value, title, caption, percent, barClass, active }: SideCardProps) {
    const animated = useCountUp(value, active);

    return (
        <div className="group relative h-full overflow-hidden rounded-[20px] border border-[#e5d9cc] bg-[#FFFDF9] px-4 py-5 shadow-[0_10px_30px_rgba(74,55,40,0.07)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(74,55,40,0.14)] sm:px-6 sm:py-6">
            {/* Soft glow that appears on hover */}
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#d4af37]/10 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100" />

            <div className="relative flex items-start gap-4 sm:gap-5">
                <div className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full bg-[#f4eadc] transition-transform duration-300 group-hover:scale-110 sm:h-[58px] sm:w-[58px]">
                    {icon}
                </div>

                <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex items-start justify-between gap-3">
                        <h3 className="text-[36px] font-black leading-none tracking-[-2px] text-[#4a3728] tabular-nums sm:text-[43px]">
                            {formatCount(animated)}
                        </h3>
                        <span className="mt-1 rounded-full bg-[#f4eadc] px-2.5 py-1 text-[11px] font-bold text-[#8b6a35]">
                            {percent}%
                        </span>
                    </div>

                    <p className="mt-1.5 text-[14px] font-bold text-[#4a3728] sm:text-[15px]">{title}</p>

                    {/* Share of total mentors */}
                    <div className="mt-3 h-[5px] w-full overflow-hidden rounded-full bg-[#f1e7d8]">
                        <div
                            className={`h-full rounded-full ${barClass}`}
                            style={{
                                width: active ? `${percent}%` : "0%",
                                transition: "width 1.4s cubic-bezier(0.22, 1, 0.36, 1)",
                            }}
                        />
                    </div>

                    <p className="mt-3 text-[13px] leading-[1.55] text-[#75685d]">{caption}</p>
                </div>
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/*  Main section                                                              */
/* -------------------------------------------------------------------------- */

export default function OurImpactSection({ stats }: OurImpactSectionProps) {
    const { ref, inView } = useInView<HTMLDivElement>();

    const college = stats?.collegeMentors ?? 0;
    const industry = stats?.industryMentors ?? 0;
    const split = college + industry;
    const total = stats?.mentors ?? split;

    const animatedTotal = useCountUp(total, inView);

    // If real data did not arrive (loading / error / 0 mentors), hide the section instead of showing fake numbers
    if (!stats || total <= 0) return null;

    // Percentages are based on college + industry so they always add up to 100
    const collegePct = split > 0 ? Math.round((college / split) * 100) : 0;
    const industryPct = split > 0 ? 100 - collegePct : 0;

    return (
        <section className="relative w-full overflow-hidden bg-[#f7f1e6] px-4 py-12 sm:px-6 md:py-20">
            {/* Background decoration (desktop only to avoid horizontal overflow on mobile) */}
            <div className="pointer-events-none absolute left-[-180px] top-[10%] hidden h-[450px] w-[450px] rounded-full bg-[#8b7355]/5 blur-3xl lg:block" />
            <div className="pointer-events-none absolute bottom-[-150px] right-[-150px] hidden h-[450px] w-[450px] rounded-full bg-[#4a3728]/5 blur-3xl lg:block" />
            <div className="pointer-events-none absolute right-[28%] top-[8%] hidden h-[460px] w-[460px] rounded-full border border-[#d4af37]/10 lg:block" />
            <div className="pointer-events-none absolute right-[31%] top-[13%] hidden h-[390px] w-[390px] rounded-full border border-[#d4af37]/10 lg:block" />

            <div ref={ref} className="relative z-10 mx-auto max-w-[1240px]">
                <div className="grid items-center gap-10 lg:grid-cols-[32%_32%_36%] lg:gap-0">
                    {/* LEFT: heading + CTA */}
                    <div className="relative z-20 text-center lg:pr-10 lg:text-left">
                        <span className="mb-3 block text-[10px] font-bold uppercase tracking-[5px] text-[#8b7355]">
                            By the numbers
                        </span>

                        <h2 className="whitespace-nowrap text-[44px] font-black leading-none tracking-[-2px] text-[#4a3728] md:text-[52px] lg:text-[54px]">
                            Our <span className="text-[#8b7355]">Impact</span>
                        </h2>

                        <p className="mx-auto mt-5 max-w-[390px] text-[15px] leading-[1.65] text-[#75685d] md:text-[16px] lg:mx-0">
                            Transforming careers through meaningful connections and expert guidance.
                        </p>

                        <div className="mx-auto mt-6 h-[3px] w-[66px] rounded-full bg-[#b78b45] lg:mx-0" />

                        <Link
                            href="/mentorship/community/forums"
                            className="group mt-7 inline-flex items-center gap-4 rounded-full bg-[#4a3728] px-6 py-3.5 text-[13px] font-bold text-white shadow-[0_12px_25px_rgba(74,55,40,0.18)] transition-all duration-300 hover:-translate-y-1 hover:bg-[#5b4230] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#b78b45]/40"
                        >
                            Join Our Community
                            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                        </Link>
                    </div>

                    {/* CENTER: total mentors with split ring */}
                    <div className="flex items-center justify-center">
                        <div className="relative flex aspect-square w-[270px] items-center justify-center rounded-full bg-[#eee5da]/70 sm:w-[310px] lg:w-[350px]">
                            <SplitRing collegePct={collegePct} active={inView} />

                            {/* Outer decorative ring (desktop) */}
                            <div className="pointer-events-none absolute -inset-5 hidden rounded-full border border-[#d4af37]/15 lg:block" />

                            <div className="relative z-10 flex flex-col items-center px-8 text-center">
                                <div className="mb-3 flex h-[54px] w-[54px] items-center justify-center rounded-full border border-[#dccdbb] bg-[#FFF9EF] shadow-[0_8px_20px_rgba(74,55,40,0.08)] lg:h-[62px] lg:w-[62px]">
                                    <Users className="h-7 w-7 text-[#a27d48] lg:h-8 lg:w-8" />
                                </div>

                                <h3 className="text-[58px] font-black leading-none tracking-[-3px] text-[#4a3728] tabular-nums md:text-[64px] lg:text-[72px] lg:tracking-[-4px]">
                                    {formatCount(animatedTotal)}
                                </h3>

                                <p className="mt-2 text-[17px] font-bold text-[#4a3728] lg:text-[18px]">
                                    {total === 1 ? "Active Mentor" : "Active Mentors"}
                                </p>

                                <div className="mx-auto mt-3 h-[2px] w-[56px] bg-[#b78b45]" />

                                {/* Legend for the ring */}
                                <div className="mt-3 flex items-center gap-4 text-[11px] font-semibold text-[#75685d]">
                                    <span className="flex items-center gap-1.5">
                                        <span className="h-2.5 w-2.5 rounded-full bg-[#4a3728]" />
                                        College
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <span className="h-2.5 w-2.5 rounded-full bg-[#d4af37]" />
                                        Industry
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT: mobile 1 col, tablet 2 cols, desktop stacked with side line */}
                    <div className="relative grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:gap-5 lg:border-l lg:border-[#d8c4aa] lg:pl-9">
                        <SideCard
                            icon={<GraduationCap className="h-6 w-6 text-[#4a3728] sm:h-7 sm:w-7" />}
                            value={college}
                            title="College Mentors"
                            caption="Students and alumni guiding peers on campus life and careers"
                            percent={collegePct}
                            barClass="bg-[#4a3728]"
                            active={inView}
                        />
                        <SideCard
                            icon={<Briefcase className="h-6 w-6 text-[#9b7542] sm:h-7 sm:w-7" />}
                            value={industry}
                            title="Industry Mentors"
                            caption="Working professionals sharing real-world experience"
                            percent={industryPct}
                            barClass="bg-[#d4af37]"
                            active={inView}
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}