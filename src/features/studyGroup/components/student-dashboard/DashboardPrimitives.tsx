"use client";

import React from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";

export function SectionCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-[#e0d8cf]/90 bg-white/95 p-4 sm:p-5 shadow-[0_2px_14px_-4px_rgba(74,55,40,0.08)] transition-shadow duration-200 hover:shadow-[0_6px_24px_-6px_rgba(74,55,40,0.12)] ${className}`}
    >
      {children}
    </section>
  );
}

export function SectionHeader({
  title,
  subtitle,
  icon,
  action,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        {icon && (
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#f6ede8] to-[#efe3d5] text-[#4a3728] border border-[#d4a574]/30">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#4a3728] truncate">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-[#8b6f47] truncate">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}

export function SectionErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-red-200/80 bg-red-50/70 px-4 py-6 text-center">
      <AlertCircle className="mb-2 h-6 w-6 text-red-500" />
      <p className="text-sm font-medium text-red-800">Unable to load data</p>
      <p className="mt-0.5 text-xs text-red-600 max-w-md">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function SectionEmptyState({
  icon,
  title,
  description,
  ctaLabel,
  ctaHref,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  ctaLabel?: string;
  ctaHref?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#d4a574]/50 bg-[#faf8f5]/80 px-4 py-8 text-center">
      <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-[#f5eee4] text-[#8b6f47]">
        {icon}
      </div>
      <p className="text-sm font-semibold text-[#4a3728]">{title}</p>
      <p className="mt-1 max-w-sm text-xs text-[#8b6f47]">{description}</p>
      {ctaLabel && ctaHref && (
        <Link
          href={ctaHref}
          className="mt-3.5 inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#4a3728] to-[#8b6f47] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
        >
          {ctaLabel}
        </Link>
      )}
    </div>
  );
}

export function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-12 w-full rounded-xl bg-[#f2ebe2]"
        />
      ))}
    </div>
  );
}

export function formatHours(hours: number | null | undefined): string {
  if (hours === null || hours === undefined || Number.isNaN(hours)) return "0h";
  if (hours === 0) return "0h";
  if (hours < 0.1) {
    const mins = Math.max(1, Math.round(hours * 60));
    return `${mins}m`;
  }
  return `${hours.toFixed(1)}h`;
}

export function formatMinutesOrHours(minutes?: number, hours?: number, seconds?: number): string {
  if (typeof hours === "number" && hours >= 1) {
    const wholeH = Math.floor(hours);
    const remM = Math.round((hours - wholeH) * 60);
    return remM > 0 ? `${wholeH}h ${remM}m` : `${wholeH}h`;
  }
  if (typeof minutes === "number" && minutes > 0) {
    if (minutes >= 60) {
      const h = Math.floor(minutes / 60);
      const m = Math.round(minutes % 60);
      return m > 0 ? `${h}h ${m}m` : `${h}h`;
    }
    return `${Math.round(minutes)}m`;
  }
  if (typeof seconds === "number" && seconds > 0) {
    const m = Math.round(seconds / 60);
    if (m >= 60) {
      const h = Math.floor(m / 60);
      const rem = m % 60;
      return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
    }
    return `${Math.max(1, m)}m`;
  }
  return "0m";
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
