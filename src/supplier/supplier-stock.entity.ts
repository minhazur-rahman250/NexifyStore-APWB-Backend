import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { UserEntity } from '../auth/user.entity.js';
import { decimal } from '../common/money.js';
import { ProductEntity } from '../products/product.entity.js';

export type OfferStatus = 'Offered' | 'Accepted' | 'Declined';

/** A supplier offers more stock of a product. The seller accepts or declines. */
@Entity('supplier_stocks')
@Check('"quantity" > 0')
export class SupplierStockEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'supplier_id' })
  supplier: Relation<UserEntity>;

  @Index()
  @ManyToOne(() => ProductEntity, { nullable: false })
  @JoinColumn({ name: 'product_id' })
  product: Relation<ProductEntity>;

  @Column({ type: 'int' })
  quantity: number;

  /** What the seller pays for each piece. */
  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: decimal })
  price: number;

  @Column({ type: 'enum', enum: ['Offered', 'Accepted', 'Declined'], default: 'Offered' })
  status: OfferStatus;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
