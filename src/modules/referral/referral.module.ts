import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReferralService } from './referral.service';
import { Referral } from './entities/referral.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Referral], 'postgres')],
  providers: [ReferralService],
  exports: [ReferralService],
})
export class ReferralModule { }
