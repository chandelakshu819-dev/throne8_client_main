import api from "./api.intance";
import { SeniorMentorBadgesSummary } from "../constants/seniorMentorBadges.constants";

export interface SeniorMentorBadgesResponse extends SeniorMentorBadgesSummary {
  mentorId: string;
}

const SeniorBadgesService = {
  /**
   * GET /api/v1/mentorship/senior-badges/me
   * Fetches badges and milestones for authenticated mentor
   */
  getMyBadges: () =>
    api
      .get<{ success: boolean; data: SeniorMentorBadgesResponse }>(
        "/mentorship/senior-badges/me"
      )
      .then((res) => res.data.data),

  /**
   * GET /api/v1/mentorship/senior-badges/:mentorId
   * Fetches badges and milestones for specified mentor
   */
  getBadgesByMentorId: (mentorId: string) =>
    api
      .get<{ success: boolean; data: SeniorMentorBadgesResponse }>(
        `/mentorship/senior-badges/${mentorId}`
      )
      .then((res) => res.data.data),
};

export default SeniorBadgesService;
