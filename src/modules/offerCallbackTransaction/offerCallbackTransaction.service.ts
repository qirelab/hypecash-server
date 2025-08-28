import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OfferCallbackTransaction } from './entities/offerCallbackTransaction.entity';
import { OfferCallbackStatusEnum } from './types/offerCallbackTransaction.type';

@Injectable()
export class OfferCallbackTransactionService {
  constructor(
    @InjectRepository(OfferCallbackTransaction, 'postgres')
    private readonly OfferCallbackTransactionRepository: Repository<OfferCallbackTransaction>,
  ) { }

  async log(data: {
    tranId: string,
    userUid: string,
    gameId: string,
    taskId: string,
    taskState: string,
    partner: string,
    reward: number,
    status: OfferCallbackStatusEnum,
    errorMessage?: string,
  }) {
    const log = this.OfferCallbackTransactionRepository.create({ ...data });
    return this.OfferCallbackTransactionRepository.save(log);
  }

  async findByTranIdAndPartner(tranId: string, partner: string): Promise<OfferCallbackTransaction | null> {
    return await this.OfferCallbackTransactionRepository.findOne({
      where: { tranId, partner },
    });
  }
}
