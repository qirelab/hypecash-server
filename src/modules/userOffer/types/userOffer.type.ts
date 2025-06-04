import { UserTask } from '@/modules/userTask/entities/usertask.entity';

export interface UserOfferInfo {
  id: string;
  status: string;
  offer: OfferInfo;
  tasks: UserTask[];
}

export interface OfferInfo {
  id: string;
  name: string;
  type: string;
  price: number;
  image: string;
  isAndroid: boolean;
  isIos: boolean;
  isDesktop: boolean;
  partner: string;
}
