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

  @Cron(CronExpression.EVERY_4_HOURS)
  async fetchAndSaveOffersFromBitlabsAPI(): Promise<void> {
    try {
      const url = 'https://api.bitlabs.ai/v2/client/offers';
      const options = {
        method: 'GET',
        headers: {
          accept: 'application/json',
          'X-Api-Token': process.env.BITLABS_API_KEY,
          'X-User-Id': process.env.BITLABS_USER_ID,
        },
      };
      const response = await fetch(url, options);
      const data = await response.json();
      const offers = data.data.offers;
      const transformedOffers = offers.map((offer) => ({
        gameId: parseInt(offer.id) || 0,
        name: offer.anchor,
        price: parseInt(offer.total_points) || 0,
        image: offer.icon_url,
        description: offer.description,
        isAndroid: offer.web_to_mobile_devices.includes('android'),
        isIos: offer.web_to_mobile_devices.includes('iphone'),
        isDesktop: !offer.web_to_mobile,
        type: offer.is_game ? 'Game' : 'Other',
        gameUrl: offer.click_url,
      }));
      for (const offerData of transformedOffers) {
        await this.create(offerData);
      }
    } catch (error) {
      throw new Error('Error when receiving and saving offers: ' + error.message);
    }
  }
}
