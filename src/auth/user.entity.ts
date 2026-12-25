import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export const ROLES = ['admin', 'seller', 'buyer', 'supplier'] as const;
export type Role = (typeof ROLES)[number];
export type UserStatus = 'pending' | 'active' | 'inactive';

@Entity('users')
export class UserEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  fullName: string;

  /** Always stored in lower case. */
  @Column({ type: 'varchar', length: 254, unique: true })
  email: string;

  /** A bcrypt hash. Left out of every query unless it is asked for by name. */
  @Column({ type: 'varchar', select: false })
  password: string;

  @Column({ type: 'varchar', length: 20 })
  phone: string;

  @Column({ type: 'varchar', length: 300 })
  address: string;

  @Column({ type: 'enum', enum: ROLES, default: 'buyer' })
  role: Role;

  /** Sellers and suppliers wait as "pending" until an administrator approves them. */
  @Column({ type: 'enum', enum: ['pending', 'active', 'inactive'], default: 'pending' })
  status: UserStatus;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
