"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Star, ThumbsUp, ThumbsDown, CheckCircle2, MessageSquare, ChevronLeft, ChevronRight } from "lucide-react";
import SeniorReviewService, {
  SeniorMentorReview,
  SeniorReviewStats,
  SeniorReviewSort,
  SeniorReviewReaction,
  SENIOR_TAG_LABELS,
  SeniorReviewTag,
} from "@/lib/api/seniorReview.service";
import { useAuth } from "@/features/auth/hooks/useAuth";

interface SeniorReviewsSectionProps {
  seniorMentorId: string;
}

const PAGE_SIZE = 10;

const COLORS = {
  ink: "#4a3728",
  accent: "#7a5c3e",
  hairline: "#e0d8cf",
  wash: "#f6ede8",
  softWash: "#fbf7f3",
  gold: "#c9932a",
  muted: "#8a7a6a",
  chip: "#f3ece4",
  border: "#e0d8cf",
  dark: "#4a3728",
  mid: "#7a5c3e",
  surface: "#ffffff",
};

const SORT_OPTIONS: { value: SeniorReviewSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "helpful", label: "Most helpful" },
  { value: "highest", label: "Highest rated" },
  { value: "lowest", label: "Lowest rated" },
];

const formatRelativeDate = (dateStr?: string): string => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "1 day ago";
  if (diffDays < 7) return `${diffDays} days ago`;
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks === 1) return "1 week ago";
  if (diffWeeks < 5) return `${diffWeeks} weeks ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths <= 1) return "1 month ago";
  return `${diffMonths} months ago`;
};

const getMenteeName = (review: SeniorMentorReview): string => {
  const mentee = review.mentee;
  if (!mentee) return "Student";
  const combined = `${mentee.firstName ?? ""} ${mentee.lastName ?? ""}`.trim();
  return combined || mentee.fullName || mentee.name || "Student";
};

export default function SeniorReviewsSection({
  seniorMentorId,
}: SeniorReviewsSectionProps) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<SeniorMentorReview[]>([]);
  const [stats, setStats] = useState<SeniorReviewStats | null>(null);
  const [loading, setLoading] = useState<boolean>(!!seniorMentorId);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [sort, setSort] = useState<SeniorReviewSort>("newest");
  const [userReactions, setUserReactions] = useState<Record<string, SeniorReviewReaction>>({});
  const [reactingIds, setReactingIds] = useState<Record<string, boolean>>({});

  const loadReviews = useCallback(async () => {
    if (!seniorMentorId) {
      setReviews([]);
      setStats(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [reviewsRes, statsRes, reactionsRes] = await Promise.all([
        SeniorReviewService.getSeniorMentorReviews(seniorMentorId, page, PAGE_SIZE, sort),
        SeniorReviewService.getReviewStats(seniorMentorId),
        user?.userId
          ? SeniorReviewService.getMyReviewReactions(seniorMentorId)
          : Promise.resolve({} as Record<string, SeniorReviewReaction>),
      ]);

      setReviews(reviewsRes?.data ?? []);
      setTotalPages(reviewsRes?.pagination?.totalPages || 1);
      setStats(statsRes ?? null);
      setUserReactions(reactionsRes ?? {});
    } catch (err) {
      console.error("Failed to load senior mentor reviews:", err);
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [seniorMentorId, page, sort, user?.userId]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleReaction = async (review: SeniorMentorReview, type: SeniorReviewReaction) => {
    const revId = review.reviewId || review.id || review._id;
    if (!revId || !user?.userId) return;

    setReactingIds((prev) => ({ ...prev, [revId]: true }));
    try {
      const result = await SeniorReviewService.reactToReview(revId, type);
      setUserReactions((prev) => {
        const next = { ...prev };
        if (result.userReaction) {
          next[revId] = result.userReaction;
        } else {
          delete next[revId];
        }
        return next;
      });

      setReviews((prev) =>
        prev.map((r) =>
          (r.reviewId || r.id || r._id) === revId
            ? {
                ...r,
                helpfulCount: result.helpfulCount,
                notHelpfulCount: result.notHelpfulCount,
              }
            : r
        )
      );
    } catch (err) {
      console.error("Failed to toggle reaction:", err);
    } finally {
      setReactingIds((prev) => ({ ...prev, [revId]: false }));
    }
  };

  const totalReviews = stats?.totalReviews ?? 0;
  const averageRating = stats?.averageRating ?? 0;
  const distribution = stats?.distribution ?? { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  return (
    <div
      className="rounded-3xl p-6 sm:p-8 bg-white border shadow-sm transition-all"
      style={{ borderColor: COLORS.border }}
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold" style={{ color: COLORS.dark }}>
            Ratings &amp; Reviews
          </h2>
          <p className="text-xs sm:text-sm mt-0.5" style={{ color: COLORS.muted }}>
            Real feedback from juniors and mentees
          </p>
        </div>

        {totalReviews > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold" style={{ color: COLORS.muted }}>
              Sort by:
            </span>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as SeniorReviewSort);
                setPage(1);
              }}
              className="text-xs font-semibold px-3 py-1.5 rounded-xl border bg-white outline-none cursor-pointer"
              style={{ borderColor: COLORS.hairline, color: COLORS.dark }}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading && (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <div
            className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
            style={{ borderColor: COLORS.accent, borderTopColor: "transparent" }}
          />
          <span className="text-xs" style={{ color: COLORS.muted }}>
            Loading reviews...
          </span>
        </div>
      )}

      {!loading && totalReviews === 0 && (
        <div className="text-center py-12 px-4 rounded-2xl bg-[#faf6f2] border border-[#f0e8de]">
          <p className="text-sm font-semibold" style={{ color: COLORS.dark }}>
            No reviews yet
          </p>
          <p className="text-xs mt-1" style={{ color: COLORS.muted }}>
            Completed sessions will display reviews here once juniors leave their feedback.
          </p>
        </div>
      )}

      {!loading && totalReviews > 0 && (
        <>
          {/* Rating Summary Card */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center p-6 rounded-2xl mb-8 bg-[#faf6f2] border border-[#f0e8de]">
            <div className="md:col-span-4 text-center md:border-r md:pr-6 border-[#e8ded3]">
              <div
                className="text-5xl font-black tracking-tight"
                style={{ color: COLORS.dark }}
              >
                {averageRating.toFixed(1)}
              </div>
              <div className="flex gap-1 justify-center my-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className="w-5 h-5"
                    style={{
                      color:
                        star <= Math.round(averageRating)
                          ? COLORS.gold
                          : COLORS.hairline,
                      fill:
                        star <= Math.round(averageRating)
                          ? COLORS.gold
                          : "transparent",
                    }}
                  />
                ))}
              </div>
              <span className="text-xs font-semibold" style={{ color: COLORS.muted }}>
                Based on {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
              </span>
            </div>

            {/* Distribution bars */}
            <div className="md:col-span-8 space-y-1.5">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = distribution[stars as keyof typeof distribution] || 0;
                const percentage =
                  totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                return (
                  <div key={stars} className="flex items-center gap-3 text-xs">
                    <span
                      className="w-12 font-semibold text-right"
                      style={{ color: COLORS.dark }}
                    >
                      {stars} ★
                    </span>
                    <div
                      className="flex-1 h-2 rounded-full overflow-hidden bg-[#e8ded3]"
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: COLORS.gold,
                        }}
                      />
                    </div>
                    <span
                      className="w-12 text-left font-medium"
                      style={{ color: COLORS.muted }}
                    >
                      {count} ({percentage}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Reviews List */}
          <div className="space-y-4">
            {reviews.map((r, idx) => {
              const reviewId = r.reviewId || r.id || r._id || String(idx);
              const menteeName = getMenteeName(r);
              const userReaction = userReactions[reviewId];
              const isReacting = reactingIds[reviewId];

              return (
                <div
                  key={reviewId}
                  className="rounded-2xl p-5 border transition-all hover:shadow-sm"
                  style={{
                    backgroundColor: COLORS.surface,
                    borderColor: COLORS.hairline,
                  }}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm text-white shrink-0 overflow-hidden"
                        style={{ backgroundColor: COLORS.accent }}
                      >
                        {r.mentee?.profilePic ? (
                          <img
                            src={r.mentee.profilePic}
                            alt={menteeName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          menteeName.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="font-bold text-sm"
                            style={{ color: COLORS.dark }}
                          >
                            {menteeName}
                          </span>
                          {r.isVerified && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803d] bg-[#f0fdf4] px-2 py-0.5 rounded-full border border-[#bbf7d0]">
                              <CheckCircle2 className="w-3 h-3" />
                              Verified Session
                            </span>
                          )}
                        </div>
                        <span className="text-xs" style={{ color: COLORS.muted }}>
                          {formatRelativeDate(r.createdAt)}
                          {r.session?.title ? ` • ${r.session.title}` : ""}
                        </span>
                      </div>
                    </div>

                    {/* Star row */}
                    <div className="flex gap-0.5 shrink-0">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className="w-3.5 h-3.5"
                          style={{
                            color: s <= r.rating ? COLORS.gold : COLORS.hairline,
                            fill: s <= r.rating ? COLORS.gold : "transparent",
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Comment */}
                  <p
                    className="text-sm leading-relaxed mb-3"
                    style={{ color: COLORS.dark }}
                  >
                    {r.comment}
                  </p>

                  {/* Tags */}
                  {r.tags && r.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {r.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] font-medium px-2.5 py-0.5 rounded-full"
                          style={{
                            backgroundColor: COLORS.chip,
                            color: COLORS.accent,
                          }}
                        >
                          {SENIOR_TAG_LABELS[tag as SeniorReviewTag] || tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Senior Mentor Response if present */}
                  {r.seniorMentorResponse?.comment && (
                    <div className="mt-3 p-3.5 rounded-xl bg-[#faf6f2] border border-[#f0e8de] text-xs">
                      <div className="flex items-center gap-1.5 font-bold mb-1" style={{ color: COLORS.dark }}>
                        <MessageSquare className="w-3.5 h-3.5 text-[#7a5c3e]" />
                        Senior Mentor Response
                        <span className="text-[10px] font-normal text-[#8a7a6a]">
                          {formatRelativeDate(r.seniorMentorResponse.respondedAt)}
                        </span>
                      </div>
                      <p style={{ color: COLORS.dark }}>
                        {r.seniorMentorResponse.comment}
                      </p>
                    </div>
                  )}

                  {/* Helpful / Not helpful reactions */}
                  <div className="flex items-center justify-between pt-3 mt-2 border-t border-[#f0e8de]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleReaction(r, "like")}
                        disabled={isReacting || !user?.userId}
                        title={user?.userId ? "Helpful" : "Sign in to react"}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-all"
                        style={{
                          backgroundColor:
                            userReaction === "like" ? COLORS.ink : "transparent",
                          color: userReaction === "like" ? "#fff" : COLORS.muted,
                          border: `1px solid ${
                            userReaction === "like" ? COLORS.ink : COLORS.hairline
                          }`,
                        }}
                      >
                        <ThumbsUp className="w-3 h-3" />
                        <span>{r.helpfulCount || 0}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReaction(r, "dislike")}
                        disabled={isReacting || !user?.userId}
                        title={user?.userId ? "Not helpful" : "Sign in to react"}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-all"
                        style={{
                          backgroundColor:
                            userReaction === "dislike" ? COLORS.ink : "transparent",
                          color: userReaction === "dislike" ? "#fff" : COLORS.muted,
                          border: `1px solid ${
                            userReaction === "dislike" ? COLORS.ink : COLORS.hairline
                          }`,
                        }}
                      >
                        <ThumbsDown className="w-3 h-3" />
                        <span>{r.notHelpfulCount || 0}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-6">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-2 rounded-xl border transition-colors disabled:opacity-40"
                style={{ borderColor: COLORS.hairline, color: COLORS.dark }}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-semibold" style={{ color: COLORS.dark }}>
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-2 rounded-xl border transition-colors disabled:opacity-40"
                style={{ borderColor: COLORS.hairline, color: COLORS.dark }}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
