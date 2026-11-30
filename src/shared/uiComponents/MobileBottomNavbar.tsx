"use client";
// src/shared/uiComponents/MobileBottomNavbar.tsx
import React, { memo, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HOME_PATH, isFeatureEnabled } from "@/config/launch";
import { NetworkNotificationBadge } from "@/features/networks/components/notifications/NetworkNotificationBadge";
import { RESUME_APP_URL, RESUME_ICON_PATH } from "@/config/resume";

interface MobileBottomNavbarProps {
  currentUserId?: string;
  userRole?: string;
}

export const MobileBottomNavbar = memo(function MobileBottomNavbar({
  currentUserId,
  userRole,
}: MobileBottomNavbarProps) {
  const pathname = usePathname();

  // Scroll-shrink: page neeche scroll karo (content upar jaye) to bar chhota (sirf icons),
  // upar scroll karo ya page ke top par pahucho to wapas poora bar.
  const [compact, setCompact] = useState(false);
  const lastTop = useRef(new WeakMap<object, number>());

  useEffect(() => {
    const DELTA = 6; // itne px se kam hilne par ignore (jitter na ho)
    const TOP_ZONE = 24; // top ke itne paas hamesha poora bar

    const onScroll = (e: Event) => {
      const target = e.target as Document | HTMLElement | null;
      if (!target) return;

      let top = 0;
      if (target === document || (target as Document).nodeType === 9) {
        top = window.scrollY || document.documentElement.scrollTop || 0;
      } else {
        const el = target as HTMLElement;
        // Sirf badi main scroll areas (dashboard <main>): chhote inner lists/sidebar/modals ignore
        if (el.closest?.("aside, [role='dialog'], [data-no-nav-shrink]")) return;
        if (el.clientHeight < window.innerHeight * 0.5) return;
        top = el.scrollTop;
      }

      const prev = lastTop.current.get(target) ?? 0;
      const diff = top - prev;
      if (Math.abs(diff) < DELTA && top > TOP_ZONE) return;
      lastTop.current.set(target, top);

      if (top <= TOP_ZONE) setCompact(false);
      else if (diff > 0) setCompact(true);
      else if (diff < 0) setCompact(false);
    };

    // scroll event bubble nahi hota, isliye capture=true: har scroll container pakda jata hai
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", onScroll, true);
  }, []);

  // Page badalne par wapas poora bar
  useEffect(() => {
    setCompact(false);
  }, [pathname]);

  // Mentorship route: admin vs normal user
  const mentorshipHref =
    userRole === "admin"
      ? "/mentorship/admin"
      : currentUserId && currentUserId !== "undefined"
        ? `/mentorship/${currentUserId}`
        : "/mentorship";

  // Network route
  const networkHref =
    currentUserId && currentUserId !== "undefined"
      ? `/profile/network/${currentUserId}`
      : "/profile/network";

  const tabs = [
    {
      id: "home",
      label: "Home",
      href: HOME_PATH,
      isActive:
        pathname === "/dashboard" || pathname === "/" || pathname === HOME_PATH,
      icon: (isActive: boolean) => (
        <svg
          className="w-[22px] h-[22px]"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={isActive ? 2.3 : 1.8}
            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
          />
        </svg>
      ),
      badge: null,
      enabled: isFeatureEnabled("dashboard"),
    },
    {
      id: "network",
      label: "Network",
      href: networkHref,
      isActive: Boolean(
        pathname?.startsWith("/profile/network") ||
        pathname?.startsWith("/network")
      ),
      icon: (isActive: boolean) => (
        <svg
          className="w-[22px] h-[22px]"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={isActive ? 2.3 : 1.8}
            d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
          />
        </svg>
      ),
      badge: <NetworkNotificationBadge />,
      enabled: isFeatureEnabled("network"),
    },
    {
      id: "study",
      label: "Study",
      href: "/study/groups",
      isActive: Boolean(pathname?.startsWith("/study")),
      icon: (isActive: boolean) => (
        <svg
          className="w-[22px] h-[22px]"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={isActive ? 2.3 : 1.8}
            d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
          />
        </svg>
      ),
      badge: null,
      enabled: isFeatureEnabled("study"),
    },
    {
      id: "mentorship",
      label: "Mentorship",
      href: mentorshipHref,
      isActive: Boolean(pathname?.startsWith("/mentorship")),
      icon: (isActive: boolean) => (
        <svg
          className="w-[22px] h-[22px]"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={isActive ? 2.3 : 1.8}
            d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
          />
        </svg>
      ),
      badge: null,
      enabled: isFeatureEnabled("mentorship"),
    },
    {
      id: "jobs",
      label: "Jobs",
      href: "/job/jobs",
      isActive: Boolean(pathname?.startsWith("/job")),
      icon: (isActive: boolean) => (
        <svg
          className="w-[22px] h-[22px]"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={isActive ? 2.3 : 1.8}
            d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      ),
      badge: null,
      enabled: isFeatureEnabled("jobs"),
    },
    {
      id: "resume",
      label: "Resume",
      href: RESUME_APP_URL,
      external: true,
      isActive: false,
      icon: (isActive: boolean) => (
        <svg
          className="w-[22px] h-[22px]"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d={RESUME_ICON_PATH}
          />
        </svg>
      ),
      badge: null,
      enabled: isFeatureEnabled("resume"),
    },
  ];

  const visibleTabs = tabs.filter((t) => t.enabled);

  return (
    // Floating pill navbar: screen ke edges se chipka nahi, neeche center me.
    // Scroll down par width + height dono shrink (sirf icons), scroll up par wapas poora.
    <nav
      aria-label="Mobile Bottom Navigation"
      data-compact={compact}
      className="fixed bottom-0 left-0 right-0 z-50 lg:hidden flex justify-center px-3 pointer-events-none"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 0.5rem)" }}
    >
      <div
        className={`pointer-events-auto flex items-stretch w-full px-1.5 rounded-full bg-[#FAF6F0]/95 backdrop-blur-xl border border-[#E5D9CE] shadow-[0_6px_24px_rgba(74,55,40,0.16)] transition-[height,max-width] duration-300 ease-out motion-reduce:transition-none ${
          compact ? "h-10" : "h-14"
        }`}
        style={{
          maxWidth: compact ? `${visibleTabs.length * 3 + 1}rem` : "24rem",
        }}
      >
        {visibleTabs.map((tab) => (
          <Link
            key={tab.id}
            href={tab.href}
            target={tab.external ? "_blank" : undefined}
            rel={tab.external ? "noopener noreferrer" : undefined}
            aria-label={tab.label}
            className="group relative flex-1 min-w-0 flex flex-col items-center justify-center h-full py-1 text-center select-none transition-transform duration-150 active:scale-95"
          >
            {/* Icon with active badge & pill background */}
            <div
              className={`relative flex items-center justify-center rounded-xl transition-all duration-200 ${
                compact ? "p-1" : "p-1.5"
              } ${
                tab.isActive
                  ? "bg-[#4a3728] text-[#FAF6F0] shadow-sm scale-105"
                  : "text-[#4a3728]/70 hover:text-[#4a3728] hover:bg-[#EFE3D8]/60"
              }`}
            >
              {tab.icon(tab.isActive)}
              {tab.badge && (
                <span className="absolute -top-1 -right-2 flex items-center justify-center pointer-events-none">
                  {tab.badge}
                </span>
              )}
            </div>

            {/* Tab Label */}
            <span
              className={`text-[10px] tracking-tight leading-none whitespace-nowrap overflow-hidden transition-all duration-300 ${
                compact ? "max-h-0 opacity-0 mt-0" : "max-h-4 opacity-100 mt-0.5"
              } ${
                tab.isActive
                  ? "font-bold text-[#4a3728]"
                  : "font-medium text-[#7a6a5a] group-hover:text-[#4a3728]"
              }`}
            >
              {tab.label}
            </span>
          </Link>
        ))}
      </div>
    </nav>
  );
});

export default MobileBottomNavbar;
