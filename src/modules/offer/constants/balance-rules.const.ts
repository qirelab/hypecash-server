import { BalanceChangeReasonEnum, BalanceChangeTypeEnum } from '@/modules/balanceTransaction/types/balanceTransaction.type';
import { UserTaskStatusEnum } from '@/modules/userTask/type/userTask.type';


export interface BalanceRule {
  condition: (
    newTaskStatus: UserTaskStatusEnum,
    currentTaskStatus: UserTaskStatusEnum,
    reward: number,
    currentTaskPrice: number
  ) => boolean;
  type: BalanceChangeTypeEnum;
  amount: (reward: number, currentTaskPrice: number) => number;
  reason: BalanceChangeReasonEnum;
}

export const BALANCE_RULES: BalanceRule[] = [
  {
    condition: (newStatus, currentStatus) =>
      newStatus === UserTaskStatusEnum.Completed &&
      ![UserTaskStatusEnum.Completed, UserTaskStatusEnum.Reconciled].includes(currentStatus),
    type: BalanceChangeTypeEnum.Credit,
    amount: (reward) => reward,
    reason: BalanceChangeReasonEnum.TaskCompleted,
  },
  {
    condition: (newStatus, currentStatus) =>
      newStatus === UserTaskStatusEnum.Reconciled &&
      currentStatus !== UserTaskStatusEnum.Completed,
    type: BalanceChangeTypeEnum.Credit,
    amount: (reward, currentTaskPrice) => currentTaskPrice - reward,
    reason: BalanceChangeReasonEnum.TaskReconciled,
  },
  {
    condition: (newStatus, currentStatus) =>
      newStatus === UserTaskStatusEnum.Reconciled &&
      currentStatus === UserTaskStatusEnum.Completed,
    type: BalanceChangeTypeEnum.Debit,
    amount: (reward) => reward,
    reason: BalanceChangeReasonEnum.TaskReconciled,
  },
];
