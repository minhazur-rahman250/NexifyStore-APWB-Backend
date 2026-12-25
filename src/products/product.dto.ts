import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Length, Max, MaxLength, Min } from 'class-validator';
import { trim } from '../auth/auth.dto.js';
import { PageDto } from '../common/page.dto.js';
import { PICTURES, type Picture } from './product.entity.js';

export class ProductDto {
  @trim()
  @IsString()
  @Length(3, 120, { message: 'Enter a name of 3 to 120 characters' })
  name: string;

  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Enter a price with at most two decimals' })
  @Min(1, { message: 'The price must be at least 1 taka' })
  @Max(1_000_000)
  price: number;

  @IsInt({ message: 'Stock must be a whole number' })
  @Min(0, { message: 'Stock cannot be below zero' })
  @Max(1_000_000)
  stock: number;

  @trim()
  @IsString()
  @Length(10, 2000, { message: 'Describe the product in at least 10 characters' })
  description: string;

  @trim()
  @IsString()
  @Length(2, 160, { message: 'Say what it is made of' })
  madeOf: string;

  @trim()
  @IsString()
  @Length(2, 160, { message: 'Say what to do with it after use' })
  afterUse: string;

  @IsIn(PICTURES, { message: 'Choose one of the drawings' })
  picture: Picture;

  @IsInt({ message: 'Choose a category' })
  categoryId: number;
}
export class UpdateProductDto extends PartialType(ProductDto) {}

export const SORTS = ['newest', 'price-low', 'price-high'] as const;
export class ProductQueryDto extends PageDto {
  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(80)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  category?: number;

  @IsOptional()
  @IsIn(SORTS)
  sort?: (typeof SORTS)[number];
}
