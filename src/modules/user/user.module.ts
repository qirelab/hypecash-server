import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ResetPasswordLogsService } from '@/modules/resetPasswordLogs/resetPasswordLogs.service';
import { ResetPasswordLogs } from '@/modules/resetPasswordLogs/entities/resetPasswordLogs.entity';
import { EmailService } from '../email/email.service';
import { AuthService } from '../auth/auth.service';
import { User } from './entities/user.entity';
import { UserService } from './user.service';
import { UserController } from './user.controller';

@Module({
  imports: [TypeOrmModule.forFeature([User, ResetPasswordLogs])],
  controllers: [UserController],
  providers: [UserService, EmailService, AuthService, ResetPasswordLogsService],
  exports: [UserService],
})
export class UserModule { }
