export interface PayPalWebhookBase<T> {
  id: string;
  event_version: string;
  create_time: string;
  resource_type: string;
  event_type: string;
  summary: string;
  resource: T;
  links: {
    href: string;
    rel: string;
    method: string;
  }[];
}

export interface PayPalPayoutsItemResource {
  payout_item_id: string;
  transaction_id: string;
  transaction_status: string;
  payout_item_fee: {
    currency: string;
    value: string;
  };
  payout_batch_id: string;
  payout_item: {
    recipient_type: string;
    amount: {
      currency: string;
      value: string;
    };
    note: string;
    receiver: string;
    sender_item_id: string;
  };
  time_processed: string;
  links: {
    href: string;
    rel: string;
    method: string;
  }[];
}

export interface PayPalCreatePayoutResponse {
  batch_header: {
    payout_batch_id: string;
    batch_status: 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'DENIED';
    sender_batch_header: {
      sender_batch_id: string;
      email_subject: string;
      email_message: string;
    };
  };
  links: {
    href: string;
    rel: string;
    method: string;
    encType?: string;
  }[];
  httpStatusCode: number;
}

