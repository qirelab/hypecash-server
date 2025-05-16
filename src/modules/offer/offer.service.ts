import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ObjectId } from 'mongodb';
import * as geoip from 'geoip-lite';
import { In, MongoRepository, Not } from 'typeorm';
import { TaskWithUserStatus } from '@/modules/task/types/task.type';
import { UserOfferService } from '../userOffer/userOffer.service';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import { UserService } from '../user/user.service';
import { Offer } from './entities/offer.entity';
import { FindAllParams } from './dtos/FindAllParams.dto';
import { OfferMainInfo } from './types/offer.type';


interface FilterOption {
  type?: string;
  search?: string;
  country?: string;
  platforms?: string[];
  sort?: number;
  includeExpired?: boolean;
}

interface SortOption {
  price?: 1 | -1;
  popularity?: 1 | -1;
}

@Injectable()
export class OfferService {
  constructor(
    @InjectRepository(Offer)
    private readonly offerRepository: MongoRepository<Offer>,
    private readonly userOfferService: UserOfferService,
    private readonly balanceTransactionService: BalanceTransactionService,
    private readonly userService: UserService,
  ) { }
  private isFetching = false;

  async findOfferByGameId(gameId: number): Promise<Offer | null> {
    return await this.offerRepository.findOne({ where: { gameId } });
  }

  async findOffersByGameId(gameIds: number[], partner: string): Promise<Offer[]> {
    return await this.offerRepository.find({
      where: {
        gameId: Not(In(gameIds)),
        partner: partner,
      },
    });
  }

  async changeStatusToExpiredByGameId(gameIds: number[], partner: string) {
    await this.offerRepository.update(
      {
        gameId: Not(In(gameIds)),
        partner: partner,
        status: Not('expired'),
      },
      {
        status: 'expired',
      },
    );
  }

  async handleBalanceChange(params: {
    userUid: string;
    amount: number;
    type: 'credit' | 'debit';
    reason: string;
    relatedEntityId: string;
  }): Promise<boolean> {
    const { userUid, amount, type, reason, relatedEntityId } = params;

    const balanceChanged =
      type === 'credit'
        ? await this.userService.increaseBalance(userUid, amount)
        : await this.userService.decreaseBalance(userUid, amount);

    if (balanceChanged) {
      await this.balanceTransactionService.createTransaction({
        userUid,
        amount,
        type,
        reason,
        relatedEntityId,
      });
      return true;
    }

    return false;
  }

  async findOfferById(id: ObjectId): Promise<Offer | null> {
    return await this.offerRepository.findOneBy({ _id: id });
  }

  async create(offerData: Partial<Offer>): Promise<Offer | null> {
    const exists = await this.findOfferByGameId(offerData.gameId);
    if (exists) {
      return null;
    }
    const offer = this.offerRepository.create({ ...offerData, tasks: offerData.tasks, popularity: 3 });
    return await this.offerRepository.save(offer);
  }

  async createOrUpdate(offerData: Partial<Offer>): Promise<void> {
    await this.offerRepository.updateOne(
      { gameId: offerData.gameId },
      { $set: { ...offerData, popularity: offerData.popularity ?? 3 } },
      { upsert: true },
    );
  }

  async delete(offers: Offer[]): Promise<Offer[]> {
    return await this.offerRepository.remove(offers);
  }

  buildFilters(filters: FilterOption) {
    const and = [];

    if (filters.type) {
      and.push({ type: filters.type });
    }

    if (filters.includeExpired) {
      and.push({ status: 'expired' });
    } else {
      and.push({ status: 'active' });
    }

    if (filters.search) {
      and.push({
        name: { $regex: new RegExp(filters.search, 'i') },
      });
    }

    if (filters.country) {
      and.push({
        $or: [
          { countries: { $in: [filters.country] } },
          { countries: { $exists: false } },
          { countries: { $size: 0 } },
        ],
      });
    }

    if (filters.platforms?.length) {
      const platformConditions = [];

      if (filters.platforms.includes('android')) {
        platformConditions.push({ isAndroid: true });
      }
      if (filters.platforms.includes('ios')) {
        platformConditions.push({ isIos: true });
      }
      if (filters.platforms.includes('desktop')) {
        platformConditions.push({ isDesktop: true });
      }

      if (platformConditions.length) {
        and.push({ $or: platformConditions });
      }
    }

    return and.length ? { $and: and } : {};
  }

