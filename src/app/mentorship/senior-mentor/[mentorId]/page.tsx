"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Calendar, Clock } from "lucide-react";
import MentorService, { PublicSeniorMentor } from "@/lib/api/mentorship.service";
import SeniorSessionService, { SeniorDiscoverySession } from "@/lib/api/seniorSession.service";
import AuthService from "@/lib/api/auth.service";
import { GlobalStyles, Navigation } from "@/features/index";
import { useAuth } from "@/features/auth/hooks/useAuth";
import ServiceThumbnail from "@/features/mentorship/components/shared/ServiceThumbnail";
import { useMyCollegeMentorIds } from "@/features/mentorship/hooks/useMyCollegeMentorIds";
import { buildLoginRedirectUrl } from "@/shared/utils/safeRedirect";
import {
    MentorIdentity,
    MentoringStats,
    MentoringExperienceCard,
    EarnedBadgesPreview,
} from "@/features/mentorship/components/senior-mentor/sidebar";

type LoadStatus = "loading" | "success" | "error";

function displayLabel(value: string): string {
    return value
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (character) => character.toUpperCase());
}

export default function SeniorMentorPublicProfilePage() {
    const params = useParams<{ mentorId: string }>();
    const mentorId = typeof params.mentorId === "string" ? params.mentorId : "";
    const router = useRouter();
    const { user } = useAuth();
    const [profile, setProfile] = useState<PublicSeniorMentor | null>(null);
    const [profileStatus, setProfileStatus] = useState<LoadStatus>("loading");
    const [profileNotFound, setProfileNotFound] = useState(false);
    const [profileError, setProfileError] = useState("");
    const [sessions, setSessions] = useState<SeniorDiscoverySession[]>([]);
    const [sessionsStatus, setSessionsStatus] = useState<LoadStatus>("loading");
    const [sessionsError, setSessionsError] = useState("");
    const [activeCategory, setActiveCategory] = useState("All");

    // Owner khud ki public page khole to usse apni College Mentor profile par bhejo.
    // URL ka mentorId mere College Mentor ids mein ho, ya profile.userId == meri userId.
    const myCollegeMentorIds = useMyCollegeMentorIds(Boolean(user?.userId));
    useEffect(() => {
        if (!user?.userId || !mentorId) return;
        const isOwnProfile =
            myCollegeMentorIds.has(String(mentorId)) ||
            (!!profile?.userId && String(profile.userId) === String(user.userId));
        if (isOwnProfile) {
            router.replace(`/mentorship/senior-mentor-profile/${user.userId}`);
        }
    }, [myCollegeMentorIds, profile?.userId, user?.userId, mentorId, router]);

    const loadProfile = useCallback(async () => {
        setProfileStatus("loading");
        setProfileError("");
        setProfileNotFound(false);
        try {
            const result = await MentorService.getPublicSeniorMentor(mentorId);
            if (!result) {
                setProfile(null);
                setProfileNotFound(true);
            } else {
                setProfile(result);
            }
            setProfileStatus("success");
        } catch (error) {
            setProfileError(error instanceof Error ? error.message : "Failed to load this mentor profile.");
            setProfileStatus("error");
        }
    }, [mentorId]);

    const loadSessions = useCallback(async () => {
        setSessionsStatus("loading");
        setSessionsError("");
        try {
            const response = await SeniorSessionService.getDiscoverySessionsByMentor(mentorId);
            const eligibleSessions = response.filter(
                (session) =>
                    session.mentorId === mentorId &&
                    session.sessionType === "one_to_one" &&
                    session.status !== "cancelled"
            );
            // NOTE: Services ko mentor ki availability se filter NAHI karte.
            // Mentor ne availability set ki ho ya na ho, uski saari active
            // one-to-one services dikhni chahiye. Slot selection calendar step
            // (/book page) mein hota hai, wahan "no availability" message aata hai.
            setSessions(eligibleSessions);
            setSessionsStatus("success");
        } catch (error) {
            setSessionsError(error instanceof Error ? error.message : "Failed to load available sessions.");
            setSessionsStatus("error");
        }
    }, [mentorId]);

    useEffect(() => {
        if (!mentorId) return;
        void loadProfile();
        void loadSessions();
    }, [mentorId, loadProfile, loadSessions]);

    const categories = useMemo(
        () => Array.from(new Set(sessions.map((session) => session.category?.trim()).filter(
            (category): category is string => Boolean(category)
        ))),
        [sessions]
    );
    const visibleSessions = useMemo(
        () => activeCategory === "All"
            ? sessions
            : sessions.filter((session) => session.category?.trim() === activeCategory),
        [activeCategory, sessions]
    );

    if (profileNotFound) {
        return (
            <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FAF9F6] px-6 text-center">
                <GlobalStyles />
                <h1 className="text-2xl font-bold text-[#2d2015]">Mentor not found</h1>
                <p className="text-sm text-[#8b7355]">This mentor is unavailable or is no longer approved.</p>
                <button
                    type="button"
                    onClick={() => router.push("/mentorship")}
                    className="rounded-xl bg-[#4a3728] px-5 py-3 text-sm font-bold text-white"
                >
                    Back to mentorship
                </button>
            </main>
        );
    }

    return (
        <div className="min-h-screen w-full overflow-x-hidden bg-[#FAF9F6] pb-24 text-[#4a3728] lg:pb-16">
            <GlobalStyles />
            <Navigation currentUserId={user?.userId} activeTimezone="IST (UTC+5:30)" />
            <main className="mx-auto w-full max-w-7xl px-4 pt-20 sm:px-6 sm:pt-24 lg:px-8">
                <button
                    type="button"
                    onClick={() => router.push("/mentorship")}
                    className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-[#756657] transition hover:text-[#4a3728] sm:mb-6"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to mentorship
                </button>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start lg:gap-8">
                    <aside className="min-w-0 space-y-5 lg:sticky lg:top-24">
                        {profileStatus === "loading" && (
                            <div className="space-y-4 animate-pulse">
                                <div className="rounded-3xl border border-[#ece7e2] bg-white p-6 sm:p-8">
                                    <div className="mx-auto h-24 w-24 rounded-full bg-[#eee5dc]" />
                                    <div className="mx-auto mt-5 h-5 w-40 rounded bg-[#eee5dc]" />
                                </div>
                                <div className="h-44 rounded-3xl border border-[#ece7e2] bg-white p-6" />
                            </div>
                        )}
                        {profileStatus === "error" && (
                            <div className="rounded-3xl border border-red-200 bg-white p-6 text-center">
                                <p className="break-words text-sm text-red-700">{profileError}</p>
                                <button
                                    type="button"
                                    onClick={() => void loadProfile()}
                                    className="mt-4 rounded-xl bg-[#4a3728] px-5 py-2 text-sm font-bold text-white"
                                >
                                    Retry profile
                                </button>
                            </div>
                        )}
                        {profileStatus === "success" && profile && (
                            <>
                                {/* 1. Mentor Identity */}
                                <MentorIdentity profile={profile} />

                                {/* 2. Credibility & Metrics */}
                                <MentoringStats
                                    stats={profile.stats}
                                    sessionsCount={profile.sessionsCount}
                                />

                                {/* 3. Current Rank & XP Preview */}
                                <MentoringExperienceCard
                                    mentorId={mentorId}
                                    initialRank={profile.rank}
                                    initialXP={profile.stats?.xp}
                                />

                                {/* 4. Earned Badges Preview */}
                                <EarnedBadgesPreview mentorId={mentorId} />
                            </>
                        )}
                    </aside>

                    <section className="min-w-0">
                        <div className="mb-4 sm:mb-5">
                            <h2 className="text-xl font-bold text-[#2d2015] sm:text-2xl">Available Services</h2>
                            <p className="mt-1 text-sm text-[#8b7355]">Choose a one-to-one session to see available dates and times.</p>
                        </div>

                        {sessionsStatus === "loading" && (
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                {[0, 1].map((item) => (
                                    <div key={item} className="h-72 animate-pulse rounded-2xl bg-white shadow-sm" />
                                ))}
                            </div>
                        )}
                        {sessionsStatus === "error" && (
                            <div className="rounded-2xl border border-red-200 bg-white p-6 text-center">
                                <p className="break-words text-sm text-red-700">{sessionsError}</p>
                                <button
                                    type="button"
                                    onClick={() => void loadSessions()}
                                    className="mt-4 rounded-xl bg-[#4a3728] px-5 py-2 text-sm font-bold text-white"
                                >
                                    Retry sessions
                                </button>
                            </div>
                        )}
                        {sessionsStatus === "success" && sessions.length === 0 && (
                            <div className="rounded-2xl border border-[#ece7e2] bg-white p-8 text-center">
                                <p className="font-semibold text-[#4a3728]">No sessions available yet</p>
                            </div>
                        )}
                        {sessionsStatus === "success" && sessions.length > 0 && (
                            <>
                                {categories.length > 0 && (
                                    <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mb-5 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                                        {["All", ...categories].map((category) => (
                                            <button
                                                key={category}
                                                type="button"
                                                onClick={() => setActiveCategory(category)}
                                                className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition ${
                                                    activeCategory === category
                                                        ? "bg-[#4a3728] text-white"
                                                        : "border border-[#e2d5c8] bg-white text-[#6b5643]"
                                                }`}
                                            >
                                                {category === "All" ? category : displayLabel(category)}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                {visibleSessions.length === 0 ? (
                                    <div className="rounded-2xl border border-[#ece7e2] bg-white p-8 text-center text-sm text-[#8b7355]">
                                        No sessions in this category.
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
                                        {visibleSessions.map((session) => (
                                            <article
                                                key={session.sessionId}
                                                className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#ece7e2] bg-white shadow-sm"
                                            >
                                                <div className="group relative aspect-video w-full overflow-hidden bg-[#f4ece1]">
                                                    <ServiceThumbnail
                                                        src={session.thumbnailImage}
                                                        alt={session.title}
                                                        label={displayLabel(session.sessionType)}
                                                    />
                                                </div>
                                                <div className="flex flex-1 flex-col p-4 sm:p-5">
                                                    <div className="mb-3 flex items-center justify-between gap-3">
                                                        <span className="rounded-full bg-[#f6efe8] px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-[#6b5643]">
                                                            {displayLabel(session.sessionType)}
                                                        </span>
                                                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#8b7355]">
                                                            <Clock className="h-3.5 w-3.5" />
                                                            {session.duration} min
                                                        </span>
                                                    </div>
                                                    <h3 className="break-words text-base font-bold text-[#2d2015] sm:text-lg">
                                                        {session.title}
                                                    </h3>
                                                    {session.description && (
                                                        <p className="mt-2 line-clamp-3 whitespace-pre-line break-words text-sm leading-relaxed text-[#756657]">
                                                            {session.description}
                                                        </p>
                                                    )}
                                                    <div className="mt-auto pt-5">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                const bookPath = `/mentorship/senior-service/${encodeURIComponent(session.sessionId)}/book`;
                                                                // Services sabko dikhti hain, par booking ke liye login zaroori hai.
                                                                // Logged-out user ko login par bhejo; login ke baad wapas isi service ke book page par aayega.
                                                                // (AuthService se sync check, taaki hook state load hone se pehle bhi sahi chale)
                                                                if (!AuthService.isAuthenticated()) {
                                                                    router.push(buildLoginRedirectUrl(bookPath));
                                                                    return;
                                                                }
                                                                router.push(bookPath);
                                                            }}
                                                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#4a3728] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#38291e]"
                                                        >
                                                            <Calendar className="h-4 w-4" />
                                                            Book
                                                        </button>
                                                    </div>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </section>
                </div>
            </main>
        </div>
    );
}