
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { User } from '@/modules/user/entities/user.entity';
import { UserOffer } from '@/modules/userOffer/entities/userOffer.entity';
import { Referral } from '@/modules/referral/entities/referral.entity';
import { ReferralEarning } from '@/modules/referralEarning/entities/referralEarning.entity';
import { ReferralCommissionWithdrawal } from '@/modules/referralEarning/entities/referralCommissionWithdrawal.entity';
import { ReferralEarningLink } from '@/modules/referralEarning/entities/referralEarningLink.entity';
import { BalanceTransaction } from '@/modules/balanceTransaction/entities/balanceTransaction.entity';
import { Offer } from '@/modules/offer/entities/offer.entity';
import { Cashout } from '@/modules/cashout/entities/cashout.entity';
import { RequestsLogs } from '@/modules/requestsLogs/entities/requestsLogs.entity';
import { Review } from '@/modules/review/entities/review.entity';
import { Task } from '@/modules/task/entities/task.entity';
import { UserTask } from '@/modules/userTask/entities/usertask.entity';
import { OfferCallbackTransaction } from '@/modules/offerCallbackTransaction/entities/offerCallbackTransaction.entity';
import { BonusCode } from '@/modules/bonus-code/entities/bonus-code.entity';
import { BonusCodeUsage } from '@/modules/bonus-code/entities/bonus-code-usage.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    // PostgreSQL connection
    TypeOrmModule.forRootAsync({
      name: 'postgres',
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const isProd = configService.get('NODE_ENV') === 'production';
        return {
          type: 'postgres',
          url: configService.get<string>('DATABASE_URL'),
          ssl: { rejectUnauthorized: false },
          synchronize: !isProd,
          autoLoadEntities: true,
          entities: [
            User, RequestsLogs, Referral, Review,
            BalanceTransaction, Offer, Task, Cashout, UserOffer,
            UserTask, ReferralEarning, ReferralCommissionWithdrawal, ReferralEarningLink, OfferCallbackTransaction,
            BonusCode, BonusCodeUsage,
          ],
        };
      },
      inject: [ConfigService],
    }),
  ],
})
export class DatabaseModule { }
