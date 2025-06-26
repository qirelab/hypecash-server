import { Controller, Get, Query, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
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
  @ApiOperation({ summary: 'Get list of reviews with pagination' })
  @ApiResponse({type: [Review]})
  async getReviews(@Query() query: QueryDto): Promise<{ total: number; data: Review[] }> {
    const { limit, offset } = query;
    return await this.reviewService.findAll(limit, offset);
  }
}
