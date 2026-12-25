import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { UserEntity } from '../auth/user.entity.js';

export const ADMIN_ACTIONS = ['Approve', 'Suspend', 'Reject', 'Warn', 'Delete', 'Ban'] as const;
export type AdminAction = (typeof ADMIN_ACTIONS)[number];

@Entity('admin_action_logs')
export class AdminActionLogEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'admin_id' })
  admin: Relation<UserEntity>;

  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'target_user_id' })
  target: Relation<UserEntity>;

  @Column({ type: 'enum', enum: ADMIN_ACTIONS })
  action: AdminAction;

  @Column({ type: 'varchar', length: 500 })
  comment: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
