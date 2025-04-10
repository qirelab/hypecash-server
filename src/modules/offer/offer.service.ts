import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ObjectId } from 'mongodb';
import { In, MongoRepository, Not, Repository } from 'typeorm';
import { TaskWithUserStatus } from '@/modules/task/types/task.type';
import { UserTask } from '../userTask/entities/usertask.entity';
import { Offer } from './entities/offer.entity';
import { FindAllParams } from './dtos/FindAllParams.dto';
import { OfferMainInfo, OfferShortInfo } from './types/offer.type';

interface FilterOption {
  $and?: { $or: Partial<Offer>[] }[];
  $or?: { name: { $regex: RegExp } }[];
  type?: string;
}

interface SortOption {
  price?: 1 | -1;
}

@Injectable()
export class OfferService {
  constructor(
    @InjectRepository(Offer)
    private readonly offerRepository: MongoRepository<Offer>,
    @InjectRepository(UserTask)
    private readonly userTaskRepository: Repository<UserTask>,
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

  async findOfferById(id: ObjectId): Promise<Offer | null> {
    return await this.offerRepository.findOneBy({ _id: id });
  }

  async create(offerData: Partial<Offer>): Promise<Offer | null> {
    const exists = await this.findOfferByGameId(offerData.gameId);
    if (exists) {
      return null;
    }
    const offer = this.offerRepository.create({ ...offerData, tasks: offerData.tasks, popularity: 4.3 });  //TODO: It should be replaced after the logic is developed
    return await this.offerRepository.save(offer);
  }

  async delete(offers: Offer[]): Promise<Offer[]> {
    return await this.offerRepository.remove(offers);
  }


  async findAll({ offset, limit, type, platform, search, sort }: FindAllParams): Promise<{
    meta: { total: number; offset: number; limit: number };
    offers: OfferMainInfo[];
  }> {
    const filters: FilterOption = {};
    if (type) {
      filters.type = type;
    }
    if (platform) {
      const platforms = platform.split(',');
      const platformFilters = [];
      platforms.forEach((plat) => {
        switch (plat) {
          case 'android':
            platformFilters.push({ isAndroid: true });
            break;
          case 'ios':
            platformFilters.push({ isIos: true });
            break;
          case 'desktop':
            platformFilters.push({ isDesktop: true });
            break;
          default:
            break;
        }
      });
      if (platformFilters.length > 0) {
        filters.$and = filters.$and || [];
        filters.$and.push({ $or: platformFilters });
      }
    }
    if (search) {
      filters.$or = [{ name: { $regex: new RegExp(search, 'i') } }];
    }
    let sortOption: SortOption = {};
    if (sort) {
      switch (sort) {
        case 'lowest':
          sortOption = { price: 1 };
          break;
        case 'highest':
          sortOption = { price: -1 };
          break;
        default:
          break;
      }
    }
    const [offers, total] = await this.offerRepository.findAndCount({
      where: filters,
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

  async getUserOffers(userUid: string, limit: number = 10, offset: number = 0): Promise<{
    meta: { total: number; offset: number; limit: number };
    data: OfferShortInfo[];
  }> {
    const [userTasks, total] = await this.userTaskRepository.findAndCount({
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
      data: userTasks.map(task => ({
        id: task.offer._id.toString(),
        name: task.offer.name,
        image: task.offer.image,
      })),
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

  @Cron(CronExpression.EVERY_4_HOURS)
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
        id, anchor, events, icon, requirements, description,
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
        tasks: events.map(({ id: taskId, name, points = 0 }) => ({
          id: taskId,
          offerId: id,
          price: Number(points),
          description: name || '',
        })),
      }),
      );
      const receivedGameIds = transformedOffers.map(offer => offer.gameId);
      const offersToDelete = await this.findOffersByGameId(receivedGameIds, 'Bitlabs');
      if (offersToDelete.length > 0) {
        await this.delete(offersToDelete);
      }
      for (const offerData of transformedOffers) {
        await this.create(offerData);
      }
    } catch (error) {
      throw new Error('Error when receiving and saving offers: ' + error.message);
    } finally {
      this.isFetching = false;
    }
  }
}
