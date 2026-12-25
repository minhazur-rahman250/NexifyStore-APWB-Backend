import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import { DataSource } from 'typeorm';
import { trim } from '../auth/auth.dto.js';
import { CurrentUser, Roles } from '../auth/auth.guard.js';
import { type Role, ROLES, UserEntity, type UserStatus } from '../auth/user.entity.js';
import { PAGE_SIZE, paged, PageDto } from '../common/page.dto.js';
import { notify } from '../notifications/notification.entity.js';
import { OrderEntity } from '../orders/order.entity.js';
import { ProductEntity } from '../products/product.entity.js';
import { ADMIN_ACTIONS, type AdminAction, AdminActionLogEntity } from './admin-action-log.entity.js';

export class ActionDto {
  @IsIn(ADMIN_ACTIONS)
  action: AdminAction;

  @trim()
  @IsString()
  @Length(3, 500, { message: 'Write a reason of at least 3 characters' })
  comment: string;
}
export class UserQueryDto extends PageDto {
  @IsOptional()
  @IsIn(ROLES)
  role?: Role;

  @IsOptional()
  @IsIn(['pending', 'active', 'inactive'])
  status?: UserStatus;
}

/** From which status an action is possible, and the status after it. */
const RULES: Record<AdminAction, { from: UserStatus[]; to?: UserStatus }> = {
  Approve: { from: ['pending', 'inactive'], to: 'active' },
  Reject: { from: ['pending'], to: 'inactive' },
  Suspend: { from: ['active'], to: 'inactive' },
  Ban: { from: ['active', 'pending'], to: 'inactive' },
  Warn: { from: ['active'] },
  Delete: { from: ['pending', 'active', 'inactive'], to: 'inactive' },
};

@Roles('admin')
@Controller('admin')
export class AdminController {
  constructor(private readonly db: DataSource) {}

  @Get('stats')
  async stats() {
    const users = await this.db
      .createQueryBuilder(UserEntity, 'u')
      .select(['u.role AS role', 'u.status AS status', 'count(*)::int AS count'])
      .groupBy('u.role, u.status')
      .getRawMany<{ role: Role; status: UserStatus; count: number }>();
    const orders = await this.db
      .createQueryBuilder(OrderEntity, 'o')
      .select(['o.status AS status', 'count(*)::int AS count', 'sum(o.totalAmount)::float AS amount'])
      .groupBy('o.status')
      .getRawMany<{ status: string; count: number; amount: number }>();
    return {
      users,
      orders,
      products: await this.db.getRepository(ProductEntity).countBy({ archived: false }),
    };
  }

  @Get('users')
  async users(@Query() { page, role, status }: UserQueryDto) {
    const [data, count] = await this.db.getRepository(UserEntity).findAndCount({
      where: { ...(role && { role }), ...(status && { status }) },
      order: { createdAt: 'DESC', id: 'ASC' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    });
    return paged(data, count, page);
  }

  @Post('users/:id/actions')
  async act(
    @CurrentUser() admin: UserEntity,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActionDto,
  ) {
    return this.db.transaction(async (tx) => {
      const target = await tx.findOne(UserEntity, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!target) throw new NotFoundException('User not found');
      if (target.role === 'admin') throw new ForbiddenException('Administrators cannot be changed here');
      const rule = RULES[dto.action];
      if (!rule.from.includes(target.status))
        throw new ConflictException(`This account is ${target.status}, so "${dto.action}" is not possible`);
      if (dto.action === 'Delete')
        // Orders must stay for the other side, so the person is removed and the row is kept.
        await tx.update(UserEntity, id, {
          fullName: 'Deleted user',
          email: `deleted-${id}@invalid`,
          phone: '',
          address: '',
          password: '!',
          status: 'inactive',
        });
      else if (rule.to) await tx.update(UserEntity, id, { status: rule.to });
      await tx.insert(AdminActionLogEntity, { admin: { id: admin.id }, target: { id }, ...dto });
      if (dto.action === 'Warn') await notify(tx, id, 'A message from the administrator', dto.comment);
      return { id, status: rule.to ?? target.status };
    });
  }

  @Get('logs')
  async logs(@Query() { page }: PageDto) {
    const [data, count] = await this.db.getRepository(AdminActionLogEntity).findAndCount({
      relations: { admin: true, target: true },
      select: {
        id: true,
        action: true,
        comment: true,
        createdAt: true,
        admin: { id: true, fullName: true },
        target: { id: true, fullName: true, role: true },
      },
      order: { id: 'DESC' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    });
    return paged(data, count, page);
  }
}
