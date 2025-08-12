import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { User } from '@/modules/user/entities/user.entity';

@Entity('cashouts')
export class Cashout {
  @ApiProperty({ type: String })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty()
  @Column({ type: 'numeric'})
  amount: number;

  @ApiProperty()
  @Column()
  method: string;

  @ApiProperty()
  @Column()
  email: string;

  @ApiProperty()
  @Column({ type: 'varchar', length: 50, default: 'pending' })
  status: string;

  @ApiProperty()
  @Column()
  transactionId: string;

  @ApiProperty()
  @Column()
  completedAt: Date;

  @ApiProperty()
  @CreateDateColumn()
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn()
  updatedAt: Date;

  @ApiProperty()
  @Column()
  userId: string;

  @ApiProperty({ type: () => User })
  @ManyToOne(() => User, user => user.cashouts, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId', referencedColumnName: 'uid' })
  user: User;
}