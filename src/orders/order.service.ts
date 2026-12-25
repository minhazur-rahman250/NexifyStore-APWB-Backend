import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, type EntityManager, In } from 'typeorm';
import { UserEntity } from '../auth/user.entity.js';
import { CartEntity, CartItemEntity } from '../cart/cart.entity.js';
import { total } from '../common/money.js';
import { PAGE_SIZE, paged } from '../common/page.dto.js';
import { notify } from '../notifications/notification.entity.js';
import { ProductEntity } from '../products/product.entity.js';
import { CheckoutDto } from './order.dto.js';
import { OrderEntity, OrderItemEntity, type OrderStatus, TransactionEntity } from './order.entity.js';

/** Who may move an order, and where to. */
const MOVES: Record<'buyer' | 'seller', Partial<Record<OrderStatus, OrderStatus[]>>> = {
  buyer: { Pending: ['Cancelled'] },
  seller: {
    Pending: ['Processing', 'Cancelled'],
    Processing: ['Shipped', 'Cancelled'],
    Shipped: ['Delivered'],
  },
};

@Injectable()
export class OrderService {
  constructor(private readonly db: DataSource) {}

  /** All or nothing: if one product is sold out, no stock moves and no order is made. */
  async checkout(buyer: UserEntity, dto: CheckoutDto) {
    return this.db.transaction(async (tx) => {
      // The lock makes a double click wait. The second one then finds an empty cart.
      const cart = await tx
        .createQueryBuilder(CartEntity, 'c')
        .setLock('pessimistic_write')
        .where('c.buyer = :id', { id: buyer.id })
        .getOne();
      const items = cart
        ? await tx.find(CartItemEntity, { where: { cart: { id: cart.id } }, relations: { product: true } })
        : [];
      if (!cart || !items.length) throw new BadRequestException('Your cart is empty');

      // Products are locked in the same order every time, so two buyers cannot block each other.
      const products = await tx.find(ProductEntity, {
        where: { id: In(items.map((i) => i.product.id)) },
        order: { id: 'ASC' },
        lock: { mode: 'pessimistic_write' },
      });
      const sellers = await tx
        .createQueryBuilder(ProductEntity, 'p')
        .innerJoinAndSelect('p.seller', 's')
        .whereInIds(products.map((p) => p.id))
        .getMany();
      const sellerOf = new Map(sellers.map((p) => [p.id, p.seller]));
      const bySeller = new Map<string, { product: ProductEntity; quantity: number }[]>();
      for (const product of products) {
        const { quantity } = items.find((i) => i.product.id === product.id)!;
        const seller = sellerOf.get(product.id)!;
        const left = product.archived || seller.status !== 'active' ? 0 : product.stock;
        if (left < quantity)
          throw new ConflictException(
            left ? `Only ${left} of "${product.name}" left` : `"${product.name}" is sold out`,
          );
        await tx.decrement(ProductEntity, { id: product.id }, 'stock', quantity);
        bySeller.set(seller.id, [...(bySeller.get(seller.id) ?? []), { product, quantity }]);
      }

      const ids: number[] = [];
      for (const [sellerId, lines] of bySeller) {
        const amount = total(lines.map((l) => ({ price: l.product.price, quantity: l.quantity })));
        const order = await tx.save(OrderEntity, {
          buyer,
          seller: { id: sellerId },
          totalAmount: amount,
          deliverTo: dto.address ?? buyer.address,
          phone: dto.phone ?? buyer.phone,
        });
        await tx.insert(
          OrderItemEntity,
          lines.map(({ product, quantity }) => ({
            order: { id: order.id },
            product: { id: product.id },
            name: product.name,
            picture: product.picture,
            price: product.price,
            quantity,
          })),
        );
        await tx.insert(TransactionEntity, { order: { id: order.id }, amount });
        await notify(tx, sellerId, 'New order', `Order ${order.id} is waiting for you.`);
        ids.push(order.id);
      }
      await tx.delete(CartItemEntity, { cart: { id: cart.id } });
      return { orders: ids };
    });
  }

  /** A buyer and a seller see only their own orders. An administrator sees all of them. */
  private visible(user: UserEntity, manager: EntityManager = this.db.manager) {
    const query = manager
      .createQueryBuilder(OrderEntity, 'o')
      .innerJoinAndSelect('o.items', 'i')
      .innerJoinAndSelect('o.transaction', 't')
      .innerJoin('o.buyer', 'b')
      .innerJoin('o.seller', 's')
      .addSelect(['b.id', 'b.fullName', 's.id', 's.fullName']);
    if (user.role === 'buyer') query.where('b.id = :me', { me: user.id });
    else if (user.role === 'seller') query.where('s.id = :me', { me: user.id });
    else if (user.role !== 'admin') query.where('1 = 0');
    return query;
  }

  async findAll(user: UserEntity, page: number) {
    const [data, count] = await this.visible(user)
      .orderBy('o.id', 'DESC')
      .skip((page - 1) * PAGE_SIZE)
      .take(PAGE_SIZE)
      .getManyAndCount();
    return paged(data, count, page);
  }

  async findOne(user: UserEntity, id: number) {
    const order = await this.visible(user).andWhere('o.id = :id', { id }).getOne();
    if (!order) throw new NotFoundException('You have no such order');
    return order;
  }

  async move(user: UserEntity, id: number, to: OrderStatus) {
    await this.db.transaction(async (tx) => {
      const order = await this.visible(user, tx).andWhere('o.id = :id', { id }).getOne();
      if (!order) throw new NotFoundException('You have no such order');
      const allowed = MOVES[user.role as 'buyer' | 'seller'][order.status] ?? [];
      if (!allowed.includes(to))
        throw new ConflictException(
          `This order is ${order.status.toLowerCase()} and cannot be ${to.toLowerCase()}`,
        );
      // The old status is part of the condition. If someone moved the order first, nothing is changed here.
      const { affected } = await tx.update(OrderEntity, { id, status: order.status }, { status: to });
      if (!affected) throw new ConflictException('This order was just changed. Load the page again.');
      if (to === 'Cancelled')
        for (const line of await tx.find(OrderItemEntity, {
          where: { order: { id } },
          relations: { product: true },
          order: { product: { id: 'ASC' } },
        }))
          await tx.increment(ProductEntity, { id: line.product.id }, 'stock', line.quantity);
      if (to === 'Delivered' || to === 'Cancelled')
        await tx.update(
          TransactionEntity,
          { order: { id } },
          { status: to === 'Delivered' ? 'Success' : 'Failed' },
        );
      const other = user.role === 'buyer' ? order.seller.id : order.buyer.id;
      await notify(
        tx,
        other,
        `Order ${id}: ${to.toLowerCase()}`,
        `${user.fullName} changed order ${id} to ${to.toLowerCase()}.`,
      );
    });
    return this.findOne(user, id);
  }
}
