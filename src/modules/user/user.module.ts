import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RequestsLogsService } from '@/modules/requestsLogs/requestsLogs.service';
import { RequestsLogs } from '@/modules/requestsLogs/entities/requestsLogs.entity';
import { EmailService } from '@/modules/email/email.service';
import { AuthService } from '@/modules/auth/auth.service';
import { OfferModule } from '../offer/offer.module';
import { EarningModule } from '../earning/earning.module';
import { CashoutModule } from '../cashout/cashout.module';
import { User } from './entities/user.entity';
import { UserService } from './user.service';
import { UserController } from './user.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, RequestsLogs]),
    OfferModule, forwardRef(() => EarningModule),
    forwardRef(() => CashoutModule),
  ],
  controllers: [UserController],
  providers: [UserService, EmailService, AuthService, RequestsLogsService],
  exports: [UserService],
})
export class UserModule { }
