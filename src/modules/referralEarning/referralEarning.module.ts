import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReferralModule } from '../referral/referral.module';
import { ReferralEarningService } from './referralEarning.service';
import { ReferralEarning } from './entities/referralEarning.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ReferralEarning]), ReferralModule],
  providers: [ReferralEarningService],
  exports: [ReferralEarningService],
})
export class ReferralEarningModule { }
