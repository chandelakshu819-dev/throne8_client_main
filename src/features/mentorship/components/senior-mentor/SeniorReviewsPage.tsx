"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Star,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Send,
  Trash2,
  Flag,
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import SeniorReviewService, {
  SeniorMentorReview,
  SeniorReviewStats,
  SeniorReviewSort,
  SeniorReviewReaction,
  SENIOR_TAG_LABELS,
  SeniorReviewTag,
} from "@/lib/api/seniorReview.service";
import type { SeniorMentorApplication } from "@/lib/api/seniorMentorApplication.service";

interface SeniorReviewsPageProps {
  seniorData: SeniorMentorApplication;
}

const COLORS = {
  ink: "#4a3728",
  accent: "#7a5c3e",
  hairline: "#e0d8cf",
  wash: "#f6ede8",
  softWash: "#fbf7f3",
  gold: "#c9932a",
  muted: "#8a7a6a",
  chip: "#f3ece4",
  danger: "#dc2626",
};

export default function SeniorReviewsPage({ seniorData }: SeniorReviewsPageProps) {
  const [reviews, setReviews] = useState<SeniorMentorReview[]>([]);
  const [stats, setStats] = useState<SeniorReviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState<SeniorReviewSort>("newest");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Replying state
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);

  // Reporting modal state
  const [reportingReviewId, setReportingReviewId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<string>("spam");
  const [reportNote, setReportNote] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);

  // Toast / feedback message
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadData = useCallback(async () => {
    const identifier = seniorData.userId || seniorData.seniorMentorId || seniorData.applicationId;
    if (!identifier) return;

    setLoading(true);
    try {
      const [reviewsRes, statsRes] = await Promise.all([
        SeniorReviewService.getSeniorMentorReviews(identifier, page, 10, sort),
        SeniorReviewService.getReviewStats(identifier),
      ]);

      setReviews(reviewsRes?.data ?? []);
      setTotalPages(reviewsRes?.pagination?.totalPages || 1);
      setStats(statsRes ?? null);
    } catch (err) {
      console.error("Failed to load senior mentor reviews:", err);
      showToast("Unable to load reviews. Please refresh.");
    } finally {
      setLoading(false);
    }
  }, [seniorData.userId, seniorData.seniorMentorId, seniorData.applicationId, page, sort]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSendReply = async (reviewId: string) => {
    if (!replyText.trim() || replyText.trim().length < 10) {
      showToast("Reply must be at least 10 characters.");
      return;
    }
    setSubmittingReply(true);
    try {
      await SeniorReviewService.replyToReview(reviewId, replyText.trim());
      showToast("Reply posted successfully!");
      setReplyingToId(null);
      setReplyText("");
      loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || err?.message || "Failed to post reply.");
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleDeleteReply = async (reviewId: string) => {
    if (!confirm("Are you sure you want to remove your reply?")) return;
    try {
      await SeniorReviewService.deleteReviewReply(reviewId);
      showToast("Reply removed.");
      loadData();
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to remove reply.");
    }
  };

  const handleReport = async () => {
    if (!reportingReviewId) return;
    setSubmittingReport(true);
    try {
      await SeniorReviewService.reportReview(
        reportingReviewId,
        reportReason,
        reportNote.trim() || undefined
      );
      setReportSuccess(true);
      showToast("Review reported for administrator moderation.");
      setTimeout(() => {
        setReportingReviewId(null);
        setReportSuccess(false);
        setReportNote("");
        loadData();
      }, 1500);
    } catch (err: any) {
      showToast(
        err?.response?.data?.message || err?.message || "Failed to report review."
      );
    } finally {
      setSubmittingReport(false);
    }
  };

  const totalReviews = stats?.totalReviews ?? 0;
  const averageRating = stats?.averageRating ?? 0;
  const distribution = stats?.distribution ?? { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#4a3728] text-white px-5 py-3 rounded-2xl shadow-xl text-sm font-semibold flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#c9932a]" />
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold" style={{ color: COLORS.ink }}>
            Reviews &amp; Ratings
          </h1>
          <p className="text-sm mt-1" style={{ color: COLORS.muted }}>
            Manage feedback and student reviews received for your Senior Sessions
          </p>
        </div>

        {totalReviews > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold" style={{ color: COLORS.muted }}>
              Sort:
            </span>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as SeniorReviewSort);
                setPage(1);
              }}
              className="text-xs font-semibold px-3 py-2 rounded-xl border bg-white outline-none cursor-pointer"
              style={{ borderColor: COLORS.hairline, color: COLORS.ink }}
            >
              <option value="newest">Newest first</option>
              <option value="helpful">Most helpful</option>
              <option value="highest">Highest rated</option>
              <option value="lowest">Lowest rated</option>
            </select>
          </div>
        )}
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center p-6 sm:p-8 rounded-3xl mb-8 bg-white border shadow-sm" style={{ borderColor: COLORS.hairline }}>
        <div className="md:col-span-4 text-center md:border-r md:pr-8" style={{ borderColor: COLORS.hairline }}>
          <div className="text-5xl font-black" style={{ color: COLORS.ink }}>
            {averageRating.toFixed(1)}
          </div>
          <div className="flex justify-center gap-1 my-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className="w-5 h-5"
                style={{
                  color: star <= Math.round(averageRating) ? COLORS.gold : COLORS.hairline,
                  fill: star <= Math.round(averageRating) ? COLORS.gold : "transparent",
                }}
              />
            ))}
          </div>
          <span className="text-xs font-semibold" style={{ color: COLORS.muted }}>
            {totalReviews} Total {totalReviews === 1 ? "Review" : "Reviews"}
          </span>
        </div>

        {/* Breakdown */}
        <div className="md:col-span-8 space-y-2">
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = distribution[stars as keyof typeof distribution] || 0;
            const percentage = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
            return (
              <div key={stars} className="flex items-center gap-3 text-xs">
                <span className="w-12 font-bold text-right" style={{ color: COLORS.ink }}>
                  {stars} ★
                </span>
                <div className="flex-1 h-2 rounded-full overflow-hidden bg-[#e8ded3]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${percentage}%`, backgroundColor: COLORS.gold }}
                  />
                </div>
                <span className="w-14 text-left font-medium" style={{ color: COLORS.muted }}>
                  {count} ({percentage}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="w-8 h-8 animate-spin" style={{ color: COLORS.accent }} />
          <span className="text-sm" style={{ color: COLORS.muted }}>
            Loading reviews...
          </span>
        </div>
      )}

      {/* Empty State */}
      {!loading && reviews.length === 0 && (
        <div className="text-center py-16 px-4 rounded-3xl bg-white border border-dashed" style={{ borderColor: COLORS.hairline }}>
          <MessageSquare className="w-12 h-12 mx-auto mb-3" style={{ color: COLORS.accent }} />
          <h3 className="text-base font-bold mb-1" style={{ color: COLORS.ink }}>
            No reviews received yet
          </h3>
          <p className="text-xs max-w-sm mx-auto" style={{ color: COLORS.muted }}>
            When students complete Senior Sessions with you and share their feedback, reviews will appear here.
          </p>
        </div>
      )}

      {/* Reviews List */}
      {!loading && reviews.length > 0 && (
        <div className="space-y-4">
          {reviews.map((r, idx) => {
            const reviewId = r.reviewId || r.id || r._id || String(idx);
            const menteeName =
              r.mentee?.fullName ||
              `${r.mentee?.firstName || ""} ${r.mentee?.lastName || ""}`.trim() ||
              "Student";
            const isReplying = replyingToId === reviewId;

            return (
              <div
                key={reviewId}
                className="rounded-3xl p-6 bg-white border shadow-sm transition-all"
                style={{ borderColor: COLORS.hairline }}
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm text-white shrink-0 overflow-hidden"
                      style={{ backgroundColor: COLORS.accent }}
                    >
                      {r.mentee?.profilePic ? (
                        <img src={r.mentee.profilePic} alt={menteeName} className="w-full h-full object-cover" />
                      ) : (
                        menteeName.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm" style={{ color: COLORS.ink }}>
                          {menteeName}
                        </span>
                        {r.isVerified && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803d] bg-[#f0fdf4] px-2 py-0.5 rounded-full border border-[#bbf7d0]">
                            <CheckCircle2 className="w-3 h-3" />
                            Verified Session
                          </span>
                        )}
                        {r.reportedPending && (
                          <span className="text-[11px] font-semibold text-[#dc2626] bg-[#fef2f2] px-2 py-0.5 rounded-full border border-[#fecaca]">
                            Reported (Pending Review)
                          </span>
                        )}
                      </div>
                      <span className="text-xs" style={{ color: COLORS.muted }}>
                        {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ""}
                        {r.session?.title ? ` • ${r.session.title}` : ""}
                      </span>
                    </div>
                  </div>

                  {/* Rating Stars */}
                  <div className="flex gap-0.5 shrink-0">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className="w-4 h-4"
                        style={{
                          color: s <= r.rating ? COLORS.gold : COLORS.hairline,
                          fill: s <= r.rating ? COLORS.gold : "transparent",
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Comment */}
                <p className="text-sm leading-relaxed mb-3" style={{ color: COLORS.ink }}>
                  {r.comment}
                </p>

                {/* Tags */}
                {r.tags && r.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {r.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[11px] font-medium px-2.5 py-0.5 rounded-full"
                        style={{ backgroundColor: COLORS.chip, color: COLORS.accent }}
                      >
                        {SENIOR_TAG_LABELS[tag as SeniorReviewTag] || tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Senior Mentor Response Box (if existing) */}
                {r.seniorMentorResponse?.comment && !isReplying && (
                  <div className="mt-3 p-4 rounded-2xl bg-[#faf6f2] border border-[#f0e8de] text-xs">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5 font-bold" style={{ color: COLORS.ink }}>
                        <MessageSquare className="w-3.5 h-3.5 text-[#7a5c3e]" />
                        Your Response
                        <span className="text-[10px] font-normal text-[#8a7a6a]">
                          {r.seniorMentorResponse.respondedAt
                            ? new Date(r.seniorMentorResponse.respondedAt).toLocaleDateString()
                            : ""}
                        </span>
                      </div>
                      <button
                        onClick={() => handleDeleteReply(reviewId)}
                        className="text-[#dc2626] hover:underline font-semibold text-[11px] flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete reply
                      </button>
                    </div>
                    <p style={{ color: COLORS.ink }}>{r.seniorMentorResponse.comment}</p>
                  </div>
                )}

                {/* Inline Reply Form */}
                {isReplying && (
                  <div className="mt-3 p-4 rounded-2xl border bg-[#faf6f2]" style={{ borderColor: COLORS.hairline }}>
                    <h4 className="text-xs font-bold mb-2" style={{ color: COLORS.ink }}>
                      Respond to {menteeName}:
                    </h4>
                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      maxLength={500}
                      rows={3}
                      placeholder="Write a professional, encouraging response..."
                      className="w-full rounded-xl px-3.5 py-2.5 text-xs outline-none bg-white border resize-none"
                      style={{ borderColor: COLORS.hairline, color: COLORS.ink }}
                    />
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[11px]" style={{ color: COLORS.muted }}>
                        {replyText.length}/500 (min 10 characters)
                      </span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setReplyingToId(null);
                            setReplyText("");
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-[#ede5dc]"
                          style={{ color: COLORS.muted }}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleSendReply(reviewId)}
                          disabled={submittingReply || replyText.trim().length < 10}
                          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold text-white transition-opacity disabled:opacity-50"
                          style={{ backgroundColor: COLORS.ink }}
                        >
                          {submittingReply ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          Post reply
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Bar */}
                <div className="flex items-center justify-between pt-3 mt-3 border-t border-[#f0e8de]">
                  <div className="flex items-center gap-3 text-xs" style={{ color: COLORS.muted }}>
                    <span className="flex items-center gap-1 font-semibold">
                      <ThumbsUp className="w-3.5 h-3.5" /> {r.helpfulCount || 0}
                    </span>
                    <span className="flex items-center gap-1 font-semibold">
                      <ThumbsDown className="w-3.5 h-3.5" /> {r.notHelpfulCount || 0}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {!r.seniorMentorResponse?.comment && !isReplying && (
                      <button
                        onClick={() => {
                          setReplyingToId(reviewId);
                          setReplyText("");
                        }}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors hover:bg-[#faf6f2]"
                        style={{ borderColor: COLORS.hairline, color: COLORS.ink }}
                      >
                        Reply
                      </button>
                    )}

                    <button
                      onClick={() => setReportingReviewId(reviewId)}
                      disabled={r.reportedPending}
                      className="p-1.5 rounded-xl border transition-colors hover:bg-[#fef2f2] text-xs font-semibold flex items-center gap-1 disabled:opacity-50"
                      style={{ borderColor: COLORS.hairline, color: COLORS.muted }}
                      title="Report review"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Report</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Report Modal */}
      {reportingReviewId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl border" style={{ borderColor: COLORS.hairline }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold" style={{ color: COLORS.ink }}>
                Report Review
              </h3>
              <button onClick={() => setReportingReviewId(null)} className="p-1 rounded-lg hover:bg-[#faf6f2]">
                <X className="w-4 h-4" style={{ color: COLORS.muted }} />
              </button>
            </div>

            {reportSuccess ? (
              <div className="py-6 text-center">
                <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto mb-2" />
                <p className="text-sm font-bold" style={{ color: COLORS.ink }}>
                  Report submitted
                </p>
                <p className="text-xs mt-1" style={{ color: COLORS.muted }}>
                  Our moderation team will review this report shortly.
                </p>
              </div>
            ) : (
              <>
                <p className="text-xs mb-4" style={{ color: COLORS.muted }}>
                  Why are you reporting this review? Platform moderators will investigate.
                </p>

                <div className="space-y-2 mb-4">
                  {[
                    { val: "spam", label: "Spam or promotional content" },
                    { val: "inappropriate", label: "Inappropriate or abusive language" },
                    { val: "fake", label: "Fake review or dishonest representation" },
                    { val: "harassment", label: "Harassment or personal attack" },
                    { val: "other", label: "Other violation" },
                  ].map((opt) => (
                    <label key={opt.val} className="flex items-center gap-2.5 text-xs font-semibold cursor-pointer p-2 rounded-xl hover:bg-[#faf6f2]" style={{ color: COLORS.ink }}>
                      <input
                        type="radio"
                        name="reason"
                        value={opt.val}
                        checked={reportReason === opt.val}
                        onChange={(e) => setReportReason(e.target.value)}
                        className="accent-[#4a3728]"
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-bold mb-1" style={{ color: COLORS.ink }}>
                    Additional notes (optional):
                  </label>
                  <textarea
                    value={reportNote}
                    onChange={(e) => setReportNote(e.target.value)}
                    maxLength={300}
                    rows={3}
                    placeholder="Provide details to assist the moderator..."
                    className="w-full rounded-xl px-3 py-2 text-xs border outline-none resize-none"
                    style={{ borderColor: COLORS.hairline, color: COLORS.ink }}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setReportingReviewId(null)}
                    disabled={submittingReport}
                    className="px-4 py-2 rounded-xl text-xs font-semibold border"
                    style={{ borderColor: COLORS.hairline, color: COLORS.muted }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleReport}
                    disabled={submittingReport}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#dc2626] hover:opacity-90 disabled:opacity-50"
                  >
                    {submittingReport && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Submit Report
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
