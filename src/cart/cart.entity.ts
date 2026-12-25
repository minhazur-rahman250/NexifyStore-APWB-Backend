import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
} from 'typeorm';
import { UserEntity } from '../auth/user.entity.js';
import { ProductEntity } from '../products/product.entity.js';

@Entity('carts')
export class CartEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'buyer_id' })
  buyer: Relation<UserEntity>;

  @OneToMany(() => CartItemEntity, (item) => item.cart)
  items: Relation<CartItemEntity[]>;
}

/** A cart keeps no price. The price always comes from the product. */
@Entity('cart_items')
@Unique(['cart', 'product'])
@Check('"quantity" > 0')
export class CartItemEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CartEntity, (cart) => cart.items, { nullable: false })
  @JoinColumn({ name: 'cart_id' })
  cart: Relation<CartEntity>;

  @ManyToOne(() => ProductEntity, { nullable: false })
  @JoinColumn({ name: 'product_id' })
  product: Relation<ProductEntity>;

  @Column({ type: 'int' })
  quantity: number;
}