  buildSortOption(sort?: string): SortOption {
    switch (sort) {
      case 'lowest':
        return { price: 1 };
      case 'highest':
        return { price: -1 };
      case 'popular':
        return { popularity: -1 };
      default:
        return {};
    }
  }


  async findAll(
    { offset, limit, type, platform, search, sort, includeExpired }: FindAllParams,
    ip: string,
  ): Promise<{
    meta: { total: number; offset: number; limit: number };
    offers: OfferMainInfo[];
  }> {
    const country = geoip.lookup(ip)?.country || 'BY';

    const filters: FilterOption = {
      type,
      search,
      country,
      includeExpired,
      platforms: platform?.split(',') || [],
    };

    const mongoFilter = this.buildFilters(filters);
    const sortOption = this.buildSortOption(sort);

    const [offers, total] = await this.offerRepository.findAndCount({
      where: mongoFilter,
      skip: offset,
      take: limit,
      order: sortOption,
    });

    const modifiedOffers: OfferMainInfo[] = offers.map(offer => ({
      id: offer._id.toString(),
      name: offer.name,
      type: offer.type,
      price: offer.price,
      image: offer.image,
      isAndroid: offer.isAndroid,
      isIos: offer.isIos,
      isDesktop: offer.isDesktop,
    }));

    return {
      meta: {
        total,
        offset,
        limit,
      },
      offers: modifiedOffers,
    };
  }

  calculateStatus(tasks: TaskWithUserStatus[]): string {
    if (tasks.every(task => task.status === 'completed')) {
      return 'completed';
    }
    if (tasks.some(task => task.status === 'in-progress')) {
      return 'in-progress';
    }
    return 'not-started';
  }

  @Cron(CronExpression.EVERY_2_HOURS)
  async fetchAndSaveOffersFromBitlabsAPI(): Promise<void> {
    if (this.isFetching) {
      return;
    }
    try {
      this.isFetching = true;
      const url = `${process.env.BITLABS_URL}`;
      const options = {
        method: 'GET',
        headers: {
          accept: 'application/json',
          'X-S2S-Token': process.env.BITLABS_API_KEY,
        },
      };
      const response = await fetch(url, options);
      const data = await response.json();
      const offers = data.data.offers;

      const transformedOffers = offers.map(({
        id, anchor, events, icon, requirements, description, geo_targeting,
        device_targeting: { operating_systems, platforms }, is_game, click_url,
      }) => ({
        gameId: parseInt(id) || 0,
        name: anchor,
        price: events.reduce((total, { points = 0 }) => total + Number(points), 0),
        image: icon,
        description: description,
        isAndroid: operating_systems.some(({ name }) => name === 'android'),
        isIos: operating_systems.some(({ name }) => name === 'ios'),
        isDesktop: platforms.some(({ name }) => name === 'desktop'),
        type: is_game ? 'game' : 'other',
        gameUrl: click_url,
        requirements: requirements,
        partner: 'Bitlabs',
        countries: geo_targeting.countries.map(country => country.country_code),
        status: 'active',
        tasks: events.map(({ id: taskId, name, points = 0 }) => ({
          id: taskId,
          offerId: id,
          price: Number(points),
          description: name || '',
        })),
      }),
      );

      const receivedGameIds = transformedOffers.map(offer => offer.gameId);
      await this.changeStatusToExpiredByGameId(receivedGameIds, 'Bitlabs');
      await this.userOfferService.changeStatusToExpiredByGameId(receivedGameIds, 'Bitlabs');
      for (const offerData of transformedOffers) {
        await this.createOrUpdate(offerData);
      }
    } catch (error) {
      console.log(error);
      throw new Error('Error when receiving and saving offers: ' + error.message);
    } finally {
      this.isFetching = false;
    }
  }

  @Cron(CronExpression.EVERY_30_SECONDS)
  async calculatePopularity(): Promise<void> {
    const aggregation = await this.userOfferService.getOfferUserCounts();
    const maxCount = aggregation.length > 0 ? aggregation[0].count : 0;
    const bulkOps = aggregation.map(item => {
      const percentage = (item.count / maxCount) * 100;
      let popularity = 3;
      if (percentage >= 70) popularity = 5;
      else if (percentage >= 50) popularity = 4;
      return {
        updateOne: {
          filter: { _id: item._id },
          update: { $set: { popularity } },
        },
      };
    });
    if (bulkOps.length > 0) {
      await this.offerRepository.bulkWrite(bulkOps);
    }
  }
}
