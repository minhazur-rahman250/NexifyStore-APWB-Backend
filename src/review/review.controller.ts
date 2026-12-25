import { Body, Controller, ForbiddenException, Param, ParseIntPipe, Put } from '@nestjs/common';
import { IsInt, IsString, Length, Max, Min } from 'class-validator';
import { DataSource } from 'typeorm';
import { trim } from '../auth/auth.dto.js';
import { CurrentUser, Roles } from '../auth/auth.guard.js';
import { UserEntity } from '../auth/user.entity.js';
import { OrderItemEntity } from '../orders/order.entity.js';
import { ReviewEntity } from './review.entity.js';

export class ReviewDto {
  @IsInt({ message: 'Choose 1 to 5' })
  @Min(1, { message: 'Choose 1 to 5' })
  @Max(5, { message: 'Choose 1 to 5' })
  rating: number;

  @trim()
  @IsString()
  @Length(3, 1000, { message: 'Write at least 3 characters' })
  comment: string;
}

@Controller('products/:id/review')
export class ReviewController {
  constructor(private readonly db: DataSource) {}

  /** One review for each buyer and product, and only after it was delivered. Sending it again replaces it. */
  @Roles('buyer')
  @Put()
  async save(
    @CurrentUser() buyer: UserEntity,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReviewDto,
  ) {
    const bought = await this.db
      .getRepository(OrderItemEntity)
      .existsBy({ product: { id }, order: { status: 'Delivered', buyer: { id: buyer.id } } });
    if (!bought) throw new ForbiddenException('You can review a product after it is delivered to you');
    await this.db
      .getRepository(ReviewEntity)
      .upsert({ rating: dto.rating, comment: dto.comment, buyer: { id: buyer.id }, product: { id } }, [
        'product',
        'buyer',
      ]);
    return { saved: true };
  }
}
