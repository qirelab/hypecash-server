import { ApiProperty } from '@nestjs/swagger';
import { UserTask } from '@/modules/userTask/entities/usertask.entity';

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
