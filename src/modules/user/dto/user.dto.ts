import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString, Length, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class UserDto {
    @ApiProperty()
    @IsString()
    @IsNotEmpty({ message: 'UID is required' })
    uid: string;

    @ApiProperty()
    @IsString()
    @IsNotEmpty({ message: 'Name is required' })
    name: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    avatarUrl?: string;

    @ApiProperty()
    @IsEmail({}, { message: 'Invalid email format' })
    email: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    private?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @Length(2, 2, { message: 'Country code must be 2 characters long' })
    signUpCountryCode?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    referralLink?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    promoEmailsOn?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @IsNotEmpty({ message: 'ID must not be empty' })
    id?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsDateString({ strict: true }, { message: 'Invalid createdAt format' })
    createdAt?: Date;

    @ApiPropertyOptional()
    @IsOptional()
    @IsDateString({ strict: true }, { message: 'Invalid prevLoginAt format' })
    prevLoginAt?: Date;
}

export class UpdateUserDto extends PartialType(UserDto) { }
