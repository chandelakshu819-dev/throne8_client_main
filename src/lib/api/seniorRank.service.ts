import api from "./api.intance";
import {
  SeniorMentorRankConfig,
  SeniorMentorRankResult,
  SeniorMentorRankPerks,
  SeniorMentorRankKey,
} from "../constants/seniorMentorRank.constants";
import { SeniorXPTransaction } from "./seniorXP.service";

export interface SeniorRankDetailsResponse {
  mentorId: string;
  currentRank: SeniorMentorRankKey;
  currentRankName: string;
  currentXP: number;
  nextRank: SeniorMentorRankKey | null;
  nextRankName: string | null;
  xpRequired: number | null;
  xpNeeded: number;
  progress: number;
  perks: SeniorMentorRankPerks;
  rank: SeniorMentorRankResult;
}

export interface SeniorRankPerksResponse {
  mentorId: string;
  currentRank: SeniorMentorRankKey;
  currentRankName: string;
  currentXP: number;
  perks: SeniorMentorRankPerks;
  unlockedPerks: SeniorMentorRankConfig[];
  lockedPerks: SeniorMentorRankConfig[];
}

export interface SeniorRankProgressResponse {
  mentorId: string;
  currentRank: SeniorMentorRankKey;
  currentRankName: string;
  currentXP: number;
  nextRank: SeniorMentorRankKey | null;
  nextRankName: string | null;
  xpRequired: number | null;
  xpNeeded: number;
  progress: number;
}

export interface SeniorRankHistoryResponse {
  mentorId: string;
  xp: number;
  rank: SeniorMentorRankResult;
  transactions: SeniorXPTransaction[];
}

const SeniorRankService = {
  /**
   * GET /api/v1/mentorship/senior-rank/levels
   * Fetches all 6 rank tier configurations, perks, and thresholds
   */
  getRankLevels: () =>
    api
      .get<{ success: boolean; data: SeniorMentorRankConfig[] }>(
        "/mentorship/senior-rank/levels"
      )
      .then((res) => res.data.data),

  /**
   * GET /api/v1/mentorship/senior-rank/me
   * Fetches current authenticated mentor's rank & XP
   */
  getMyRank: () =>
    api
      .get<{ success: boolean; data: { mentorId: string; xp: number; rank: SeniorMentorRankResult; perks: SeniorMentorRankPerks } }>(
        "/mentorship/senior-rank/me"
      )
      .then((res) => res.data.data),

  /**
   * GET /api/v1/mentorship/senior-rank/details or /:mentorId/details
   * Fetches comprehensive rank details
   */
  getRankDetails: (mentorId?: string) =>
    api
      .get<{ success: boolean; data: SeniorRankDetailsResponse }>(
        mentorId ? `/mentorship/senior-rank/details/${mentorId}` : "/mentorship/senior-rank/details"
      )
      .then((res) => res.data.data),

  /**
   * GET /api/v1/mentorship/senior-rank/perks or /:mentorId/perks
   * Fetches unlocked vs locked perks
   */
  getRankPerks: (mentorId?: string) =>
    api
      .get<{ success: boolean; data: SeniorRankPerksResponse }>(
        mentorId ? `/mentorship/senior-rank/perks/${mentorId}` : "/mentorship/senior-rank/perks"
      )
      .then((res) => res.data.data),

  /**
   * GET /api/v1/mentorship/senior-rank/progress or /:mentorId/progress
   * Fetches progress towards next rank
   */
  getRankProgress: (mentorId?: string) =>
    api
      .get<{ success: boolean; data: SeniorRankProgressResponse }>(
        mentorId ? `/mentorship/senior-rank/progress/${mentorId}` : "/mentorship/senior-rank/progress"
      )
      .then((res) => res.data.data),

  /**
   * GET /api/v1/mentorship/senior-rank/:mentorId
   * Fetches rank & XP for specified mentorId
   */
  getRankByMentorId: (mentorId: string) =>
    api
      .get<{ success: boolean; data: { mentorId: string; xp: number; rank: SeniorMentorRankResult; perks: SeniorMentorRankPerks } }>(
        `/mentorship/senior-rank/${mentorId}`
      )
      .then((res) => res.data.data),

  /**
   * GET /api/v1/mentorship/senior-rank/:mentorId/history
   * Fetches ledger of XP transactions with timestamps and reasons
   */
  getRankHistory: (mentorId: string, limit = 50) =>
    api
      .get<{ success: boolean; data: SeniorRankHistoryResponse }>(
        `/mentorship/senior-rank/${mentorId}/history?limit=${limit}`
      )
      .then((res) => res.data.data),
};

export default SeniorRankService;
