import {
  BadRequestException,
  ConflictException,
  Controller, Get, NotFoundException, Param, Query,
  Req, Res, UseGuards, UseInterceptors, UsePipes, ValidationPipe,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { CacheTTL } from '@nestjs/cache-manager';
import { RealIP } from 'nestjs-real-ip';
import { type Response } from 'express';
import { DataSource } from 'typeorm';
import { InjectDataSource } from '@nestjs/typeorm';
import { FirebaseAuthGuard, ReqWithUser } from '@/modules/auth/guards/firebase-auth.guard';
import { mapBitlabsStatusToInternalStatus } from '@/utils/utils';
import { NotificationsGateway } from '@/notification/gateways/notification.gateway';
import { UserOfferService } from '../userOffer/userOffer.service';
import { UserTaskService } from '../userTask/userTask.service';
import { UserTaskStatusEnum } from '../userTask/type/userTask.type';
import { OfferCallbackTransactionService } from '../offerCallbackTransaction/offerCallbackTransaction.service';
import { OfferCallbackStatusEnum } from '../offerCallbackTransaction/types/offerCallbackTransaction.type';
import { OfferService } from './offer.service';
import { FindAllParams } from './dtos/FindAllParams.dto';
import { OfferWithTasks } from './types/offer.type';
import { CallBackQueryOffer } from './dtos/CallBackQueryOffer.dto';
import { NotikCallbackQuery } from './dtos/NotikCallBackQueryOffer.dto';
// import { CallBackGuard } from './guards/firebase-auth.guard';
// import { NotikIdsGuard } from './guards/notik-ids.guard';
import { CallBackGuard } from './guards/firebase-auth.guard';
import { CacheByLocationInterceptor } from './interceptors/cache-by-location.interceptor';

@Controller('offers')
export class OfferController {
  constructor(
    private readonly offerService: OfferService,
    private readonly userOfferService: UserOfferService,
    private readonly userTaskService: UserTaskService,
    private readonly offerCallbackTransactionService: OfferCallbackTransactionService,
    private readonly notificationGateway: NotificationsGateway,
    @InjectDataSource('postgres')
    private dataSource: DataSource,
  ) { }

  @Get()
  @UseInterceptors(CacheByLocationInterceptor)
  @CacheTTL(3600)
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
    console.log(
      'uid:', uid,
      'offerState:', offerState,
      'offerId:', offerId,
      'taskId:', taskId,
      'reward:', reward,
      'tranId:', tranId,
    );
    const transaction = await this.offerCallbackTransactionService.findByTranIdAndPartner(tranId, 'Bitlabs');
    if (transaction) {
      throw new ConflictException('Transaction already exists');
    }

    try {
      const userOffer = await this.userOfferService.findByUserUidAndGameIdAndPartner(uid, offerId, 'Bitlabs');
      if (!userOffer) {
        throw new NotFoundException('User or user offer not found');
      }

      const targetUserTask = userOffer.userTasks.find(
        (userTask) => userTask.task.taskId === taskId,
      );
      if (!targetUserTask) {
        throw new NotFoundException('Task not found in user offer');
      }
      const { id: userTaskId } = targetUserTask;

      const newTaskStatus = mapBitlabsStatusToInternalStatus(offerState);

      if (targetUserTask.status === UserTaskStatusEnum.Reconciled) {
        throw new BadRequestException('Task already reconciled');
      }

      if (
        newTaskStatus !== UserTaskStatusEnum.Reconciled &&
        [UserTaskStatusEnum.Completed, UserTaskStatusEnum.Reconciled].includes(targetUserTask.status)
      ) {
        throw new BadRequestException('Task already completed or reconciled');
      }
      await this.dataSource.manager.transaction(async (manager) => {
        const isBalanceChanged = await this.offerService.updateBalanceOnTaskStatusChange(
          uid,
          userTaskId,
          newTaskStatus,
          targetUserTask.status,
          targetUserTask.task.price,
          reward,
          manager,
        );

        await this.userTaskService.updateStatusAndReward(
          userTaskId,
          newTaskStatus,
          isBalanceChanged ? isBalanceChanged : targetUserTask.rewardReceived,
          manager,
        );
        await this.userOfferService.recalcAndUpdateStatus(userOffer.id, manager);
        await this.offerCallbackTransactionService.log({
          tranId, userUid: uid,
          gameId: offerId, taskId,
          taskState: offerState,
          reward, status: OfferCallbackStatusEnum.SUCCESS, partner: 'Bitlabs',
        });
      });

      this.notificationGateway.sendUpdateOffer(uid, userOffer.offerId);
      return { status: 'ok' };
    } catch (error) {
      await this.offerCallbackTransactionService.log({
        tranId, userUid: uid,
        gameId: offerId, taskId,
        taskState: offerState, reward,
        status: OfferCallbackStatusEnum.FAIL, partner: 'Bitlabs',
        errorMessage: error.message || 'Unknown error',
      });

      throw error;
    }
  }

  @Get('/notik')
  // @UseGuards(NotikIdsGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({ summary: 'Handle Notik postback (used by external system)' })
  @ApiQuery({ name: 'user_id', required: true })
  @ApiQuery({ name: 'txn_id', required: true })
  @ApiQuery({ name: 'amount', required: true, type: Number })
  @ApiQuery({ name: 'offer_id', required: true })
  @ApiQuery({ name: 'event_id', required: true })
  @ApiQuery({ name: 'pub_id', required: true })
  @ApiQuery({ name: 'app_id', required: true })
  @ApiResponse({ status: 200, description: 'Postback processed successfully' })
  async handleNotikCallback(@Query() query: NotikCallbackQuery) {
    const {
      user_id,
      txn_id,
      amount,
      offer_id,
      event_id,
    } = query;
    const transaction = await this.offerCallbackTransactionService.findByTranIdAndPartner(txn_id, 'Notik');
    if (transaction) {
      throw new ConflictException('Transaction already exists');
    }
    try {
      const userOffer = await this.userOfferService.findByUserUidAndGameIdAndPartner(user_id, offer_id, 'Notik');
      if (!userOffer) {
        throw new BadRequestException('User or user offer not found');
      }
      const targetUserTask = userOffer.userTasks.find(
        (userTask) => userTask.task.taskId === event_id,
      );
      if (!targetUserTask) {
        throw new NotFoundException('Task not found in user offer');
      }
      await this.dataSource.manager.transaction(async (manager) => {
        const isBalanceChanged = await this.offerService.updateBalanceOnTaskStatusChange(
          user_id, targetUserTask.id,
          UserTaskStatusEnum.Completed,
          targetUserTask.status,
          targetUserTask.task.price,
          amount,
          manager);

        await this.userTaskService.updateStatusAndReward(
          targetUserTask.id,
          UserTaskStatusEnum.Completed,
          isBalanceChanged ? isBalanceChanged : targetUserTask.rewardReceived,
          manager,
        );
        await this.userOfferService.recalcAndUpdateStatus(userOffer.id, manager);
        await this.offerCallbackTransactionService.log({
          tranId: txn_id,
          userUid: user_id,
          gameId: offer_id,
          taskId: event_id,
          taskState: UserTaskStatusEnum.Completed,
          reward: amount,
          status: OfferCallbackStatusEnum.SUCCESS,
          partner: 'Notik',
        });
      });
      this.notificationGateway.sendUpdateOffer(userOffer.userUid, userOffer.offerId);
      return { status: 'ok' };
    } catch (error) {
      await this.offerCallbackTransactionService.log({
        tranId: txn_id,
        userUid: user_id,
        gameId: offer_id,
        taskId: event_id,
        taskState: UserTaskStatusEnum.Completed,
        reward: amount,
        status: OfferCallbackStatusEnum.FAIL,
        partner: 'Notik',
        errorMessage: error.message || 'Unknown error',
      });
      throw error;
    }
  }

  @Get('/:offerId/redirect/users/:userUid')
  @ApiParam({ name: 'offerId', type: 'string' })
  @ApiParam({ name: 'userUid', type: 'string' })
  @ApiOperation({ summary: 'Redirect user to external offer URL' })
  @ApiResponse({ status: 302, description: 'Redirect to external offer URL' })
  async redirectToExternal(@Res() res: Response, @Param() params: { userUid: string, offerId: string }) {
    const { userUid, offerId } = params;
    if (!offerId) {
      throw new BadRequestException('Invalid offerId');
    }
    if (!userUid || userUid.length < 3) {
      throw new BadRequestException('Invalid uid');
    }

    const offer = await this.offerService.findOfferById(offerId);
    if (!offer) {
      throw new NotFoundException('Offer not found');
    }

    const userOffer = await this.userOfferService.findOne(userUid, offerId);
    if (!userOffer) {
      await this.userOfferService.create(userUid, offer);
    }
    const redirectUrl = await this.offerService.createRedirectUrl(offer.gameUrl, userUid, offer.partner);
    console.log(redirectUrl);
    return res.redirect(302, redirectUrl);
  }

  @Get(':id')
  @UseGuards(FirebaseAuthGuard)
  @ApiOperation({ summary: 'Get specific offer with tasks' })
  @ApiResponse({ status: 200, description: 'Detailed offer with tasks', type: OfferWithTasks })
  async getOffer(@Req() req: ReqWithUser, @Param('id') id: string): Promise<OfferWithTasks> {
    const offer = await this.offerService.findOfferById(id);
    const userOffer = await this.userOfferService.findOne(req.user.uid, id);
    if (!offer) {
      throw new NotFoundException('Offer not found');
    }
    return {
      id: offer.id,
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
      tasks: userOffer ? userOffer.userTasks.map(userTask => ({
        ...userTask.task,
        rewardReceived: userTask.rewardReceived,
        completionDate: userTask.completionDate,
        status: userTask.status,
      }))
        : offer.tasks.map(task => ({
          ...task,
          rewardReceived: false,
          completionDate: null,
          status: 'not-started',
        })),
    };
  }
}
