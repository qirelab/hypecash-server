export class SevenDaysStreakProgressDto {
  id: string;
  userUid: string;
  day: number;
  balance: number;
  lastCheckedAt: Date;
  lastCompletedAt: Date | null;
  earnedToday: number;
}