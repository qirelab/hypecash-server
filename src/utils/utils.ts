import * as crypto from 'crypto';
import { Request } from 'express';
import { UserOffer } from '@/modules/userOffer/entities/userOffer.entity';

export const mapBitlabsStatusToInternalStatus = (status: string): 'not-started' | 'in-progress' | 'completed' | 'reconciled' => {
  switch (status.toLowerCase()) {
    case 'not-started':
      return 'not-started';
    case 'pending':
      return 'in-progress';
    case 'reconciled':
      return 'reconciled';
    case 'completed':
      return 'completed';
    default:
      return 'not-started';
  }
};

export const getOverallOfferStatus = (offer: UserOffer): 'expired' | 'not-started' | 'in-progress' | 'completed' => {
  let hasPending = false;
  let hasCompleted = false;
  let hasNotStarted = false;
  const { tasks } = offer;

  if (offer.status === 'expired') {
    return 'expired';
  }

  if (!tasks || tasks.length === 0) {
    return 'not-started';
  }

  for (const task of tasks) {
    if (task.status === 'in-progress') {
      hasPending = true;
    } else if (task.status === 'completed' || task.status === 'reconciled') {
      hasCompleted = true;
    } else if (task.status === 'not-started') {
      hasNotStarted = true;
    }
  }

  if (hasCompleted && !hasPending && !hasNotStarted) {
    return 'completed';
  } else if (hasNotStarted && !hasPending && !hasCompleted) {
    return offer.status === 'in-progress' ? 'in-progress' : 'not-started';
  } else {
    return 'in-progress';
  }
};

export const checkHash = (url: string, secretKey: string): boolean => {
  const splitUrl = url.split('&hash=');
  if (splitUrl.length !== 2) {
    return false;
  }
  const hmac = crypto.createHmac('sha1', secretKey);
  hmac.write(splitUrl[0]);
  hmac.end();
  return splitUrl[1] === hmac.read().toString('hex');
};

export const tierCommissionMap: Record<number, {
  percent: number;
  earningsRequirement: number;
  earningsRequirement30d: number | null;
}> = {
  1: { percent: 0.05, earningsRequirement: 0, earningsRequirement30d: null },
  2: { percent: 0.06, earningsRequirement: 10000, earningsRequirement30d: null },
  3: { percent: 0.07, earningsRequirement: 25000, earningsRequirement30d: null },
  4: { percent: 0.08, earningsRequirement: 50000, earningsRequirement30d: null },
  5: { percent: 0.09, earningsRequirement: 100000, earningsRequirement30d: null },
  6: { percent: 0.10, earningsRequirement: 500000, earningsRequirement30d: null },
  7: { percent: 0.15, earningsRequirement: 2500000, earningsRequirement30d: 300000 },
  8: { percent: 0.20, earningsRequirement: 10000000, earningsRequirement30d: 1200000 },
  9: { percent: 0.25, earningsRequirement: 50000000, earningsRequirement30d: 6000000 },
  10: { percent: 0.30, earningsRequirement: 100000000, earningsRequirement30d: 12000000 },
};


export const getTierInfo = (
  tier: number,
): {
  percent: number;
  earningsRequirement: number;
  earningsRequirement30d: number | null;
} => {
  return tierCommissionMap[tier] || tierCommissionMap[1];
};

export const getNextEligibleTier = (
  currentTier: number,
  totalEarned: number,
  totalEarnedLast30Days: number,
): number | null => {
  const tiers = Object.entries(tierCommissionMap)
    .map(([tierStr, data]) => ({ tier: Number(tierStr), ...data }))
    .sort((a, b) => a.tier - b.tier);

  let bestEligibleTier: number | null = null;
  let basePercent = tierCommissionMap[currentTier].percent;

  for (const { tier, earningsRequirement, earningsRequirement30d, percent } of tiers) {
    if (tier <= currentTier) continue;

    const totalCommission = totalEarned * basePercent;
    const totalCommission30d = totalEarnedLast30Days * basePercent;

    const meetsTotal = totalCommission >= earningsRequirement;
    const meets30d = earningsRequirement30d == null || totalCommission30d >= earningsRequirement30d;

    if (meetsTotal && meets30d) {
      bestEligibleTier = tier;
      basePercent = percent;
    } else {
      break;
    }
  }

  return bestEligibleTier;
};

export const getFullUrl = (req: Request): string => {
  const protocol = req.protocol;
  const host = req.get('host');
  const originalUrl = req.originalUrl;

  return `${protocol}://${host}${originalUrl}`;
};