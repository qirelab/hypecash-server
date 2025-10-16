import { ApiProperty } from '@nestjs/swagger';
import { UserTask } from '@/modules/userTask/entities/usertask.entity';

export enum OfferStatusEnum {
  NotStarted = 'not-started',
  InProgress = 'in-progress',
  Completed = 'completed',
  Expired = 'expired',
  Active = 'active',
}

export class OfferInfo {
  @ApiProperty()
  id: string;
  @ApiProperty()
  name: string;
  @ApiProperty()
  type: string;
  @ApiProperty()
  price: number;
  @ApiProperty()
  image: string;
  @ApiProperty()
  isAndroid: boolean;
  @ApiProperty()
  isIos: boolean;
  @ApiProperty()
  isDesktop: boolean;
  @ApiProperty()
  partner: string;
}

export class UserOfferInfo {
  @ApiProperty()
  id: string;
  @ApiProperty()
  status: string;
  @ApiProperty()
  offer: OfferInfo;
  @ApiProperty()
  tasks: UserTask[];
}

export class UserOfferEarnings {
  id: string;
  status: string;
  offer: {
    id: string;
    name: string;
    price: number;
    image: string;
    isAndroid: boolean;
    isIos: boolean;
    isDesktop: boolean;
    partner: string;
    type: string;
  };
  tasks: {
    id: string;
    completionDate: Date;
    rewardReceived: boolean;
    status: string;
    price: number;
    description: string;
  }[] = [];
}
