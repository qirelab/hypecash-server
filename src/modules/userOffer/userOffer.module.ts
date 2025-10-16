import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserTask } from '../userTask/entities/usertask.entity';
import { UserTaskModule } from '../userTask/userTask.module';
import { UserOfferService } from './userOffer.service';
import { UserOffer } from './entities/userOffer.entity';

@Module({
  imports: [TypeOrmModule.forFeature([UserOffer, UserTask], 'postgres'), UserTaskModule],
  controllers: [],
  providers: [UserOfferService],
  exports: [UserOfferService],
})
export class UserOfferModule { }
