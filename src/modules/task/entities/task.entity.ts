import { Column } from 'typeorm';

export class Task {
  @Column()
  id: string;

  @Column()
  offerId: number;

  @Column()
  price: number;

  @Column()
  description: string;
}
