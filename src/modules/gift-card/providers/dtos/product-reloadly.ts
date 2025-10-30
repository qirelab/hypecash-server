export class ProductReloadlyResponse {
  id: number;
  productId: number;
  name: string;
  status: string;
  denominationType: string;
  fixedRecipientDenominations: number[];
  fixedSenderDenominations: number[];
  recipientCurrencyCode: string;
  senderCurrencyCode: string;
  minRecipientDenomination: number;
  maxRecipientDenomination: number;
  recipientCurrencyToSenderCurrencyExchangeRate: number;
  senderFee: number;
  global: boolean;
  raw: object;
}