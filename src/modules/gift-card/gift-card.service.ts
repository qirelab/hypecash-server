import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { GiftCard } from './entities/gift-card.entity';

@Injectable()
export class GiftCardService {
  constructor(
        @InjectRepository(GiftCard, 'postgres')
        private readonly giftCardRepository: Repository<GiftCard>,
  ) { }

  async create(
    giftCardData: Partial<GiftCard>,
    manager?: EntityManager,
  ): Promise<GiftCard> {
    const repo = manager ? manager.getRepository(GiftCard) : this.giftCardRepository;
    const giftCard = repo.create(giftCardData);
    return await repo.save(giftCard);
  }

  async findAllByUserUID(uid: string): Promise<GiftCard[]> {
    return await this.giftCardRepository.find({
      where: {
        user: { uid },
      },
      relations: ['user'],
    });
  }

  async findOne(id: string): Promise<GiftCard> {
    const giftCard = await this.giftCardRepository.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!giftCard) {
      throw new NotFoundException(`Gift card with id ${id} not found`);
    }
    return giftCard;
  }

  async findOneWithFilters(filters: Partial<GiftCard>, manager?: EntityManager): Promise<GiftCard> {
    const repo = manager ? manager.getRepository(GiftCard) : this.giftCardRepository;
    return await repo.findOne({
      where: filters,
      relations: ['user'],
    });
  }

  async update(id: string, updateData: Partial<GiftCard>, manager?: EntityManager): Promise<GiftCard> {
    const repo = manager ? manager.getRepository(GiftCard) : this.giftCardRepository;
    const giftCard = await repo.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!giftCard) {
      throw new NotFoundException(`Gift card with id ${id} not found`);
    }
    await repo.update(id, updateData);
    return repo.findOne({
      where: { id },
      relations: ['user'],
    });
  }
}
