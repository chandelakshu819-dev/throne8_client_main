export type SeniorMentorRankKey =
  | 'starter'
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond';

export interface SeniorMentorRankPerks {
  visibility: 'Basic' | 'Normal' | 'Better' | 'High' | 'Priority' | 'Highest';
  groupCapacity: number;
  featureLabel: string;
  features: string[];
}

export interface SeniorMentorRankConfig {
  key: SeniorMentorRankKey;
  name: string;
  minXP: number;
  maxXP: number | null;
  description: string;
  badge: {
    bg: string;
    border: string;
    text: string;
    accent: string;
    pillBg: string;
    glow: string;
  };
  perks: SeniorMentorRankPerks;
}

export const SENIOR_MENTOR_RANKS: SeniorMentorRankConfig[] = [
  {
    key: 'starter',
    name: 'Starter',
    minXP: 0,
    maxXP: 99,
    description: 'New Mentor',
    badge: {
      bg: '#f8fafc',
      border: '#cbd5e1',
      text: '#475569',
      accent: '#64748b',
      pillBg: '#f1f5f9',
      glow: 'rgba(100, 116, 139, 0.15)',
    },
    perks: {
      visibility: 'Basic',
      groupCapacity: 3,
      featureLabel: 'Basic profile visibility',
      features: [
        'Up to 3 mentees per group session',
        'Basic profile visibility in directory',
        '1:1 Mentorship sessions',
        'Community forum participation',
      ],
    },
  },
  {
    key: 'bronze',
    name: 'Bronze',
    minXP: 100,
    maxXP: 249,
    description: 'Active Contributor',
    badge: {
      bg: '#fff7ed',
      border: '#fdba74',
      text: '#9a3412',
      accent: '#ea580c',
      pillBg: '#ffedd5',
      glow: 'rgba(234, 88, 12, 0.15)',
    },
    perks: {
      visibility: 'Normal',
      groupCapacity: 5,
      featureLabel: 'Improved visibility',
      features: [
        'Up to 5 mentees per group session',
        'Improved profile search visibility',
        'Active Contributor badge on profile',
        '1:1 & Group Mentorship sessions',
      ],
    },
  },
  {
    key: 'silver',
    name: 'Silver',
    minXP: 250,
    maxXP: 499,
    description: 'Trusted Guide',
    badge: {
      bg: '#f8fafc',
      border: '#94a3b8',
      text: '#334155',
      accent: '#64748b',
      pillBg: '#e2e8f0',
      glow: 'rgba(148, 163, 184, 0.2)',
    },
    perks: {
      visibility: 'Better',
      groupCapacity: 8,
      featureLabel: 'Better profile placement',
      features: [
        'Up to 8 mentees per group session',
        'Better profile placement in domain listings',
        'Trusted Guide badge on profile',
        'Priority slot booking for junior mentees',
      ],
    },
  },
  {
    key: 'gold',
    name: 'Gold',
    minXP: 500,
    maxXP: 999,
    description: 'Experienced Contributor',
    badge: {
      bg: '#fffbeb',
      border: '#fcd34d',
      text: '#92400e',
      accent: '#d97706',
      pillBg: '#fef3c7',
      glow: 'rgba(217, 119, 6, 0.25)',
    },
    perks: {
      visibility: 'High',
      groupCapacity: 12,
      featureLabel: 'Featured visibility',
      features: [
        'Host up to 12 mentees per group session',
        'Featured Senior Mentor directory banner',
        'Experienced Contributor badge on profile',
        'Extended workshop duration limits',
      ],
    },
  },
  {
    key: 'platinum',
    name: 'Platinum',
    minXP: 1000,
    maxXP: 1999,
    description: 'Distinguished Leader',
    badge: {
      bg: '#f0fdfa',
      border: '#5eead4',
      text: '#115e59',
      accent: '#0d9488',
      pillBg: '#ccfbf1',
      glow: 'rgba(13, 148, 136, 0.25)',
    },
    perks: {
      visibility: 'Priority',
      groupCapacity: 20,
      featureLabel: 'Priority placement',
      features: [
        'Host up to 20 mentees per cohort workshop',
        'Priority placement on student discovery home',
        'Distinguished Leader badge on profile',
        'Dedicated mentorship highlights',
      ],
    },
  },
  {
    key: 'diamond',
    name: 'Diamond',
    minXP: 2000,
    maxXP: null,
    description: 'Master Mentor',
    badge: {
      bg: '#eff6ff',
      border: '#93c5fd',
      text: '#1e40af',
      accent: '#2563eb',
      pillBg: '#dbeafe',
      glow: 'rgba(37, 99, 235, 0.25)',
    },
    perks: {
      visibility: 'Highest',
      groupCapacity: 30,
      featureLabel: 'Maximum visibility',
      features: [
        'Host up to 30 mentees per cohort session',
        'Maximum directory visibility & homepage feature',
        'Master Mentor crowning badge on profile',
        'Full tier privileges & community leadership',
      ],
    },
  },
];

export interface SeniorMentorRankResult {
  rank: SeniorMentorRankKey;
  key: SeniorMentorRankKey;
  name: string;
  description: string;
  currentXP: number;
  minXP: number;
  maxXP: number | null;
  currentRankMinXP: number;
  nextRank: SeniorMentorRankKey | null;
  nextRankName: string | null;
  nextRankMinXP: number | null;
  xpNeededForNextRank: number;
  progress: number;
  badge: SeniorMentorRankConfig['badge'];
  perks: SeniorMentorRankPerks;
}

export function calculateSeniorMentorRank(xp: number): SeniorMentorRankResult {
  const currentXP = Math.max(0, Number(xp) || 0);

  let currentRankIndex = 0;
  for (let i = SENIOR_MENTOR_RANKS.length - 1; i >= 0; i--) {
    if (currentXP >= SENIOR_MENTOR_RANKS[i].minXP) {
      currentRankIndex = i;
      break;
    }
  }

  const currentRank = SENIOR_MENTOR_RANKS[currentRankIndex];
  const isMaxRank = currentRankIndex === SENIOR_MENTOR_RANKS.length - 1;

  if (isMaxRank) {
    return {
      rank: currentRank.key,
      key: currentRank.key,
      name: currentRank.name,
      description: currentRank.description,
      currentXP,
      minXP: currentRank.minXP,
      maxXP: currentRank.maxXP,
      currentRankMinXP: currentRank.minXP,
      nextRank: null,
      nextRankName: null,
      nextRankMinXP: null,
      xpNeededForNextRank: 0,
      progress: 100,
      badge: currentRank.badge,
      perks: currentRank.perks,
    };
  }

  const nextRank = SENIOR_MENTOR_RANKS[currentRankIndex + 1];
  const xpInRank = currentXP - currentRank.minXP;
  const xpRankSpan = nextRank.minXP - currentRank.minXP;
  const rawProgress = (xpInRank / xpRankSpan) * 100;
  const clampedProgress = Math.min(100, Math.max(0, rawProgress));
  const progress = Number(clampedProgress.toFixed(2));

  return {
    rank: currentRank.key,
    key: currentRank.key,
    name: currentRank.name,
    description: currentRank.description,
    currentXP,
    minXP: currentRank.minXP,
    maxXP: currentRank.maxXP,
    currentRankMinXP: currentRank.minXP,
    nextRank: nextRank.key,
    nextRankName: nextRank.name,
    nextRankMinXP: nextRank.minXP,
    xpNeededForNextRank: Math.max(0, nextRank.minXP - currentXP),
    progress,
    badge: currentRank.badge,
    perks: currentRank.perks,
  };
}
