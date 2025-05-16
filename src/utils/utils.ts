import * as crypto from 'crypto';
import { Request } from 'express';
import { UserOffer } from '@/modules/userOffer/entities/userOffer.entity';

export const mapBitlabsStatusToInternalStatus = (status: string): 'not-started' | 'in-progress' | 'completed' | 'reconciled' => {
  switch (status.toLowerCase()) {
    case 'not-started':
      return 'not-started';
    case 'pending':
      return 'in-progress';
    case 'reconciled':
      return 'reconciled';
    case 'completed':
      return 'completed';
    default:
      return 'not-started';
  }
};

export const getOverallOfferStatus = (offer: UserOffer): 'expired' | 'not-started' | 'in-progress' | 'completed' => {
  let hasPending = false;
  let hasCompleted = false;
  let hasNotStarted = false;
  const { tasks } = offer;

  if (offer.status === 'expired') {
    return 'expired';
  }

  if (!tasks || tasks.length === 0) {
    return 'not-started';
  }

  for (const task of tasks) {
    if (task.status === 'in-progress') {
      hasPending = true;
    } else if (task.status === 'completed' || task.status === 'reconciled') {
      hasCompleted = true;
    } else if (task.status === 'not-started') {
      hasNotStarted = true;
    }
  }

  if (hasCompleted && !hasPending && !hasNotStarted) {
    return 'completed';
  } else if (hasNotStarted && !hasPending && !hasCompleted) {
    return offer.status === 'in-progress' ? 'in-progress' : 'not-started';
  } else {
    return 'in-progress';
  }
};

export const checkHash = (url: string, secretKey: string): boolean => {
  const splitUrl = url.split('&hash=');
  if (splitUrl.length !== 2) {
    return false;
  }
  const hmac = crypto.createHmac('sha1', secretKey);
  hmac.write(splitUrl[0]);
  hmac.end();
  return splitUrl[1] === hmac.read().toString('hex');
};

export const getFullUrl = (req: Request): string => {
  const protocol = req.protocol;
  const host = req.get('host');
  const originalUrl = req.originalUrl;

  return `${protocol}://${host}${originalUrl}`;
};