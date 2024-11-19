import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('supportTickets')
export class SupportTicket {
  @ObjectIdColumn()
  id: ObjectId;

  @ObjectIdColumn()
  userId: ObjectId; 

  @Column()
  subject: string;

  @Column()
  message: string;

  @Column({ default: 'open' })
  status: string;

  @Column({ default: new Date() })
  createdAt: Date;

  @Column({ nullable: true })
  closedAt: Date;
}
