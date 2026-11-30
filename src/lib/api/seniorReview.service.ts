import api from "./api.intance";

export interface SeniorMentorReview {
  id?: string;
  _id?: string;
  reviewId?: string;
  sessionId: string;
  seniorMentorId: string;
  seniorMentorUserId?: string;
  menteeId?: string | any;
  menteeUserId?: string;
  rating: number;
  comment: string;
  helpfulCount?: number;
  notHelpfulCount?: number;
  reportCount?: number;
  isVerified?: boolean;
  reportedPending?: boolean;
  tags?: string[];
  seniorMentorResponse?: { comment: string; respondedAt: string };
  createdAt?: string;
  updatedAt?: string;
  mentee?: {
    firstName?: string;
    lastName?: string;
    fullName?: string;
    name?: string;
    profilePhotoId?: string | null;
    profilePic?: string | null;
    title?: string;
  };
  seniorMentor?: {
    fullName?: string;
    profilePhoto?: string | null;
    currentRole?: string;
    currentCompany?: string;
  };
  session?: {
    title?: string;
    sessionType?: string;
    scheduledAt?: string;
  };
}

export interface SeniorReviewStats {
  averageRating: number;
  totalReviews: number;
  distribution: { 5: number; 4: number; 3: number; 2: number; 1: number };
  topTags?: Array<{ _id: string; count: number }>;
}

export type SeniorReviewSort = "newest" | "helpful" | "highest" | "lowest";
export type SeniorReviewReaction = "like" | "dislike";

export interface SeniorReactionResult {
  helpfulCount: number;
  notHelpfulCount: number;
  userReaction: SeniorReviewReaction | null;
}

export const SENIOR_REVIEW_TAGS = [
  "helpful",
  "knowledgeable",
  "patient",
  "prepared",
  "punctual",
  "friendly",
  "professional",
  "insightful",
  "responsive",
  "exceeded_expectations",
] as const;

export type SeniorReviewTag = (typeof SENIOR_REVIEW_TAGS)[number];

export const SENIOR_TAG_LABELS: Record<SeniorReviewTag, string> = {
  helpful: "Helpful",
  knowledgeable: "Knowledgeable",
  patient: "Patient",
  prepared: "Prepared",
  punctual: "Punctual",
  friendly: "Friendly",
  professional: "Professional",
  insightful: "Insightful",
  responsive: "Responsive",
  exceeded_expectations: "Exceeded expectations",
};

export interface SubmitSeniorReviewInput {
  sessionId: string;
  bookingId?: string;
  rating: number;
  comment: string;
  tags?: SeniorReviewTag[];
}

const SeniorReviewService = {
  // GET /mentorship/senior-reviews/senior/:seniorMentorId?page=&limit=&sort=
  getSeniorMentorReviews: (
    seniorMentorId: string,
    page = 1,
    limit = 10,
    sort: SeniorReviewSort = "newest"
  ) =>
    api
      .get<{
        success: boolean;
        message: string;
        data: SeniorMentorReview[];
        meta: { page: number; limit: number; total: number; totalPages: number };
      }>(`/mentorship/senior-reviews/senior/${seniorMentorId}`, {
        params: { page, limit, sort },
      })
      .then((res) => ({
        data: res.data.data,
        pagination: res.data.meta,
      })),

  // GET /mentorship/senior-reviews/senior/:seniorMentorId/top
  getTopReviews: (seniorMentorId: string, limit = 5) =>
    api
      .get<{ data: SeniorMentorReview[] }>(
        `/mentorship/senior-reviews/senior/${seniorMentorId}/top`,
        { params: { limit } }
      )
      .then((res) => res.data.data),

  // GET /mentorship/senior-reviews/senior/:seniorMentorId/stats
  getReviewStats: (seniorMentorId: string) =>
    api
      .get<{ data: SeniorReviewStats }>(
        `/mentorship/senior-reviews/senior/${seniorMentorId}/stats`
      )
      .then((res) => res.data.data),

  // GET /mentorship/senior-reviews/senior/:seniorMentorId/my-reactions
  getMyReviewReactions: (seniorMentorId: string) =>
    api
      .get<{ data: Record<string, SeniorReviewReaction> }>(
        `/mentorship/senior-reviews/senior/${seniorMentorId}/my-reactions`
      )
      .then((res) => res.data.data ?? {})
      .catch(() => ({} as Record<string, SeniorReviewReaction>)),

  // POST /mentorship/senior-reviews/:id/react
  reactToReview: (reviewId: string, type: SeniorReviewReaction) =>
    api
      .post<{ data: SeniorReactionResult }>(
        `/mentorship/senior-reviews/${reviewId}/react`,
        { type }
      )
      .then((res) => res.data.data),

  // POST /mentorship/senior-reviews
  submitReview: (input: SubmitSeniorReviewInput) =>
    api
      .post<{ data: SeniorMentorReview }>(`/mentorship/senior-reviews`, input)
      .then((res) => res.data.data),

  // PUT /mentorship/senior-reviews/:id
  updateReview: (
    reviewId: string,
    input: Partial<Pick<SubmitSeniorReviewInput, "rating" | "comment" | "tags">>
  ) =>
    api
      .put<{ data: SeniorMentorReview }>(
        `/mentorship/senior-reviews/${reviewId}`,
        input
      )
      .then((res) => res.data.data),

  // POST /mentorship/senior-reviews/:id/response
  replyToReview: (reviewId: string, response: string) =>
    api
      .post<{ data: SeniorMentorReview }>(
        `/mentorship/senior-reviews/${reviewId}/response`,
        { response }
      )
      .then((res) => res.data.data),

  // DELETE /mentorship/senior-reviews/:id/response
  deleteReviewReply: (reviewId: string) =>
    api
      .delete<{ message: string; success: boolean }>(
        `/mentorship/senior-reviews/${reviewId}/response`
      )
      .then((res) => res.data),

  // POST /mentorship/senior-reviews/:id/report
  reportReview: (reviewId: string, reason: string, note?: string) =>
    api
      .post<{ message: string; success: boolean }>(
        `/mentorship/senior-reviews/${reviewId}/report`,
        { reason, note: note ? note.trim() : undefined }
      )
      .then((res) => res.data),

  // GET /mentorship/senior-reviews/mentee/me
  getMyReviews: () =>
    api
      .get<any>(`/mentorship/senior-reviews/mentee/me`)
      .then((res) => {
        const raw = res?.data?.data ?? res?.data;
        if (Array.isArray(raw)) return raw as SeniorMentorReview[];
        if (Array.isArray(raw?.reviews)) return raw.reviews as SeniorMentorReview[];
        return [] as SeniorMentorReview[];
      }),

  // DELETE /mentorship/senior-reviews/:id
  deleteReview: (reviewId: string) =>
    api
      .delete<{ message: string; success: boolean }>(
        `/mentorship/senior-reviews/${reviewId}`
      )
      .then((res) => res.data),
};

export default SeniorReviewService;
