import { ApiProperty } from '@nestjs/swagger';

export class ProductAvailabilityDto {
    @ApiProperty()
    senderFee: number;

    @ApiProperty()
    senderFeePercentage: number;
}

export class AvailabilityMetodDto {
    @ApiProperty({
      type: ProductAvailabilityDto,
      required: false,
      nullable: true,
      description: 'Available Visa gift card product',
    })
    Visa: ProductAvailabilityDto | null;

    @ApiProperty({
      type: ProductAvailabilityDto,
      example: { senderFee: 1.0, senderFeePercentage: 1.0 },
      required: false, nullable: true,
      description: 'Available Google Play gift card product',
    })
    'Google Play': ProductAvailabilityDto | null;

    @ApiProperty({
      type: ProductAvailabilityDto,
      example: { senderFee: 1.0, senderFeePercentage: 1.0 },
      required: false, nullable: true,
      description: 'Available App Store gift card product',
    })
    'App Store': ProductAvailabilityDto | null;

    @ApiProperty({
      type: ProductAvailabilityDto,
      example: { senderFee: 1.0, senderFeePercentage: 1.0 },
      required: false, nullable: true,
      description: 'Available Amazon gift card product',
    })
    Amazon: ProductAvailabilityDto | null;
}