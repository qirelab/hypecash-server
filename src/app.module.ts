import { Module } from '@nestjs/common';
import { DatabaseModule } from 'src/config/database.module';
import { SeleniumService } from './untils/selenium.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from 'src/modules/user/entities/user.entity';
import { UserModule } from './modules/user/user.module';
import { AuthModule } from './modules/auth/auth.module';
import { Offer } from './modules/offer/entities/offer.entity';
import { OfferModule } from './modules/offer/offer.module';

@Module({
  imports: [
    DatabaseModule,
    TypeOrmModule.forFeature([User, Offer]),
    UserModule,
    AuthModule,
    OfferModule,
  ],
  providers: [SeleniumService],
})
export class AppModule {}
