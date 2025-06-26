import {
  BadRequestException, ConflictException,
  Controller, Get, NotFoundException, Param, Query,
  Req, Res, UseGuards, UsePipes, ValidationPipe,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { ObjectId } from 'mongodb';
import { RealIP } from 'nestjs-real-ip';
import { type Response } from 'express';
import { Types } from 'mongoose';
import { FirebaseAuthGuard, ReqWithUser } from '@/modules/auth/guards/firebase-auth.guard';
import { getOverallOfferStatus, mapBitlabsStatusToInternalStatus } from '@/utils/utils';
import { NotificationsGateway } from '@/notification/gateways/notification.gateway';
import { UserOfferService } from '../userOffer/userOffer.service';
import { UserService } from '../user/user.service';
import { OfferService } from './offer.service';
import { FindAllParams } from './dtos/FindAllParams.dto';
import { OfferWithTasks } from './types/offer.type';
import { CallBackQueryOffer } from './dtos/CallBackQueryOffer.dto';
import { CallBackGuard } from './guards/firebase-auth.guard';

@Controller('offers')
export class OfferController {
  constructor(
    private readonly offerService: OfferService,
    private readonly userOfferService: UserOfferService,
    private readonly userService: UserService,
    private readonly notificationGateway: NotificationsGateway,
  ) { }

  @Get()
  @ApiOperation({ summary: 'Get all offers' })
  @ApiResponse({ status: 200, description: 'List of offers' })
  async getOffers(
    @Query(new ValidationPipe({ transform: true })) query: FindAllParams,
    @RealIP() ip: string,
  ) {
    return await this.offerService.findAll(query, ip);
  }

  @Get('/callback')
  @UseGuards(CallBackGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({ summary: 'Handle offer callback (used by external systems)' })
  @ApiQuery({ name: 'uid', required: true })
  @ApiQuery({ name: 'offerState', required: true })
  @ApiQuery({ name: 'offerId', required: true })
  @ApiQuery({ name: 'taskId', required: true })
  @ApiQuery({ name: 'reward', required: true, type: Number })
  @ApiQuery({ name: 'tranId', required: true })
  @ApiResponse({ status: 200, description: 'Callback processed successfully' })
  async CallBack(@Query() { uid, offerState, offerId, taskId, reward, tranId }: CallBackQueryOffer) {
    const userOffer = await this.userOfferService.findOneByGameId(uid, offerId);
    const user = await this.userService.findOne(uid);
    if (!userOffer || !user) {
      throw new NotFoundException('User or user offer not found');
    }

    const isTranExists = userOffer.transactions?.some(transaction => transaction.tranId === tranId);
    if (isTranExists) {
      throw new ConflictException('Transaction already exists');
    }

    const taskIndex = userOffer.tasks.findIndex(task => task.id === taskId);
    if (taskIndex === -1) {
      throw new NotFoundException('Task not found in user offer');
    }

    const targetTask = userOffer.tasks[taskIndex];
    const newTaskStatus = mapBitlabsStatusToInternalStatus(offerState);

    if (targetTask.status === 'reconciled') {
      throw new BadRequestException('Task already reconciled');
    }

    if (newTaskStatus !== 'reconciled' && ['completed', 'reconciled'].includes(targetTask.status)) {
      throw new BadRequestException('Task already completed or reconciled');
    }

    let isRewardReceived = targetTask.rewardReceived;
    if (newTaskStatus === 'completed' && !['completed', 'reconciled'].includes(targetTask.status)) {
      isRewardReceived = await this.offerService.handleBalanceChange({
        userUid: uid,
        amount: reward,
        type: 'credit',
        reason: 'task_completed',
        relatedEntityId: taskId,
      });
    } else if (newTaskStatus === 'reconciled' && targetTask.status !== 'completed') {
      const adjustment = targetTask.price - reward;
      isRewardReceived = await this.offerService.handleBalanceChange({
        userUid: uid,
        amount: adjustment,
        type: 'credit',
        reason: 'task_reconciled',
        relatedEntityId: taskId,
      });
    } else if (newTaskStatus === 'reconciled' && targetTask.status === 'completed') {
      isRewardReceived = await this.offerService.handleBalanceChange({
        userUid: uid,
        amount: reward,
        type: 'debit',
        reason: 'task_reconciled',
        relatedEntityId: taskId,
      });
    }

    const updatedTask = {
      ...targetTask,
      status: newTaskStatus,
      completionDate: targetTask.status !== 'not-started' ? targetTask.completionDate : new Date(),
      rewardReceived: isRewardReceived,
    };

    const updatedTasks = [...userOffer.tasks];
    updatedTasks[taskIndex] = updatedTask;

    const updatedStatus = getOverallOfferStatus({ ...userOffer, tasks: updatedTasks });
    await this.userOfferService.save({
      ...userOffer,
      status: updatedStatus,
      tasks: updatedTasks,
      transactions: [
        ...(userOffer.transactions ?? []),
        {
          tranId,
        },
      ],
    });
    this.notificationGateway.sendUpdateOffer(uid, userOffer.offer._id.toString());
    return null;
  }


  @Get('/:offerId/redirect/users/:userUid')
  @ApiParam({ name: 'offerId', type: 'string' })
  @ApiParam({ name: 'userUid', type: 'string' })
  @ApiOperation({ summary: 'Redirect user to external offer URL' })
  @ApiResponse({ status: 302, description: 'Redirect to external offer URL' })
  async redirectToExternal(@Res() res: Response, @Param() params: { userUid: string, offerId: string }) {
    const { userUid, offerId } = params;

    if (!Types.ObjectId.isValid(offerId)) {
      throw new BadRequestException('Invalid offerId');
    }
    if (!userUid || userUid.length < 3) {
      throw new BadRequestException('Invalid uid');
    }

    const objectId = new ObjectId(offerId);
    const offer = await this.offerService.findOfferById(objectId);

    if (!offer) {
      throw new NotFoundException('Offer not found');
    }

    const userOffer = await this.userOfferService.findOne(userUid, objectId);
    if (!userOffer) {
      await this.userOfferService.create({
        userUid,
        status: 'in-progress',
        offer,
        tasks: offer.tasks.map(task => ({
          ...task,
          completionDate: null,
          rewardReceived: false,
          status: 'not-started',
        })),
      });
    }
    const redirectUrl = `${offer.gameUrl}${userUid}`;
    return res.redirect(302, redirectUrl);
  }

  @Get(':id')
  @UseGuards(FirebaseAuthGuard)
  @ApiOperation({ summary: 'Get specific offer with tasks' })
  @ApiResponse({ status: 200, description: 'Detailed offer with tasks', type: OfferWithTasks })
  async getOffer(@Req() req: ReqWithUser, @Param('id') id: string): Promise<OfferWithTasks> {
    const objectId = new ObjectId(id);
    const offer = await this.offerService.findOfferById(objectId);
    const userOffer = await this.userOfferService.findOne(req.user.uid, objectId);
    if (!offer) {
      throw new NotFoundException('Offer not found');
    }
    return {
      id: offer._id.toString(),
      gameId: offer.gameId,
      name: offer.name,
      price: offer.price,
      image: offer.image,
      description: offer.description,
      isAndroid: offer.isAndroid,
      isIos: offer.isIos,
      isDesktop: offer.isDesktop,
      requirements: offer.requirements,
      partner: offer.partner,
      status: userOffer ? userOffer.status : 'not-started',
      type: offer.type,
      popularity: offer.popularity,
      gameUrl: offer.gameUrl,
      tasks: userOffer ? userOffer.tasks : offer.tasks.map(task => ({ ...task, status: 'not-started' })),
    };
  }
}
