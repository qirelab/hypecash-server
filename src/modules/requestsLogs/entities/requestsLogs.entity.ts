import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('requests_logs') // в PostgreSQL snake_case принято
export class RequestsLogs {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  ip: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  lastResetAt: Date;
}