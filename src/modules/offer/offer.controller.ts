import { Controller, Get, Query, UseGuards, ValidationPipe } from '@nestjs/common';
import { OfferService } from './offer.service';
import { FindAllParams } from './dtos/FindAllParams.dto';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';

@Controller('offers')
export class OfferController {
  constructor(private readonly offerService: OfferService) { }

  @Get()
  @UseGuards(FirebaseAuthGuard)
  async getOffers(
    @Query(new ValidationPipe({ transform: true })) query: FindAllParams,
  ) {
    return this.offerService.findAll(query);
  }

}
