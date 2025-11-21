import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { PaginatedResponse } from '@/api-contracts';
import { calculateStatusForOffer } from '@/utils/utils';
import { OfferShortInfo } from '../offer/types/offer.type';
import { UserTaskService } from '../userTask/userTask.service';
import { Offer } from '../offer/entities/offer.entity';
import { UserOffer } from './entities/userOffer.entity';
import { OfferStatusEnum, UserOfferEarnings } from './types/userOffer.type';

interface UserEarningsWhereConditions {
  userUid: string;
  status?: OfferStatusEnum;
}

@Injectable()
export class UserOfferService {
  constructor(
    @InjectRepository(UserOffer, 'postgres')
    private readonly userOfferRepository: Repository<UserOffer>,
    private readonly userTaskService: UserTaskService,
  ) { }

  async findByUserUidAndGameIdAndPartner(userUid: string, gameId: string, partner: string): Promise<UserOffer> {
    const userOffer = await this.userOfferRepository.findOne({
      where: {
        userUid,
        offer: {
          gameId,
          partner,
        },
      },
    });

    if (!userOffer) {
      throw new NotFoundException(`UserOffer not found for userUid=${userUid}, gameId=${gameId}, parntner=${partner}`);
    }

    return userOffer;
  }

  async findOne(userUid: string, offerId: string): Promise<UserOffer | null> {
    return await this.userOfferRepository.findOne({
      where: {
        userUid,
        offerId,
      },
      order: {
        userTasks: {
          task: {
            position: 'ASC',
          },
        },
      },
    });
  }

  async save(updateData: Partial<UserOffer>): Promise<void> {
    await this.userOfferRepository.save(updateData);
  }

  async create(userUid: string, offer: Offer): Promise<UserOffer> {
    const userOffer = this.userOfferRepository.create({
      userUid,
      offerId: offer.id,
      status: OfferStatusEnum.InProgress,
    });
    const savedUserOffer = await this.userOfferRepository.save(userOffer);

    if (offer.tasks?.length) {
      await this.userTaskService.createMany(
        savedUserOffer.id,
        offer.tasks.map((task) => ({
          ...task,
          completionDate: null,
          rewardReceived: false,
          status: 'not-started',
        })),
      );
    }

    return savedUserOffer;
  }

  async getUserOffers(
    userUid: string,
    limit: number = 10,
    offset: number = 0,
  ): Promise<{
    meta: { total: number; offset: number; limit: number };
    data: OfferShortInfo[];
  }> {
    const [userOffers, total] = await this.userOfferRepository.findAndCount({
      where: { userUid },
      take: limit,
      skip: offset,
      relations: ['offer'],
      order: {
        createdAt: 'DESC',
      },
    });
    return {
      meta: {
        total,
        limit,
        offset,
      },
      data: userOffers.map((userOffer) => ({
        id: userOffer.offer.id,
        name: userOffer.offer.name,
        image: userOffer.offer.image,
        price: userOffer.offer.price,
      })),
    };
  }

  async expireUserOffersByOfferIds(offerIds: string[]): Promise<void> {
    if (!offerIds.length) return;

    await this.userOfferRepository.update({ offerId: In(offerIds) }, { status: OfferStatusEnum.Expired });
  }

  async recalcAndUpdateStatus(userOfferId: string, manager?: EntityManager): Promise<void> {
    const repo = manager ? manager.getRepository(UserOffer) : this.userOfferRepository;
    const userOffer = await repo.findOne({
      where: { id: userOfferId },
    });

    if (!userOffer) {
      throw new NotFoundException('UserOffer not found');
    }

    const allStatuses = userOffer.userTasks.map((ut) => ut.status);
    const newStatus = calculateStatusForOffer(allStatuses);

    if (userOffer.status !== newStatus) {
      await repo.save({ ...userOffer, status: newStatus });
    }
  }

  async getOfferUserCounts(): Promise<{ offerId: string; count: number }[]> {
    const raw = await this.userOfferRepository
      .createQueryBuilder('userOffer')
      .select('userOffer.offerId', 'offerId')
      .addSelect('COUNT(*)', 'count')
      .groupBy('userOffer.offerId')
      .orderBy('count', 'DESC')
      .getRawMany<{ offerId: string; count: string }>();

    return raw.map((r) => ({
      offerId: r.offerId,
      count: Number(r.count),
    }));
  }

  async getCompletedUserOfferCountByUserUid(userUid: string): Promise<number> {
    const count = await this.userOfferRepository.count({
      where: {
        userUid,
        status: In(['expired', 'completed']),
      },
    });

    return count;
  }

  async getUserEarningsOffers(
    userUid: string,
    status?: OfferStatusEnum,
    limit?: number,
    offset?: number,
  ): Promise<PaginatedResponse<UserOfferEarnings>> {
    const whereForTotal: UserEarningsWhereConditions = { userUid };
    if (status) {
      whereForTotal.status = status;
    }
    const total = await this.userOfferRepository.count({
      where: whereForTotal,
    });

    const whereForData: UserEarningsWhereConditions = { userUid };
    const UserEarnings = await this.userOfferRepository.find({
      where: whereForData,
      take: limit,
      skip: offset,
      order: { createdAt: 'DESC' },
      relations: ['offer'],
    });

    const modifiedUserOffers: UserOfferEarnings[] = UserEarnings.map((userOffer) => ({
      id: userOffer.id,
      status: userOffer.status,
      tasks: userOffer.userTasks.map((userTask) => ({
        id: userTask.id,
        completionDate: userTask.completionDate,
        rewardReceived: userTask.rewardReceived,
        status: userTask.status,
        price: userTask.task.price,
        description: userTask.task.description,
      })),
      offer: {
        id: userOffer.offer.id,
        name: userOffer.offer.name,
        type: userOffer.offer.type,
        price: userOffer.offer.price,
        image: userOffer.offer.image,
        isAndroid: userOffer.offer.isAndroid,
        isIos: userOffer.offer.isIos,
        isDesktop: userOffer.offer.isDesktop,
        partner: userOffer.offer.partner,
      },
    }));

    return {
      data: modifiedUserOffers,
      meta: {
        total,
        limit: limit || modifiedUserOffers.length,
        offset: offset || 0,
      },
    };
  }
}
