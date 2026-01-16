import * as crypto from 'crypto';
import { Request } from 'express';
import { UserTaskStatusEnum } from '@/modules/userTask/type/userTask.type';
import { OfferStatusEnum } from '@/modules/userOffer/types/userOffer.type';

export const mapBitlabsStatusToInternalStatus = (status: string): UserTaskStatusEnum => {
  switch (status.toLowerCase()) {
    case 'not-started':
      return UserTaskStatusEnum.NotStarted;
    case 'pending':
      return UserTaskStatusEnum.InProgress;
    case 'reconciled':
      return UserTaskStatusEnum.Reconciled;
    case 'completed':
      return UserTaskStatusEnum.Completed;
    default:
      return UserTaskStatusEnum.NotStarted;
  }
};

export const calculateStatusForOffer = (statuses: UserTaskStatusEnum[]): OfferStatusEnum => {
  if (statuses.every(status => status === UserTaskStatusEnum.Completed)) {
    return OfferStatusEnum.Completed;
  }
  if (statuses.some(status => status === UserTaskStatusEnum.InProgress)) {
    return OfferStatusEnum.InProgress;
  }
  if (statuses.some(status => status === UserTaskStatusEnum.Completed)) {
    return OfferStatusEnum.InProgress;
  }
  return OfferStatusEnum.InProgress;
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

export const sevenDaysRewardsMap: Record<
  number,
  { reward: number; isGift: boolean }
> = {
  1: { reward: 30, isGift: false },
  2: { reward: 50, isGift: false },
  3: { reward: 100, isGift: false},
  4: { reward: 200, isGift: false },
  5: { reward: 400, isGift: false },
  6: { reward: 800, isGift: false },
  7: { reward: 150_000, isGift: true },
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