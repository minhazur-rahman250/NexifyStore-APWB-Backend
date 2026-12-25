import { PartialType, PickType } from '@nestjs/mapped-types';
import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsString, Length, Matches, MaxLength } from 'class-validator';
import type { Role } from './user.entity.js';

export const trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
const email = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value));

export class RegisterDto {
  @trim()
  @IsString()
  @Length(2, 100, { message: 'Enter your name (2 to 100 characters)' })
  fullName: string;

  @email()
  @IsEmail({}, { message: 'Enter a valid email address' })
  @MaxLength(254)
  email: string;

  // bcrypt reads at most 72 bytes.
  @IsString()
  @Length(10, 72, { message: 'Use a password of 10 to 72 characters' })
  password: string;

  @trim()
  @Matches(/^\+?[0-9][0-9 -]{5,18}$/, { message: 'Enter a valid phone number' })
  phone: string;

  @trim()
  @IsString()
  @Length(5, 300, { message: 'Enter your full address' })
  address: string;

  // There is no "admin" here. See ADMIN_EMAIL in .env.example.
  @IsIn(['buyer', 'seller', 'supplier'], { message: 'Choose buyer, seller or supplier' })
  role: Exclude<Role, 'admin'>;
}

export class LoginDto {
  @email()
  @IsEmail({}, { message: 'Enter a valid email address' })
  email: string;

  @IsString()
  @Length(1, 72, { message: 'Enter your password' })
  password: string;
}

export class ProfileDto extends PartialType(
  PickType(RegisterDto, ['fullName', 'phone', 'address'] as const),
) {}

export class ChangePasswordDto {
  @IsString()
  @Length(1, 72)
  current: string;

  @IsString()
  @Length(10, 72, { message: 'Use a password of 10 to 72 characters' })
  next: string;
}
