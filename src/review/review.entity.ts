import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
} from 'typeorm';
import { UserEntity } from '../auth/user.entity.js';
import { ProductEntity } from '../products/product.entity.js';

@Entity('reviews')
@Unique(['product', 'buyer'])
@Check('"rating" BETWEEN 1 AND 5')
export class ReviewEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ProductEntity, { nullable: false })
  @JoinColumn({ name: 'product_id' })
  product: Relation<ProductEntity>;

  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'buyer_id' })
  buyer: Relation<UserEntity>;

  @Column({ type: 'int' })
  rating: number;

  @Column({ type: 'varchar', length: 1000 })
  comment: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
