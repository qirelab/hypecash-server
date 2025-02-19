import { Controller, Get, Param, Query, Req, UseGuards, ValidationPipe } from '@nestjs/common';
import { ObjectId } from 'mongodb';
import { FirebaseAuthGuard, ReqWithUser } from '@/modules/auth/guards/firebase-auth.guard';
import { TaskService } from '@/modules/task/task.service';
import { OfferService } from './offer.service';
import { FindAllParams } from './dtos/FindAllParams.dto';
import { OfferWithTasks } from './types/offer.type';

@Controller('offers')
export class OfferController {
  constructor(
    private readonly offerService: OfferService,
    private readonly taskService: TaskService,
  ) {}

  @Get()
  @UseGuards(FirebaseAuthGuard)
  async getOffers(@Query(new ValidationPipe({ transform: true })) query: FindAllParams) {
    return await this.offerService.findAll(query);
  }

  @Get(':id')
  @UseGuards(FirebaseAuthGuard)
  async getOffer(@Req() req: ReqWithUser, @Param('id') id: string): Promise<OfferWithTasks> {
    const objectId = new ObjectId(id);
    const offer = await this.offerService.findOfferById(objectId);
    const tasks = await this.taskService.findTasksWithUserStatus(req.user.uid, offer.gameId);
    const status = this.offerService.calculateStatus(tasks);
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
      status: status,
      type: offer.type,
      popularity: offer.popularity,
      gameUrl: offer.gameUrl,
      tasks: tasks,
    };
  }
}
