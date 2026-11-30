export interface SeniorMentorBadgeDefinition {
  id: string;
  name: string;
  description: string;
  category: 'Milestone' | 'Consistency' | 'Mentorship' | 'Quality' | 'Community' | 'Achievement';
  requirement: string;
  metric: 'completedSessions' | 'juniorsHelped' | 'averageRating' | 'groupSessionsCompleted' | 'xp';
  targetValue: number;
  minReviews?: number;
  iconName: string;
}

export const SENIOR_MENTOR_BADGE_DEFINITIONS: SeniorMentorBadgeDefinition[] = [
  {
    id: 'first_step',
    name: 'First Step',
    description: 'Complete your first mentoring session.',
    category: 'Milestone',
    requirement: 'Complete 1 session',
    metric: 'completedSessions',
    targetValue: 1,
    iconName: 'Rocket',
  },
  {
    id: 'consistent_mentor',
    name: 'Consistent Mentor',
    description: 'Complete 10 successful mentoring sessions.',
    category: 'Consistency',
    requirement: 'Complete 10 sessions',
    metric: 'completedSessions',
    targetValue: 10,
    iconName: 'Award',
  },
  {
    id: 'junior_champion',
    name: 'Junior Champion',
    description: 'Successfully help and guide 10 juniors.',
    category: 'Mentorship',
    requirement: 'Help 10 juniors',
    metric: 'juniorsHelped',
    targetValue: 10,
    iconName: 'Users',
  },
  {
    id: 'top_rated',
    name: 'Top Rated',
    description: 'Maintain an average rating of 4.5+ with positive reviews.',
    category: 'Quality',
    requirement: 'Rating ≥ 4.5 (min 2 reviews)',
    metric: 'averageRating',
    targetValue: 4.5,
    minReviews: 2,
    iconName: 'Star',
  },
  {
    id: 'community_contributor',
    name: 'Community Contributor',
    description: 'Complete multiple collaborative group workshops.',
    category: 'Community',
    requirement: 'Complete 3 group sessions',
    metric: 'groupSessionsCompleted',
    targetValue: 3,
    iconName: 'GraduationCap',
  },
  {
    id: 'mentor_milestone',
    name: 'Mentor Milestone',
    description: 'Reach a significant XP milestone (Bronze Tier+).',
    category: 'Achievement',
    requirement: 'Earn 100+ total XP',
    metric: 'xp',
    targetValue: 100,
    iconName: 'Flame',
  },
];

export interface SeniorMentorBadgeResult {
  id: string;
  name: string;
  description: string;
  category: string;
  requirement: string;
  metric: string;
  currentValue: number;
  targetValue: number;
  progressPercent: number;
  progressLabel: string;
  isEarned: boolean;
  earnedDate?: string | null;
  iconName: string;
}

export interface SeniorMentorBadgesSummary {
  totalBadges: number;
  earnedCount: number;
  inProgressCount: number;
  completionPercent: number;
  latestBadge: SeniorMentorBadgeResult | null;
  badges: SeniorMentorBadgeResult[];
}

export interface SeniorMentorStatsInput {
  completedSessions?: number;
  juniorsHelped?: number;
  averageRating?: number;
  totalReviews?: number;
  xp?: number;
  groupSessionsCompleted?: number;
  earnedDates?: Record<string, string | Date>;
}

export function calculateSeniorMentorBadges(
  stats: SeniorMentorStatsInput
): SeniorMentorBadgesSummary {
  const completedSessions = Math.max(0, Number(stats.completedSessions) || 0);
  const juniorsHelped = Math.max(0, Number(stats.juniorsHelped) || 0);
  const averageRating = Math.max(0, Number(stats.averageRating) || 0);
  const totalReviews = Math.max(0, Number(stats.totalReviews) || 0);
  const xp = Math.max(0, Number(stats.xp) || 0);
  const groupSessionsCompleted = Math.max(0, Number(stats.groupSessionsCompleted) || 0);
  const earnedDates = stats.earnedDates || {};

  const badges: SeniorMentorBadgeResult[] = SENIOR_MENTOR_BADGE_DEFINITIONS.map(
    (def) => {
      let currentValue = 0;
      let isEarned = false;
      let progressPercent = 0;
      let progressLabel = '';

      switch (def.metric) {
        case 'completedSessions':
          currentValue = completedSessions;
          isEarned = currentValue >= def.targetValue;
          progressPercent = Math.min(100, Math.round((currentValue / def.targetValue) * 100));
          progressLabel = `${currentValue} / ${def.targetValue} sessions`;
          break;

        case 'juniorsHelped':
          currentValue = juniorsHelped;
          isEarned = currentValue >= def.targetValue;
          progressPercent = Math.min(100, Math.round((currentValue / def.targetValue) * 100));
          progressLabel = `${currentValue} / ${def.targetValue} juniors helped`;
          break;

        case 'averageRating':
          currentValue = averageRating;
          const reviewsCondition = totalReviews >= (def.minReviews || 1);
          isEarned = currentValue >= def.targetValue && reviewsCondition;
          progressPercent = isEarned
            ? 100
            : Math.min(100, Math.round((currentValue / def.targetValue) * 100));
          progressLabel = reviewsCondition
            ? `${currentValue.toFixed(1)} / 5.0 Rating`
            : `${currentValue.toFixed(1)} Rating (${totalReviews}/${def.minReviews} reviews)`;
          break;

        case 'groupSessionsCompleted':
          currentValue = groupSessionsCompleted;
          isEarned = currentValue >= def.targetValue;
          progressPercent = Math.min(100, Math.round((currentValue / def.targetValue) * 100));
          progressLabel = `${currentValue} / ${def.targetValue} group sessions`;
          break;

        case 'xp':
          currentValue = xp;
          isEarned = currentValue >= def.targetValue;
          progressPercent = Math.min(100, Math.round((currentValue / def.targetValue) * 100));
          progressLabel = `${currentValue} / ${def.targetValue} XP`;
          break;
      }

      const rawEarnedDate = earnedDates[def.id];
      const earnedDateStr = isEarned
        ? rawEarnedDate
          ? new Date(rawEarnedDate).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })
          : 'Earned'
        : null;

      return {
        id: def.id,
        name: def.name,
        description: def.description,
        category: def.category,
        requirement: def.requirement,
        metric: def.metric,
        currentValue,
        targetValue: def.targetValue,
        progressPercent,
        progressLabel,
        isEarned,
        earnedDate: earnedDateStr,
        iconName: def.iconName,
      };
    }
  );

  const earnedBadges = badges.filter((b) => b.isEarned);
  const earnedCount = earnedBadges.length;
  const inProgressCount = badges.length - earnedCount;
  const completionPercent = Math.round((earnedCount / badges.length) * 100);

  const latestBadge =
    earnedBadges.length > 0
      ? earnedBadges[earnedBadges.length - 1]
      : badges[0];

  return {
    totalBadges: badges.length,
    earnedCount,
    inProgressCount,
    completionPercent,
    latestBadge,
    badges,
  };
}
