import { Column } from 'typeorm';

export class TransactionTask {
  @Column()
  tranId: string;
}
