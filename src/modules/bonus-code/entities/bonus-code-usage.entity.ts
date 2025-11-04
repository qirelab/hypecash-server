import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { User } from '@/modules/user/entities/user.entity';
import { BonusCode } from './bonus-code.entity';

@Entity('bonus_code_usages')
export class BonusCodeUsage {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty()
  @Column()
  bonusCodeId: string;

  @ApiProperty()
  @Column()
  userUid: string;

  @ApiProperty()
  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => BonusCode, (bonusCode) => bonusCode.usages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'bonusCodeId' })
  bonusCode: BonusCode;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userUid', referencedColumnName: 'uid' })
  user: User;
}


