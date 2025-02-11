import { Controller, Get, Body, Delete, Patch, Param, Res, UseGuards, Req, ForbiddenException, Post, BadRequestException, Ip } from '@nestjs/common';
import { type Response } from 'express';
import { EmailService } from '../email/email.service';
import { AuthService } from '../auth/auth.service';
import { FirebaseAuthGuard, ReqWithUser } from '../auth/guards/firebase-auth.guard';
import { ResetPasswordLogsService } from '../resetPasswordLogs/resetPasswordLogs.service';
import { User } from './entities/user.entity';
import { UserService } from './user.service';

@Controller('users')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly emailService: EmailService,
    private readonly authService: AuthService,
    private readonly resetPasswordLogsService: ResetPasswordLogsService,
  ) {}
  
  @Get()
  async getAllUsers(): Promise<User[]> {
    return await this.userService.findAll();
  }

  @Patch(':id')
  @UseGuards(FirebaseAuthGuard)
  async updateUser(@Req() req: ReqWithUser, @Param('id') id: string, @Body() userData: Partial<User>): Promise<User> {
    if (req.user.uid !== id) throw new ForbiddenException();
    return await this.userService.update(id, userData);
  }

  @Delete(':id')
  @UseGuards(FirebaseAuthGuard)
  async deleteUser(@Req() req: ReqWithUser, @Param('id') id: string, @Res() res: Response): Promise<void> {
    if (req.user.uid !== id) throw new ForbiddenException();
    const deletedUser = await this.userService.delete(id);
    res.clearCookie('session').status(200).json(deletedUser);
  }

  @Get('send-verification')
  @UseGuards(FirebaseAuthGuard)
  async sendVerification(@Req() req: ReqWithUser) {
    const {
      user: { email },
    } = req;
    const verificationLink = await this.authService.generateEmailVerificationLink(email);
    await this.emailService.sendVerificationEmail(email, verificationLink);
    return { message: 'Verification email sent' };
  }

  @Post('reset-password')
  async resetPassword(@Body() body: { email: string }, @Ip() ip: string) {
    await this.resetPasswordLogsService.checkRequestRateLimit(ip);
    const { email } = body;
    const user = await this.userService.findOneByEmail(email);
    if (!user) {
      throw new BadRequestException('Email does not exist');
    }
    const verificationLink = await this.authService.generatePasswordResetLink(email);
    await this.emailService.sendResetPasswordEmail(email, verificationLink, user.name);
    return { message: 'Reset password email sent' };
  }
}
