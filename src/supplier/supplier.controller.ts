import {
  Body,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { IsIn, IsInt, IsNumber, Max, Min } from 'class-validator';
import { DataSource } from 'typeorm';
import { CurrentUser, Roles } from '../auth/auth.guard.js';
import { UserEntity } from '../auth/user.entity.js';
import { notify } from '../notifications/notification.entity.js';
import { ProductEntity } from '../products/product.entity.js';
import { ProductService } from '../products/product.service.js';
import { SupplierStockEntity } from './supplier-stock.entity.js';

export class OfferDto {
  @IsInt()
  productId: number;

  @IsInt({ message: 'Enter a whole number' })
  @Min(1, { message: 'Offer at least one' })
  @Max(100_000)
  quantity: number;

  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Enter a price with at most two decimals' })
  @Min(1, { message: 'The price must be at least 1 taka' })
  @Max(1_000_000)
  price: number;
}
export class AnswerDto {
  @IsIn(['Accepted', 'Declined'])
  status: 'Accepted' | 'Declined';
}

@Controller('offers')
export class SupplierController {
  constructor(
    private readonly db: DataSource,
    private readonly products: ProductService,
  ) {}

  @Roles('supplier', 'seller')
  @Get()
  findMine(@CurrentUser() user: UserEntity) {
    return this.db
      .createQueryBuilder(SupplierStockEntity, 'o')
      .innerJoin('o.supplier', 'u')
      .innerJoin('o.product', 'p')
      .innerJoin('p.seller', 's')
      .addSelect(['u.id', 'u.fullName', 'p.id', 'p.name', 'p.stock', 's.id', 's.fullName'])
      .where(user.role === 'supplier' ? 'u.id = :me' : 's.id = :me', { me: user.id })
      .orderBy('o.id', 'DESC')
      .take(100)
      .getMany();
  }

  @Roles('supplier')
  @Post()
  async create(@CurrentUser() supplier: UserEntity, @Body() { productId, ...dto }: OfferDto) {
    const product = await this.products.findOne(productId);
    return this.db.transaction(async (tx) => {
      const { id } = await tx.save(SupplierStockEntity, { ...dto, supplier, product: { id: productId } });
      await notify(
        tx,
        product.seller.id,
        'New stock offer',
        `${supplier.fullName} offers ${dto.quantity} × ${product.name}.`,
      );
      return { id };
    });
  }

  @Roles('seller')
  @Patch(':id')
  async answer(
    @CurrentUser() seller: UserEntity,
    @Param('id', ParseIntPipe) id: number,
    @Body() { status }: AnswerDto,
  ) {
    await this.db.transaction(async (tx) => {
      const offer = await tx.findOne(SupplierStockEntity, {
        where: { id, product: { seller: { id: seller.id } } },
        relations: { product: true, supplier: true },
      });
      if (!offer) throw new NotFoundException('You have no such offer');
      const { affected } = await tx.update(SupplierStockEntity, { id, status: 'Offered' }, { status });
      if (!affected) throw new ConflictException('This offer already has an answer');
      if (status === 'Accepted')
        await tx.increment(ProductEntity, { id: offer.product.id }, 'stock', offer.quantity);
      await notify(
        tx,
        offer.supplier.id,
        `Offer ${status.toLowerCase()}`,
        `${seller.fullName} ${status.toLowerCase()} your offer of ${offer.quantity} × ${offer.product.name}.`,
      );
    });
    return { id, status };
  }
}
