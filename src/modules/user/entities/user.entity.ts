import { ObjectId } from 'mongodb';
import { Entity, Column, ObjectIdColumn } from 'typeorm';

@Entity('users')
export class User {
  @ObjectIdColumn()
  id: ObjectId;

  @Column()
  uid: string;

  @Column()
  name: string;

  @Column()
  avatarUrl: string;

  @Column()
  email: string;

  @Column({ default: new Date() })
  createdAt: Date;

  @Column({ nullable: true })
  prevLoginAt: Date;

  @Column({ default: false })
  private: boolean;

  @Column()
  signUpCountryCode: string;

  @Column()
  referralLink: string;

  @Column({ default: false })
  promoEmailsOn: boolean;

  @Column({ default: 0 })
  balance: number;

  @Column({ default: 1 })
  tier: number;
}
