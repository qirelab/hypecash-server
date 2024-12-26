import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Offer } from './entities/offer.entity';
import { Repository } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { FindAllParams } from './dtos/FindAllParams.dto';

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
    private readonly offerRepository: Repository<Offer>,
  ) { }

  async findOfferById(gameId: number): Promise<Offer | null> {
    return await this.offerRepository.findOne({ where: { gameId } });
  }

  async create(offerData: Partial<Offer>): Promise<Offer | null> {
    const exists = await this.findOfferById(offerData.gameId);
    if (exists) {
      return null;
    }
    const offer = this.offerRepository.create(offerData);
    return await this.offerRepository.save(offer);
  }

  async findAll({ offset, limit, type, platform, search, sort }: FindAllParams): Promise<{
    meta: { total: number; offset: number; limit: number };
    offers: Offer[];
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
      filters.$or = [
        { name: { $regex: new RegExp(search, 'i') } },
      ];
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
    return {
      meta: {
        total,
        offset,
        limit,
      },
      offers,
    };
  }

  @Cron(CronExpression.EVERY_4_HOURS)
  async fetchAndSaveOffersFromBitlabsAPI(): Promise<void> {
    try {
      const url = `${process.env.BITLABS_URL}`;
      const options = {
        method: 'GET',
        headers: {
          accept: 'application/json',
          'X-S2S-Token': process.env.BITLABS_API_KEY
        }
      };
      const response = await fetch(url, options);
      const data = await response.json();
      const offers = data.data.offers;
      const transformedOffers = offers.map(({
        id,
        anchor,
        events,
        icon,
        description,
        device_targeting: { operating_systems, platforms },
        is_game,
        click_url
      }) => ({
        gameId: parseInt(id) || 0,
        name: anchor,
        price: events.reduce((total, { points = 0 }) => total + Number(points), 0),
        image: icon,
        description: description,
        isAndroid: operating_systems.some(({ name }) => name === "android"),
        isIos: operating_systems.some(({ name }) => name === "ios"),
        isDesktop: platforms.some(({ name }) => name === "desktop"),
        type: is_game ? 'game' : 'other',
        gameUrl: click_url,
      }));
      for (const offerData of transformedOffers) {
        await this.create(offerData);
      }
    } catch (error) {
      throw new Error('Error when receiving and saving offers: ' + error.message);
    }
  }
}
