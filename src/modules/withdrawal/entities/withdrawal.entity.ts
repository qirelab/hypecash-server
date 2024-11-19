import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('withdrawals')
export class Withdrawal {
    @ObjectIdColumn()
    id: ObjectId;

    @ObjectIdColumn()
    userId: ObjectId;

    @Column()
    amount: number;

    @Column()
    paymentMethod: string;

    @Column({ default: 'pending' })
    status: string;

    @Column({ default: new Date() })
    createdAt: Date;

    @Column({ nullable: true })
    completedAt: Date;
}
