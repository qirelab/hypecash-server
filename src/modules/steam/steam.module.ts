import { Module } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';
import { ReferralModule } from '../referral/referral.module';
import { SteamController } from './steam.controller';
import { SteamService } from './steam.service';

@Module({
  imports: [AuthModule, UserModule, ReferralModule],
  providers: [SteamService, AuthService],
  controllers: [SteamController],
})
export class SteamModule {}
