import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { BonusCodeUsage } from './bonus-code-usage.entity';

@Entity('bonus_codes')
export class BonusCode {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty()
  @Column({ unique: true })
  code: string;

  @ApiProperty()
  @Column({ type: 'numeric' })
  bonusAmount: number;

  @ApiProperty()
  @Column({ type: 'timestamp', nullable: true })
  expiresAt: Date | null;

  @ApiProperty()
  @Column({ default: true })
  isActive: boolean;

  @ApiProperty()
  @CreateDateColumn()
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => BonusCodeUsage, (usage) => usage.bonusCode)
  usages: BonusCodeUsage[];
}


