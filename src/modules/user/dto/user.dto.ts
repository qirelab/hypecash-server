import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString, Length, IsDateString } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

export class UserDto {
    @IsString()
    @IsNotEmpty({ message: 'UID is required' })
    uid: string;

    @IsString()
    @IsNotEmpty({ message: 'Name is required' })
    name: string;

    @IsOptional()
    @IsString()
    avatarUrl?: string;

    @IsEmail({}, { message: 'Invalid email format' })
    email: string;

    @IsOptional()
    @IsBoolean()
    private?: boolean;

    @IsOptional()
    @IsString()
    @Length(2, 2, { message: 'Country code must be 2 characters long' })
    signUpCountryCode?: string;

    @IsOptional()
    @IsString()
    referralLink?: string;

    @IsOptional()
    @IsBoolean()
    promoEmailsOn?: boolean;

    @IsOptional()
    @IsString()
    @IsNotEmpty({ message: 'ID must not be empty' })
    id?: string;

    @IsOptional()
    @IsDateString({ strict: true }, { message: 'Invalid createdAt format' })
    createdAt?: Date;

    @IsOptional()
    @IsDateString({ strict: true }, { message: 'Invalid prevLoginAt format' })
    prevLoginAt?: Date;
}

export class UpdateUserDto extends PartialType(UserDto) { }
