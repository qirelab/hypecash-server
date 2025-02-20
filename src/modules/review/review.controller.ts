import { Controller, Get, Query, UsePipes, ValidationPipe } from '@nestjs/common';
import { ReviewService } from './review.service';
import { Review } from './entities/review.entity';
import { ReviewQueryDto } from './dtos/ReviewQuery.dto';

@Controller('reviews')
export class ReviewController {
  constructor(
    private readonly reviewService: ReviewService,
  ) { }

  @Get()
  @UsePipes(new ValidationPipe({ transform: true }))
  async getReviews(@Query() query: ReviewQueryDto): Promise<{ total: number; data: Review[] }> {
    const limit = query.limit || 10;
    const offset = query.offset || 0;
    return await this.reviewService.findAll(limit, offset);
  }
}
