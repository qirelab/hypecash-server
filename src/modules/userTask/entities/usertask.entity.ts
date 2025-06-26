import { Column } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Task } from '@/modules/task/entities/task.entity';

export class UserTask extends Task {
  @ApiProperty()
  @Column({ nullable: true })
  completionDate: Date;

  @ApiProperty()
  @Column({ default: false })
  rewardReceived: boolean;

  @ApiProperty()
  @Column({ default: 'not-started' })
  status: string;
}
