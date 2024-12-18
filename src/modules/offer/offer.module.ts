import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { OfferService } from './offer.service';
import { OfferController } from './offer.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Offer } from './entities/offer.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Offer]),
    ScheduleModule.forRoot(),
  ],
  controllers: [OfferController],
  providers: [OfferService],
})
export class OfferModule { }