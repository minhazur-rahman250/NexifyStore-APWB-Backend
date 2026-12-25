import { Inject, Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { hash } from '../auth/auth.service.js';
import { type Role, UserEntity } from '../auth/user.entity.js';
import { CategoryEntity } from '../category/category.entity.js';
import { OrderEntity, OrderItemEntity, TransactionEntity } from '../orders/order.entity.js';
import { ProductEntity } from '../products/product.entity.js';
import { ReviewEntity } from '../review/review.entity.js';
import { SupplierStockEntity } from '../supplier/supplier-stock.entity.js';
import type { Config } from './config.js';
import { categories, products } from './sample-data.js';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly log = new Logger('Setup');
  constructor(
    private readonly db: DataSource,
    @Inject('CONFIG') private readonly config: Config,
  ) {}

  async onApplicationBootstrap() {
    const { admin, seedPassword } = this.config;
    const users = this.db.getRepository(UserEntity);
    if (admin && !(await users.existsBy({ role: 'admin' }))) {
      if (admin.password.length < 10) throw new Error('ADMIN_PASSWORD must have at least 10 characters.');
      await this.person('Administrator', admin.email, 'admin', admin.password);
      this.log.log('The first administrator was created.');
    }
    if (seedPassword && !(await users.existsBy({ email: 'buyer@nexify.test' }))) {
      await this.sample(seedPassword);
      this.log.log('Sample accounts and products were added.');
    }
  }

  private async person(fullName: string, email: string, role: Role, password: string) {
    return this.db.getRepository(UserEntity).save({
      fullName,
      email: email.toLowerCase(),
      role,
      status: 'active' as const,
      password: await hash(password),
      phone: '01700000000',
      address: 'Sample address, Dhaka',
    });
  }

  /** Invented people and products, so every screen has something to show. */
  private async sample(password: string) {
    if (!(await this.db.getRepository(UserEntity).existsBy({ role: 'admin' })))
      await this.person('Sample Admin', 'admin@nexify.test', 'admin', password);
    const buyer = await this.person('Nadia Karim', 'buyer@nexify.test', 'buyer', password);
    const supplier = await this.person('Padma Fibre Supply', 'supplier@nexify.test', 'supplier', password);
    const sellers = [
      await this.person('Shobuj Ghor', 'seller@nexify.test', 'seller', password),
      await this.person('Mati Studio', 'seller2@nexify.test', 'seller', password),
    ];
    const waiting = await this.person('Kochi Pata Crafts', 'waiting@nexify.test', 'seller', password);
    await this.db.getRepository(UserEntity).update(waiting.id, { status: 'pending' });
    const saved = await this.db.getRepository(CategoryEntity).save(categories.map((c) => ({ ...c })));
    const items = await this.db.getRepository(ProductEntity).save(
      products.map(({ category, seller, ...p }) => ({
        ...p,
        category: saved.find((c) => c.name === category)!,
        seller: sellers[seller]!,
      })),
    );
    const first = items[0]!;
    const order = await this.db.getRepository(OrderEntity).save({
      buyer,
      seller: first.seller,
      totalAmount: first.price,
      deliverTo: buyer.address,
      phone: buyer.phone,
      status: 'Delivered' as const,
    });
    const { name, picture, price } = first;
    await this.db
      .getRepository(OrderItemEntity)
      .insert({ order, product: first, name, picture, price, quantity: 1 });
    await this.db.getRepository(TransactionEntity).insert({ order, amount: price, status: 'Success' });
    await this.db.getRepository(ReviewEntity).insert({
      buyer,
      product: first,
      rating: 5,
      comment: 'Strong handles. I carry rice and vegetables in it every week.',
    });
    await this.db
      .getRepository(SupplierStockEntity)
      .insert({ supplier, product: first, quantity: 50, price: 210 });
  }
}
