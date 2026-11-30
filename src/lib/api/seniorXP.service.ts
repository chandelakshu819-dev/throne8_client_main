import api from "./api.intance";

export interface SeniorXPTransaction {
  _id?: string;
  mentorId: string;
  amount: number;
  reason: 'completed_1_on_1' | 'completed_group' | 'helped_new_junior' | 'positive_feedback' | string;
  sourceId: string;
  createdAt: string;
}

export interface SeniorMentorRankData {
  key: string;
  name: string;
  description?: string;
  currentRankMinXP: number;
  nextRank: string | null;
  nextRankName: string | null;
  nextRankMinXP: number | null;
  xpNeededForNextRank: number;
  progress: number;
}

export interface SeniorMentorPerksData {
  visibility: string;
  groupCapacity: number;
}

export interface SeniorXPResponse {
  xp: number;
  rank?: SeniorMentorRankData;
  perks?: SeniorMentorPerksData;
  transactions?: SeniorXPTransaction[];
}

const SeniorXPService = {
  /**
   * GET /api/v1/mentorship/senior-xp/:mentorId
   */
  getXP: (mentorId: string) =>
    api
      .get<{ success: boolean; data: SeniorXPResponse }>(`/mentorship/senior-xp/${mentorId}`)
      .then((res) => res.data.data),

  /**
   * GET /api/v1/mentorship/senior-rank/:mentorId
   */
  getRank: (mentorId: string) =>
    api
      .get<{ success: boolean; data: { xp: number; rank: SeniorMentorRankData; perks: SeniorMentorPerksData } }>(
        `/mentorship/senior-rank/${mentorId}`
      )
      .then((res) => res.data.data),
};

export default SeniorXPService;
