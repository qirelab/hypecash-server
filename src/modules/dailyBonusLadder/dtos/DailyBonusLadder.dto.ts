export class DailyBonusLadderDto {
  topWins: {
    userUid: string;
    name: string;
    avatarUrl: string;
    balance: number;
    winsLast24h: number;
  }[];
}
