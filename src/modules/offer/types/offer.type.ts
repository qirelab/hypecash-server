import { ApiProperty } from '@nestjs/swagger';
import { Task } from '@/modules/task/entities/task.entity';

export class OfferWithTasks {
  @ApiProperty()
  id: string;
  @ApiProperty()
  gameId: number;
  @ApiProperty()
  name: string;
  @ApiProperty()
  price: number;
  @ApiProperty()
  image: string;
  @ApiProperty()
  gameUrl: string;
  @ApiProperty()
  description: string;
  @ApiProperty()
  isAndroid: boolean;
  @ApiProperty()
  isIos: boolean;
  @ApiProperty()
  isDesktop: boolean;
  @ApiProperty()
  type: string;
  @ApiProperty()
  partner: string;
  @ApiProperty()
  status: string;
  @ApiProperty()
  popularity: number;
  @ApiProperty()
  requirements: string;
  @ApiProperty({ type: [Task] })
  tasks: Task[];
}

export class OfferShortInfo {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;
}

export class OfferMainInfo {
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
}
