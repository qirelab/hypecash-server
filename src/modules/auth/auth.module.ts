import { Module } from '@nestjs/common';
import { RequestsLogsModule } from '@/modules/requestsLogs/requestsLogs.module';
import { UserModule } from '@/modules/user/user.module';
import { ReferralModule } from '../referral/referral.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  imports: [UserModule, RequestsLogsModule, ReferralModule],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
