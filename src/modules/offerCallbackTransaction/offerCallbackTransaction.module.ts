import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OfferCallbackTransaction } from './entities/offerCallbackTransaction.entity';
import { OfferCallbackTransactionService } from './offerCallbackTransaction.service';

@Module({
  imports: [TypeOrmModule.forFeature([OfferCallbackTransaction], 'postgres')],
  providers: [OfferCallbackTransactionService],
  exports: [OfferCallbackTransactionService],
})
export class OfferCallbackTransactionModule { }
