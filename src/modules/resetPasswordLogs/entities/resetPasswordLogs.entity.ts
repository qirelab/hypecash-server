import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('resetPasswordLogs')
export class ResetPasswordLogs {
  @ObjectIdColumn()
  id: ObjectId;

  @Column()
  ip: string;

  @Column()
  lastResetAt: Date;
}
