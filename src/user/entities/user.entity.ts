import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('users')
export class User {
    @ObjectIdColumn()
    id: ObjectId;

    @Column()
    username: string;

    @Column()
    email: string;

    @Column()
    passwordHash: string;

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
