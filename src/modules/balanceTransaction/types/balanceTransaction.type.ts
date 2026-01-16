export enum BalanceChangeReasonEnum {
  TaskCompleted = 'task_completed',
  TaskReconciled = 'task_reconciled',
  AffiliatesClaim = 'affiliates_claim',
  RewardsClaim = 'rewards_claim',
  Cashout = 'cashout',
  BonusCode = 'bonus_code',
  DailyBonusLadder = 'daily_bonus_ladder',
  LeaderboardPrize = 'leaderboard_prize',
  SevenDaysStreak = 'seven_days_streak',
  Other = 'other',
}

export enum BalanceChangeTypeEnum {
  Credit = 'credit',
  Debit = 'debit',
}

interface UserSummary {
  id: number;
  uid: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface UserTaskEarningsWithUser {
  user: UserSummary;
  total: number;
}
