import { Inject, Injectable } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { AvailabilityMetodDto } from '../dtos/availability-metod.dto';
import { ProductReloadlyResponse } from './dtos/product-reloadly';
import { FindBrandByNameParams } from './dtos/find-by-name';

@Injectable()
export class ReloadlyService {
  private readonly clientId = process.env.RELOADLY_CLIENT_ID;
  private readonly clientSecret = process.env.RELOADLY_CLIENT_SECRET;
  private readonly env = process.env.RELOADLY_ENV ?? 'sandbox';
  private readonly baseHost = this.env === 'production' ? 'https://giftcards.reloadly.com' : 'https://giftcards-sandbox.reloadly.com';
  private readonly authHost = 'https://auth.reloadly.com';
  private axiosInstance: AxiosInstance;
  private token: { value: string; expiresAt: number } | null = null;
  private readonly DEFAULT_BRANDS = ['Visa', 'Google Play', 'App Store', 'Amazon'];

  constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {
    this.axiosInstance = axios.create({
      baseURL: this.baseHost,
      timeout: 15000,
      headers: {
        Accept: 'application/com.reloadly.giftcards-v1+json',
        'Content-Type': 'application/json',
      },
    });
  }

  private makeCacheKey(country: string) {
    return `reloadly:${country.toUpperCase()}`;
  }

  public async getAccessToken(): Promise<string> {
    const now = Date.now();
    if (this.token && this.token.expiresAt > now + 5000) {
      return this.token.value;
    }

    const url = `${this.authHost}/oauth/token`;
    const body = {
      client_id: this.clientId,
      client_secret: this.clientSecret,
      grant_type: 'client_credentials',
      audience: this.baseHost,
    };

    const res = await axios.post(url, body, {
      headers: { 'Content-Type': 'application/json' },
    });

    const data = res.data;
    const expiresAt = now + (data.expires_in ? data.expires_in * 1000 : 3600 * 1000);
    this.token = { value: data.access_token, expiresAt };
    return data.access_token;
  }

