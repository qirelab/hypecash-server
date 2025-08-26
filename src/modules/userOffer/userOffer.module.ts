import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserOfferService } from './userOffer.service';
import { UserOffer } from './entities/userOffer.entity';

@Module({
  imports: [TypeOrmModule.forFeature([UserOffer], 'mongo')],
  controllers: [],
  providers: [UserOfferService],
  exports: [UserOfferService],
})
export class UserOfferModule { }
