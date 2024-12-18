import { Controller, Get, Query, ValidationPipe } from '@nestjs/common';
import { OfferService } from './offer.service';
import { FindAllParams } from './dtos/FindAllParams.dto';

@Controller('offers')
export class OfferController {
  constructor(private readonly offerService: OfferService) { }

  @Get()
  async getOffers(
    @Query(new ValidationPipe({ transform: true })) query: FindAllParams,
  ) {
    return this.offerService.findAll(query);
  }

}
