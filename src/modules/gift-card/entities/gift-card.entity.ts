import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { User } from '@/modules/user/entities/user.entity';

@Entity('gift_cards')
export class GiftCard {
    @ApiProperty()
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ApiProperty()
    @Column()
    brandName: string;

    @ApiProperty()
    @Column({ type: 'numeric' })
    amount: number;

    @ApiProperty()
    @Column({ type: 'varchar', length: 100, nullable: true })
    cardNumber: string;

    @ApiProperty()
    @Column({ type: 'varchar', length: 100, nullable: true })
    pin: string;

    @ApiProperty()
    @Column()
    transactionId: string;

    @ApiProperty()
    @CreateDateColumn()
    createdAt: Date;

    @ApiProperty()
    @UpdateDateColumn()
    updatedAt: Date;

    @ApiProperty()
    @Column()
    userUid: string;

    @ApiProperty({ type: () => User })
    @ManyToOne(() => User, user => user.giftCards, {
      onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'userUid', referencedColumnName: 'uid' })
    user: User;
}
