import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../user/entities/user.entity';
import { GiftCard } from './entities/gift-card.entity';
import { ReloadlyService } from './providers/reloadly.service';
import { GiftCardService } from './gift-card.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, GiftCard], 'postgres'),
  ],
  providers: [ReloadlyService, GiftCardService],
  exports: [ReloadlyService, GiftCardService],
})
export class GiftCardModule { }