import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Referral } from './entities/referral.entity';

@Injectable()
export class ReferralService {
  constructor(
    @InjectRepository(Referral, 'postgres')
    private readonly referralRepository: Repository<Referral>,
  ) { }

  async createReferral(referrerUserUid: string, referredUserUid: string): Promise<Referral> {
    const referral = this.referralRepository.create({
      referrerUserUid,
      referredUserUid,
      status: 'active',
      createdAt: new Date(),
    });
    return await this.referralRepository.save(referral);
  }

  async findByReferredUserUid(referredUserUid: string): Promise<Referral | undefined> {
    return await this.referralRepository.findOneBy({ referredUserUid });
  }

  async findAllByReferrerUserUid(referrerUserUid: string): Promise<Referral[] | undefined> {
    return await this.referralRepository.find({ where: { referrerUserUid }, order: { createdAt: 'DESC' } });
  }

  async getCountReferredUsers(referrerUserUid: string): Promise<number> {
    return await this.referralRepository.countBy({ referrerUserUid });
  }
}
