import { Controller, Get, Post, Body, UseGuards, Req } from '@nestjs/common';
import { User } from './entities/user.entity';
import { UserService } from './user.service';
import { EmailService } from '../email/email.service';
import { AuthService } from '../auth/auth.service';
import { FirebaseAuthGuard, ReqWithUser } from '../auth/guards/firebase-auth.guard';

@Controller('users')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly emailService: EmailService,
    private readonly authService: AuthService

  ) { }
  @Get()
  async getAllUsers(): Promise<User[]> {
    return await this.userService.findAll();
  }

  @Post()
  async createUser(@Body() userData: Partial<User>): Promise<User> {
    return await this.userService.create(userData);
  }

  @Post('send-verification')
  @UseGuards(FirebaseAuthGuard)
  async sendVerification(@Req() req: ReqWithUser) {
    const { user: { email } } = req;
    const verificationLink = await this.authService.generateEmailVerificationLink(email);
    await this.emailService.sendVerificationEmail(email, verificationLink);
    return { message: 'Verification email sent!' };
  }
}
