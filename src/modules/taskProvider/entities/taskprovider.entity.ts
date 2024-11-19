import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('taskProviders')
export class TaskProvider {
  @ObjectIdColumn()
  id: ObjectId;

  @Column()
  name: string;

  @Column()
  websiteUrl: string;

  @Column()
  contactEmail: string;
}
