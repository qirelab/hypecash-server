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
  email: string;

  @Column({ default: new Date() })
  registrationDate: Date;

  @Column({ default: 0 })
  balance: number;

  @Column({ nullable: true })
  lastLogin: Date;

  @Column({ nullable: true })
  referralCode: string;

  @Column({ default: true })
  isActive: boolean;
}
