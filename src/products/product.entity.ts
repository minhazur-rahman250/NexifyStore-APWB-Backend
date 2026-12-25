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
import { CategoryEntity } from '../category/category.entity.js';
import { decimal } from '../common/money.js';

/** Sellers choose one of these drawings. Nothing is uploaded and no outside address is loaded. */
export const PICTURES = [
  'bag',
  'bottle',
  'brush',
  'soap',
  'basket',
  'cup',
  'plate',
  'notebook',
  'lamp',
  'plant',
  'cloth',
  'jar',
] as const;
export type Picture = (typeof PICTURES)[number];

@Entity('products')
@Check('"stock" >= 0')
@Check('"price" > 0')
export class ProductEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: decimal })
  price: number;

  @Column({ type: 'int' })
  stock: number;

  @Column({ type: 'varchar', length: 2000 })
  description: string;

  /** What it is made of, in the seller's words. */
  @Column({ type: 'varchar', length: 160 })
  madeOf: string;

  /** What to do with it when it is worn out. */
  @Column({ type: 'varchar', length: 160 })
  afterUse: string;

  @Column({ type: 'varchar', length: 20 })
  picture: Picture;

  /** Removed from the shop, but old orders can still show it. */
  @Column({ type: 'boolean', default: false })
  archived: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Index()
  @ManyToOne(() => CategoryEntity, { nullable: false })
  @JoinColumn({ name: 'category_id' })
  category: Relation<CategoryEntity>;

  @Index()
  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'seller_id' })
  seller: Relation<UserEntity>;
}
