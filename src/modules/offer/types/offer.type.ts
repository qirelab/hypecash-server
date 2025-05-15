import { Task } from '@/modules/task/entities/task.entity';

export interface OfferWithTasks {
  id: string;
  gameId: number;
  name: string;
  price: number;
  image: string;
  gameUrl: string;
  description: string;
  isAndroid: boolean;
  isIos: boolean;
  isDesktop: boolean;
  type: string;
  partner: string;
  status: string;
  popularity: number;
  requirements: string;
  tasks: Task[];
}

export interface OfferShortInfo {
  id: string;
  name: string;
  image: string;
}

export interface OfferMainInfo {
  id: string;
  name: string;
  type: string;
  price: number;
  image: string;
  isAndroid: boolean;
  isIos: boolean;
  isDesktop: boolean;
}
