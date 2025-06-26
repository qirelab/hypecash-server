import { ApiProperty } from '@nestjs/swagger';
import { ObjectId } from 'mongodb';
import { Entity, Column, ObjectIdColumn } from 'typeorm';

@Entity('users')
export class User {
  @ApiProperty({ type: String })
  @ObjectIdColumn()
  id: ObjectId;

  @ApiProperty()
  @Column()
  uid: string;

  @ApiProperty()
  @Column()
  name: string;

  @ApiProperty()
  @Column()
  avatarUrl: string;

  @ApiProperty()
  @Column()
  email: string;

  @ApiProperty()
  @Column({ default: new Date() })
  createdAt: Date;

  @ApiProperty()
  @Column({ nullable: true })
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

  @Column({ default: 1 })
  tier: number;
}
