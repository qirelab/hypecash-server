import { Transform } from 'class-transformer';
import { IsString, IsNumber, IsOptional } from 'class-validator';

export class NotikCallbackQuery {
  @IsString()
  pub_id: string;

  @IsString()
  app_id: string;

  @IsString()
  user_id: string;

  @IsOptional()
  @IsString()
  s1?: string;

  @Transform(({ value }) => parseFloat(value))
  @IsNumber()
  amount: number;

  @Transform(({ value }) => parseFloat(value))
  @IsNumber()
  payout: number;

  @IsString()
  offer_id: string;

  @IsString()
  txn_id: string;

  @IsString()
  hash: string;

  @IsOptional()
  @IsString()
  conversion_ip?: string;

  @IsOptional()
  @IsString()
  event_id?: string;

  @IsOptional()
  @IsString()
  event_name?: string;
}