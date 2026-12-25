import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { UserEntity } from '../auth/user.entity.js';
import { decimal } from '../common/money.js';
import { type Picture, ProductEntity } from '../products/product.entity.js';

export const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** One order goes to one seller. A cart with three sellers becomes three orders. */
@Entity('orders')
export class OrderEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'buyer_id' })
  buyer: Relation<UserEntity>;

  @Index()
  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'seller_id' })
  seller: Relation<UserEntity>;

  @OneToMany(() => OrderItemEntity, (item) => item.order)
  items: Relation<OrderItemEntity[]>;

  @OneToOne(() => TransactionEntity, (t) => t.order)
  transaction: Relation<TransactionEntity>;

  @Column({ type: 'numeric', precision: 14, scale: 2, transformer: decimal })
  totalAmount: number;

  /** Copied when the order is made, so a later profile change does not redirect a parcel. */
  @Column({ type: 'varchar', length: 300 })
  deliverTo: string;

  @Column({ type: 'varchar', length: 20 })
  phone: string;

  @Column({ type: 'enum', enum: ORDER_STATUSES, default: 'Pending' })
  status: OrderStatus;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

/** Name and price are copied, so an order never changes when a product does. */
@Entity('order_items')
@Check('"quantity" > 0')
export class OrderItemEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @ManyToOne(() => OrderEntity, (order) => order.items, { nullable: false })
  @JoinColumn({ name: 'order_id' })
  order: Relation<OrderEntity>;

  @Index()
  @ManyToOne(() => ProductEntity, { nullable: false })
  @JoinColumn({ name: 'product_id' })
  product: Relation<ProductEntity>;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 20 })
  picture: Picture;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: decimal })
  price: number;

  @Column({ type: 'int' })
  quantity: number;
}

/** Only cash on delivery works today. Card, bKash and Nagad each need a merchant account first. */
@Entity('transactions')
export class TransactionEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => OrderEntity, (order) => order.transaction, { nullable: false })
  @JoinColumn({ name: 'order_id' })
  order: Relation<OrderEntity>;

  @Column({ type: 'numeric', precision: 14, scale: 2, transformer: decimal })
  amount: number;

  @Column({ type: 'enum', enum: ['CashOnDelivery'], default: 'CashOnDelivery' })
  paymentMethod: 'CashOnDelivery';

  @Column({ type: 'enum', enum: ['Pending', 'Success', 'Failed'], default: 'Pending' })
  status: 'Pending' | 'Success' | 'Failed';
}
