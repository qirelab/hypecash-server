import {
  Controller, Get, Body, Delete, Patch, Param, Res,
  UseGuards, Req, ForbiddenException, Post, BadRequestException, Ip,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { type Response } from 'express';
import { APP_CONSTANTS } from '@/constants';
import { EmailService } from '@/modules/email/email.service';
import { AuthService } from '@/modules/auth/auth.service';
import { FirebaseAuthGuard, ReqWithUser } from '@/modules/auth/guards/firebase-auth.guard';
import { RequestsLogsService } from '@/modules/requestsLogs/requestsLogs.service';
import { PaginatedResponse } from '@/api-contracts';
import { OfferShortInfo } from '../offer/types/offer.type';
import { UserOfferService } from '../userOffer/userOffer.service';
import { CashoutService } from '../cashout/cashout.service';
import { Cashout } from '../cashout/entities/cashout.entity';
import { OfferStatusEnum, UserOfferEarnings, UserOfferInfo } from '../userOffer/types/userOffer.type';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import { ReferralService } from '../referral/referral.service';
import { User } from './entities/user.entity';
import { UserService } from './user.service';
import { UpdateUserDto } from './dto/user.dto';
import { UserStatistic } from './types/user.type';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { SendVerificationDto } from './dto/send-verification.dto';

@ApiTags('Users')
@Controller('users')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly emailService: EmailService,
    private readonly authService: AuthService,
    private readonly requestsLogsService: RequestsLogsService,
    private readonly userOfferService: UserOfferService,
    private readonly cashoutService: CashoutService,
    private readonly balanceTransactionService: BalanceTransactionService,
    private readonly referralService: ReferralService,
  ) { }

  @Get()
  @ApiOperation({ summary: 'Get all users' })
  @ApiResponse({ status: 200, description: 'List of users', type: [User] })
  async getAllUsers(): Promise<User[]> {
    return await this.userService.findAll();
  }

  @Patch(':id')
  @UseGuards(FirebaseAuthGuard)
  @ApiOperation({ summary: 'Update user by ID' })
  @ApiResponse({ status: 200, description: 'User updated', type: User })
  async updateUser(@Req() req: ReqWithUser, @Param('id') id: string, @Body() userData: UpdateUserDto): Promise<User | string> {
    if (req.user.uid !== id) throw new ForbiddenException();
    const updatedUser = await this.userService.update(id, userData);
    if (userData.email) {
      return await this.authService.createFirebaseToken(id);
    }
    return { ...updatedUser };
  }

  @Delete(':id')
  @UseGuards(FirebaseAuthGuard)
  @ApiOperation({ summary: 'Delete user by ID' })
  @ApiResponse({ status: 200, description: 'User deleted' })
  async deleteUser(@Req() req: ReqWithUser, @Param('id') id: string, @Res() res: Response): Promise<void> {
    if (req.user.uid !== id) throw new ForbiddenException();
    await this.userService.delete(id);
    res.clearCookie('session', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      domain: process.env.NODE_ENV === 'production' ? '.hypecash.com' : undefined,
    }).status(200).json();
  }

  @Post('send-verification')
  @UseGuards(FirebaseAuthGuard)
  @ApiOperation({ summary: 'Send verification email' })
  @ApiResponse({ status: 201, description: 'Verification email sent' })
  async sendVerification(@Req() req: ReqWithUser, @Body() body: SendVerificationDto, @Ip() ip: string) {
    await this.authService.checkCaptchaToken(body.token);
    const check = await this.requestsLogsService.checkRequestRateLimit(ip, APP_CONSTANTS.VERIFICATION_EMAIL_INTERVAL);
    if (!check) {
      throw new BadRequestException('You can resend the confirmation email after 10 minutes');
    }
    const { email } = req.user;
    const verificationLink = await this.authService.generateEmailVerificationLink(email);
    await this.emailService.sendVerificationEmail(email, verificationLink);
    return { message: 'Verification email sent' };
  }

  @Post('reset-password')
  @ApiOperation({ summary: 'Send reset password email' })
  @ApiResponse({ status: 201, description: 'Reset password email sent' })
  async resetPassword(@Body() body: ResetPasswordDto, @Ip() ip: string) {
    const check = await this.requestsLogsService.checkRequestRateLimit(ip, APP_CONSTANTS.EMAIL_REESET_PASSWORD_INTERVAL_MS);
    if (!check) {
      throw new BadRequestException('Please wait a minute before attempting this action again');
    }
    const { email, locale } = body;
    console.log(locale);
    const user = await this.userService.findOneByEmail(email);
    if (!user) {
      throw new BadRequestException('Email does not exist');
    }
    const verificationLink = await this.authService.generatePasswordResetLink(email, locale);
    console.log(verificationLink);
    await this.emailService.sendResetPasswordEmail(email, verificationLink, user.name);
    return { message: 'Reset password email sent' };
  }

  @Get('offers')
  @UseGuards(FirebaseAuthGuard)
  @ApiOperation({ summary: 'Get user offers' })
  @ApiResponse({ status: 200, description: 'User offers', type: [OfferShortInfo] })
  async getOffers(
    @Req() req: ReqWithUser,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<{
    meta: { total: number; offset: number; limit: number };
    data: OfferShortInfo[];
  }> {
    const parsedLimit = limit ? parseInt(limit, 10) : 10;
    const parsedOffset = offset ? parseInt(offset, 10) : 0;
    return this.userOfferService.getUserOffers(req.user.uid, parsedLimit, parsedOffset);
  }

  @Get('earnings')
  @UseGuards(FirebaseAuthGuard)
  @ApiOperation({ summary: 'Get user earnings' })
  @ApiResponse({ status: 200, description: 'User offers', type: [PaginatedResponse<UserOfferInfo>] })
  async getFilteredEarnings(
    @Req() req: ReqWithUser,
    @Query('status') status?: OfferStatusEnum,
    @Query('type') type?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ): Promise<PaginatedResponse<UserOfferEarnings>> {
    let result: PaginatedResponse<UserOfferEarnings> = {
      data: [],
      meta: {
        total: 0,
        limit: limit || 0,
        offset: offset || 0,
      },
    };
    if (type === 'offer') {
      result = await this.userOfferService.getUserEarningsOffers(
        req.user.uid,
        status,
        limit,
        offset,
      );
    }
    return result;
  }

  @Get('stats')
  @UseGuards(FirebaseAuthGuard)
  @ApiOperation({ summary: 'Get user statistics' })
  @ApiResponse({ status: 200, description: 'User statistics', type: UserStatistic })
  async getUserStats(@Req() req: ReqWithUser): Promise<UserStatistic> {
    const { uid } = req.user;
    const earning = await this.balanceTransactionService.getTotalEarnedByUserUid(uid);
    const last30days = await this.balanceTransactionService.getTotalEarnedByUserUidThirtyDaysAgo(uid);
    const referralClaims = await this.balanceTransactionService.calculateReferralClaims(uid);
    const countCompletedOffers = await this.userOfferService.getCompletedUserOfferCountByUserUid(uid);
    const countUserReffer = await this.referralService.getCountReferredUsers(uid);
    return {
      earnings: {
        earning,
        last30days,
        referral: referralClaims,
      },
      countUserReffer,
      countCompletedOffers,
    };
  }

  @Get('cashouts')
  @UseGuards(FirebaseAuthGuard)
  @ApiOperation({ summary: 'Get user cashout history' })
  @ApiResponse({ status: 200, description: 'Cashout records', type: [Cashout] })
  async getUserCashout(@Req() req: ReqWithUser): Promise<Cashout[]> {
    return await this.cashoutService.findAllByUserUID(req.user.uid);
  }
}