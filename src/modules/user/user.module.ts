import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailService } from '../email/email.service';
import { AuthService } from '../auth/auth.service';
import { ResetPasswordLogsService } from '../resetPasswordLogs/resetPasswordLogs.service';
import { ResetPasswordLogs } from '../resetPasswordLogs/entities/resetPasswordLogs.entity';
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
