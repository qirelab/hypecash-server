import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MongoRepository, ObjectId, Repository } from 'typeorm';
import { PaginatedResponse } from '@/api-contracts';
import { OfferShortInfo } from '../offer/types/offer.type';
import { UserOffer } from './entities/userOffer.entity';
import { UserOfferInfo } from './types/userOffer.type';

interface UserEarningsWhereConditions {
  userUid: string;
  status?: string;
}

@Injectable()
export class UserOfferService {
  constructor(
    @InjectRepository(UserOffer, 'mongo')
    private readonly userOfferRepository: Repository<UserOffer>,
    @InjectRepository(UserOffer, 'mongo')
    private readonly userOfferRepositoryMongo: MongoRepository<UserOffer>,
  ) { }

  async findOne(userUid: string, offerId: ObjectId): Promise<UserOffer | undefined> {
    return await this.userOfferRepositoryMongo.findOne({
      where: {
        userUid,
        'offer._id': offerId,
      },
    });
  }

  async findOneByGameId(userUid: string, gameId: number): Promise<UserOffer | null> {
    return await this.userOfferRepositoryMongo.findOne({
      where: {
        userUid: userUid,
        'offer.gameId': gameId,
      },
    });
  }

  async save(updateData: Partial<UserOffer>): Promise<void> {
    await this.userOfferRepository.save(updateData);
  }

  async create(userOfferData: Partial<UserOffer>): Promise<UserOffer | null> {
    const offer = this.userOfferRepository.create(userOfferData);
    return await this.userOfferRepository.save(offer);
  }

  async getUserOffers(userUid: string, limit: number = 10, offset: number = 0): Promise<{
    meta: { total: number; offset: number; limit: number };
    data: OfferShortInfo[];
  }> {
    const [userOffers, total] = await this.userOfferRepository.findAndCount({
      where: { userUid },
      select: ['offer'],
      take: limit,
      skip: offset,
    });
    return {
      meta: {
        total,
        limit,
        offset,
      },
      data: userOffers.map(userOffer => ({
        id: userOffer.offer._id.toString(),
        name: userOffer.offer.name,
        image: userOffer.offer.image,
      })),
    };
  }

  async getOfferUserCounts(): Promise<{ _id: ObjectId; count: number }[]> {
    return this.userOfferRepositoryMongo.aggregate([
      {
        $group: {
          _id: '$offer._id',
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]).toArray() as unknown as { _id: ObjectId; count: number }[];
  }

  async getUserOfferCountByUserUid(userUid: string): Promise<number> {
    const count = await this.userOfferRepositoryMongo.count({
      userUid,
      status: { $in: ['expired', 'completed'] },
    });
    return count;
  }

  async changeStatusToExpiredByGameId(gameIds: number[], partner: string) {
    await this.userOfferRepositoryMongo.updateMany(
      {
        'offer.gameId': { $nin: gameIds },
        'offer.partner': partner,
        status: { $ne: 'expired' },
      },
      {
        $set: { status: 'expired' },
      },
    );
  }

  async getUserEarningsOffers(
    userUid: string,
    status?: string,
    limit?: number,
    offset?: number,
  ): Promise<PaginatedResponse<UserOfferInfo>> {
    const where: UserEarningsWhereConditions = { userUid };
    if (status) {
      where.status = status;
    }
    const [UserEarnings, total] = await this.userOfferRepository.findAndCount({
      where,
      take: limit,
      skip: offset,
    });

    const modifiedUserOffers: UserOfferInfo[] = UserEarnings.map(userOffer => ({
      id: userOffer.id.toString(),
      status: userOffer.status,
      tasks: userOffer.tasks,
      offer: {
        id: userOffer.offer._id.toString(),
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
