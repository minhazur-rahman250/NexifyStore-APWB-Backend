import { Body, ConflictException, Controller, Delete, Get, Param, ParseIntPipe, Put } from '@nestjs/common';
import { IsInt, Max, Min } from 'class-validator';
import { DataSource } from 'typeorm';
import { CurrentUser, Roles } from '../auth/auth.guard.js';
import { UserEntity } from '../auth/user.entity.js';
import { total } from '../common/money.js';
import { ProductService } from '../products/product.service.js';
import { CartEntity, CartItemEntity } from './cart.entity.js';

export class QuantityDto {
  @IsInt()
  @Min(1)
  @Max(99, { message: 'You can order at most 99 of one product' })
  quantity: number;
}

/** The cart belongs to the signed-in buyer. No route takes a buyer's id. */
@Roles('buyer')
@Controller('cart')
export class CartController {
  constructor(
    private readonly db: DataSource,
    private readonly products: ProductService,
  ) {}

  @Get()
  async find(@CurrentUser() buyer: UserEntity) {
    const rows = await this.db.getRepository(CartItemEntity).find({
      where: { cart: { buyer: { id: buyer.id } } },
      relations: { product: { seller: true } },
      select: {
        id: true,
        quantity: true,
        product: {
          id: true,
          name: true,
          price: true,
          stock: true,
          picture: true,
          archived: true,
          seller: { id: true, fullName: true, status: true },
        },
      },
      order: { id: 'ASC' },
    });
    const items = rows.map(({ quantity, product: { archived, seller, ...product } }) => {
      const left = archived || seller.status !== 'active' ? 0 : product.stock;
      return { ...product, stock: left, quantity, seller: { id: seller.id, fullName: seller.fullName } };
    });
    return {
      items,
      total: total(items),
      ready: items.length > 0 && items.every((i) => i.stock >= i.quantity),
    };
  }

  @Put(':productId')
  async set(
    @CurrentUser() buyer: UserEntity,
    @Param('productId', ParseIntPipe) productId: number,
    @Body() { quantity }: QuantityDto,
  ) {
    const product = await this.products.findOne(productId);
    if (product.stock < quantity)
      throw new ConflictException(product.stock ? `Only ${product.stock} left` : 'This product is sold out');
    await this.db.getRepository(CartEntity).upsert({ buyer }, ['buyer']);
    const cart = await this.db.getRepository(CartEntity).findOneByOrFail({ buyer: { id: buyer.id } });
    await this.db
      .getRepository(CartItemEntity)
      .upsert({ cart: { id: cart.id }, product: { id: productId }, quantity }, ['cart', 'product']);
    return this.find(buyer);
  }

  @Delete(':productId')
  async remove(@CurrentUser() buyer: UserEntity, @Param('productId', ParseIntPipe) productId: number) {
    const cart = await this.db.getRepository(CartEntity).findOneBy({ buyer: { id: buyer.id } });
    if (cart)
      await this.db
        .getRepository(CartItemEntity)
        .delete({ cart: { id: cart.id }, product: { id: productId } });
    return this.find(buyer);
  }
}
