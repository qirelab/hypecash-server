import { Controller, Get, Query, UsePipes, ValidationPipe } from '@nestjs/common';
import { ReviewService } from './review.service';
import { Review } from './entities/review.entity';
import { QueryDto } from './dtos/Query.dto';

@Controller('reviews')
export class ReviewController {
  constructor(
    private readonly reviewService: ReviewService,
  ) { }

  @Get()
  @UsePipes(new ValidationPipe({ transform: true }))
  async getReviews(@Query() query: QueryDto): Promise<{ total: number; data: Review[] }> {
    const { limit, offset } = query;
    return await this.reviewService.findAll(limit, offset);
  }
}