  async getCountryInfo(countryCode: string): Promise<string> {
    const token = await this.getAccessToken();
    const res = await this.axiosInstance.get(`/countries/${countryCode}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data.currencyCode;
  }

  async getExchangeRate(currencyCode: string): Promise<number> {
    const token = await this.getAccessToken();
    const res = await this.axiosInstance.get(`/fx-rate`, {
      headers: { Authorization: `Bearer ${token}` },
      params: {
        currencyCode,
        amount: 1,
      },
    });
    return Number(res.data.senderAmount.toFixed(2));
  }

  public async findBrandByName(name?: string, country?: string) {
    const token = await this.getAccessToken();
    const params: FindBrandByNameParams = { pageSize: 200 };
    if (name) params.productName = name;
    if (country) params.countryCode = country;

    const res = await this.axiosInstance.get('/products', {
      headers: { Authorization: `Bearer ${token}` },
      params,
    });

    const products = res.data.content || res.data || [];
    if (!Array.isArray(products) || products.length === 0) return [];
    return products.map((p) => this.normalizeProductRaw(p));
  }

  public pickBestProduct(products: Array<ProductReloadlyResponse>, desiredCurrency = 'USD', desiredAmount?: number) {
    if (!Array.isArray(products) || products.length === 0) return null;
    desiredCurrency = String(desiredCurrency ?? '').toUpperCase();

    if (desiredAmount != null) {
      const found = products.find(p =>
        p.status === 'ACTIVE' &&
        p.recipientCurrencyCode === desiredCurrency &&
        Array.isArray(p.fixedRecipientDenominations) &&
        p.fixedRecipientDenominations.map((d) => Number(d)).includes(Number(desiredAmount)),
      );
      if (found) return found;
    }

    if (desiredAmount != null) {
      const found = products.find(p =>
        p.status === 'ACTIVE' &&
        p.recipientCurrencyCode === desiredCurrency &&
        p.denominationType === 'RANGE' &&
        (p.minRecipientDenomination == null || Number(desiredAmount) >= Number(p.minRecipientDenomination)) &&
        (p.maxRecipientDenomination == null || Number(desiredAmount) <= Number(p.maxRecipientDenomination)),
      );
      if (found) return found;
    }

    if (desiredAmount != null) {
      const found = products.find(p =>
        p.status === 'ACTIVE' &&
        Array.isArray(p.fixedRecipientDenominations) &&
        p.fixedRecipientDenominations.map((d) => Number(d)).includes(Number(desiredAmount)),
      );
      if (found) return found;
    }

    if (desiredAmount != null) {
      const found = products.find(p =>
        p.status === 'ACTIVE' &&
        p.denominationType === 'RANGE' &&
        (p.minRecipientDenomination == null || Number(desiredAmount) >= Number(p.minRecipientDenomination)) &&
        (p.maxRecipientDenomination == null || Number(desiredAmount) <= Number(p.maxRecipientDenomination)),
      );
      if (found) return found;
    }

    const foundByCurrency = products.find(p => p.status === 'ACTIVE' && p.recipientCurrencyCode === desiredCurrency);
    if (foundByCurrency) return foundByCurrency;

    const fallback = products.find(p => p.status === 'ACTIVE');
    return fallback || null;
  }

  public async orderGiftCardViaProductsEndpoint(
    productId: number,
    userUid: string,
    amount: number,
    recipientEmail: string,
    senderName?: string,
  ) {
    const token = await this.getAccessToken();
    const orderBody = {
      productId: Number(productId),
      quantity: 1,
      unitPrice: Number(amount),
      customIdentifier: `${userUid}-${Date.now()}`,
      senderName: senderName,
      recipientEmail: recipientEmail,
    };

    const orderRes = await this.axiosInstance.post('/orders', orderBody, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const orderResult = orderRes.data;
    return orderResult;
  }

  public async getGiftCardCodes(transactionId: string) {
    try {
      const cardsRes = await this.axiosInstance.get(`/orders/transactions/${transactionId}/cards`, {
        headers: { Authorization: `Bearer ${await this.getAccessToken()}` },
      });
      return cardsRes.data;
    } catch (err) {
      console.error('Could not fetch cards: ' + (err as Error).message);
      return null;
    }
  }

  public async getOrderStatus(transactionId: string) {
    try {
      const orderRes = await this.axiosInstance.get(`/orders/transactions/${transactionId}`, {
        headers: { Authorization: `Bearer ${await this.getAccessToken()}` },
      });
      return orderRes.data;
    } catch (err) {
      console.error('Could not fetch order status: ' + (err as Error).message);
      return null;
    }
  }

  public async getAvailability(country: string): Promise<AvailabilityMetodDto> {
    const key = this.makeCacheKey(country);

    const cached = await this.cacheManager.get<AvailabilityMetodDto>(key);
    if (cached) {
      return cached;
    }

    const results: AvailabilityMetodDto = new AvailabilityMetodDto();

    await Promise.all(
      this.DEFAULT_BRANDS.map(async (brand) => {
        try {
          const products = await this.findBrandByName(brand, country);
          const active = Array.isArray(products) && products.some((p: ProductReloadlyResponse) => {
            const status = (p.status).toString().toUpperCase();
            return status === 'ACTIVE';
          });
          results[brand] = active;
        } catch (err) {
          results[brand] = err ? false : true;
        }
      }),
    );

    await this.cacheManager.set(key, results, 10 * 60 * 1000);
    return results;
  }

  private normalizeProductRaw(p) {
    return {
      id: p.id ?? p.productId ?? null,
      productId: p.productId ?? p.id ?? null,
      name: p.name ?? p.productName ?? '',
      status: p.status ?? 'UNKNOWN',
      denominationType: p.denominationType ?? p.raw?.denominationType ?? null,
      fixedRecipientDenominations: p.fixedRecipientDenominations ?? p.raw?.fixedRecipientDenominations ?? null,
      fixedSenderDenominations: p.fixedSenderDenominations ?? p.raw?.fixedSenderDenominations ?? null,
      recipientCurrencyCode:
        (p.recipientCurrencyCode ?? p.raw?.recipientCurrencyCode ?? p.raw?.currency ?? null)
          ? String(p.recipientCurrencyCode ?? p.raw?.recipientCurrencyCode ?? p.raw?.currency).toUpperCase() : null,
      senderCurrencyCode:
        (p.senderCurrencyCode ?? p.raw?.senderCurrencyCode ?? null)
          ? String(p.senderCurrencyCode ?? p.raw?.senderCurrencyCode).toUpperCase() : null,
      minRecipientDenomination: p.minRecipientDenomination ?? p.raw?.minRecipientDenomination ?? null,
      maxRecipientDenomination: p.maxRecipientDenomination ?? p.raw?.maxRecipientDenomination ?? null,
      recipientCurrencyToSenderCurrencyExchangeRate: p.recipientCurrencyToSenderCurrencyExchangeRate
        ?? p.raw?.recipientCurrencyToSenderCurrencyExchangeRate
        ?? p.raw?.exchangeRate ?? null,
      senderFee: p.senderFee ?? p.raw?.senderFee ?? null,
      global: p.global ?? p.raw?.global ?? false,
      raw: p.raw ?? p,
    };
  }
}
