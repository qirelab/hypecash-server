import { Transform } from 'class-transformer';
import { IsString, IsNumber, IsOptional, Min } from 'class-validator';

export class CallBackQueryOffer {
  @IsString()
  uid: string;

  @Transform(({ value }) => parseFloat(value))
  @IsNumber()
  @Min(0)
  reward: number;

  @Transform(({ value }) => parseFloat(value))
  @IsNumber()
  @Min(0)
  usd: number;

  @IsOptional()
  @IsString()
  offerName: string;

  @IsString()
  offerId: string;

  @IsString()
  offerState: string;

  @IsString()
  taskId: string;

  @IsOptional()
  @IsString()
  taskName: string;

  @IsOptional()
  @IsString()
  tranId?: string;
}