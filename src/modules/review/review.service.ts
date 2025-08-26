import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from './entities/review.entity';

@Injectable()
export class ReviewService {
  constructor(
    @InjectRepository(Review, 'postgres')
    private readonly reviewRepository: Repository<Review>,
  ) { }

  async findAll(limit: number, offset: number): Promise<{ total: number; data: Review[] }> {
    const [reviews, total] = await this.reviewRepository.findAndCount({
      skip: offset,
      take: limit,
      order: { rating: 'DESC' },
    });

    return { total, data: reviews };
  }
}
