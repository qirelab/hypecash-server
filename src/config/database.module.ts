
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { User } from '@/modules/user/entities/user.entity';
import { UserOffer } from '@/modules/userOffer/entities/userOffer.entity';
import { Referral } from '@/modules/referral/entities/referral.entity';
import { ReferralEarning } from '@/modules/referralEarning/entities/referralEarning.entity';
import { BalanceTransaction } from '@/modules/balanceTransaction/entities/balanceTransaction.entity';
import { Offer } from '@/modules/offer/entities/offer.entity';
import { Earning } from '@/modules/earning/entities/earnings.entity';
import { Cashout } from '@/modules/cashout/entities/cashout.entity';
import { RequestsLogs } from '@/modules/requestsLogs/entities/requestsLogs.entity';
import { Review } from '@/modules/review/entities/review.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    // PostgreSQL connection
    TypeOrmModule.forRootAsync({
      name: 'postgres',
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.get<string>('DATABASE_URL'),
        ssl: {
          rejectUnauthorized: false,
        },
        synchronize: true,
        entities: [User, RequestsLogs, Referral, Review, BalanceTransaction],
      }),
      inject: [ConfigService],
    }),

    // MongoDB connection
    TypeOrmModule.forRootAsync({
      name: 'mongo',
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'mongodb',
        url: configService.get<string>('MONGODB_URL'),
        database: configService.get<string>('MONGODB_DB'),
        useUnifiedTopology: true,
        useNewUrlParser: true,
        synchronize: false,
        entities: [
          UserOffer,
          ReferralEarning,
          Offer,
          Earning,
          Cashout,
        ],
      }),
      inject: [ConfigService],
    }),
  ],
})
export class DatabaseModule {}
