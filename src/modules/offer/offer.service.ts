import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Offer } from './entities/offer.entity';
import { Repository } from 'typeorm';
import { ServerDescription } from 'mongodb';
import { Cron, CronExpression } from '@nestjs/schedule';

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

  async findAll(): Promise<Offer[]> {
    return await this.offerRepository.find();
  }

  @Cron(CronExpression.EVERY_30_SECONDS)
  async fetchAndSaveOffersFromBitlabsAPI(): Promise<void> {
    try {
      const url = `${process.env.BITLABS_URL}?limit=200&skip=0`;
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
        total_points,
        icon,
        description,
        device_targeting: { operating_systems, platforms },
        is_game,
        click_url
      }) => ({
        gameId: parseInt(id) || 0,
        name: anchor,
        price: parseInt(total_points) || 0,
        image: icon,
        description: description,
        isAndroid: operating_systems.some(({ name }) => name === "android"),
        isIos: operating_systems.some(({ name }) => name === "ios"),
        isDesktop: platforms.some(({ name }) => name === "desktop"),
        type: is_game ? 'Game' : 'Other',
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
