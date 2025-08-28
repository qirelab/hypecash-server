import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReferralModule } from '../referral/referral.module';
import { UserModule } from '../user/user.module';
import { ReferralEarningService } from './referralEarning.service';
import { ReferralEarning } from './entities/referralEarning.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ReferralEarning], 'postgres'), ReferralModule, forwardRef(() => UserModule)],
  providers: [ReferralEarningService],
  exports: [ReferralEarningService],
})
export class ReferralEarningModule { }
