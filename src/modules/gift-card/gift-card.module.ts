import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CacheModule } from '@nestjs/cache-manager';
import { User } from '../user/entities/user.entity';
import { GiftCard } from './entities/gift-card.entity';
import { ReloadlyService } from './providers/reloadly.service';
import { GiftCardService } from './gift-card.service';
import { GiftCardController } from './gift-card.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, GiftCard], 'postgres'),
    CacheModule.register(),
  ],
  providers: [ReloadlyService, GiftCardService],
  controllers: [GiftCardController],
  exports: [ReloadlyService, GiftCardService],
})
export class GiftCardModule { }