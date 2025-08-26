import { ApiProperty } from '@nestjs/swagger';
import { Entity, Column, PrimaryGeneratedColumn, OneToMany } from 'typeorm';
import { Cashout } from '@/modules/cashout/entities/cashout.entity';

@Entity('users')
export class User {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty()
  @Column({ unique: true })
  uid: string;

  @ApiProperty()
  @Column()
  name: string;

  @ApiProperty()
  @Column({ nullable: true })
  avatarUrl: string;

  @ApiProperty()
  @Column()
  email: string;

  @ApiProperty()
  @Column({ default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @ApiProperty()
  @Column({ type: 'timestamp', nullable: true })
  prevLoginAt: Date;

  @ApiProperty()
  @Column({ default: false })
  private: boolean;

  @ApiProperty()
  @Column()
  signUpCountryCode: string;

  @ApiProperty()
  @Column()
  referralLink: string;

  @ApiProperty()
  @Column({ default: false })
  promoEmailsOn: boolean;

  @ApiProperty()
  @Column({ default: 0 })
  balance: number;

  @ApiProperty()
  @Column({ default: 1 })
  tier: number;

  @ApiProperty({ type: () => [Cashout] })
  @OneToMany(() => Cashout, cashout => cashout.user)
  cashouts: Cashout[];
}